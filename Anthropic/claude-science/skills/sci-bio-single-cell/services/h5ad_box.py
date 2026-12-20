"""Reads a stranger's HDF5 file in a child process that can open no file, reach no network and start no program, so that
a flaw in the HDF5 library cannot reach the session. scvi_tools.py loads this file by its path, and the child runs it as its program.
The child sends names, types, shapes and plain values, and the parent trusts none of it. From them the parent writes
an HDF5 file of its own, a Mirror, whose numbers are fetched from the child as they are read."""

import bisect
import contextlib
import ctypes
import functools
import io
import itertools
import json
import math
import os
import platform
import re
import signal
import site
import struct
import subprocess
import sys
import threading
import time

if __name__ == "__main__":
    sys.path += sys.argv[4:]  # the child starts isolated, so it is told where the parent's packages are

import h5py
import numpy

BLOCK = 1 << 19  # a dataset travels in blocks of about this many bytes
# In place of a length: the child could not read what was asked. Where its HDF5 lacks a filter that the part needs, the child
# sends this minus that filter's number.
FAILED = (1 << 64) - 1
FILTERS = 1 << 16  # HDF5 numbers its filters below this
NEEDS_PLUGIN = "A part of this file is compressed with HDF5 filter %d, which wasn't available when the file was opened. Install hdf5plugin as the Errors table in docs/scvi_tools.md says, then open the file again. Don't import it: the sandbox loads it."
NO_FILTER = "A part of this file is compressed with HDF5 filter %d, which the installed hdf5plugin didn't load or doesn't read. Don't read it any other way. Go on without it and tell the user, or ask whoever made the file for a copy saved with gzip."
# Stands for every other file that a link points at. It is longer than the 255 bytes that Linux disks allow a name.
NOWHERE = b"x" * 300
NO_SANDBOX = "The file wasn't opened: this machine could not start the sandbox that keeps an .h5ad file away from this session's files and network. Do not open it another way. Tell the user so, and that the same script can run on their own computer."
# In bytes: of a link's or an attribute's name in a Mirror, of the place that a soft link names, and of a type's description.
LONGEST_NAME, LONGEST_TARGET, LONGEST_TYPE = 2048, 4096, 65535
LARGEST_RECORD = 1 << 18  # in bytes, of one row of a table
MOST_AXES = 16  # of a dataset that a Mirror keeps in chunks
NUMBERS = "iufcb"  # the kinds of numpy type whose fill value is carried; h5py takes a text's for a pointer
PLAIN = re.compile(r"\|[iu]1|[<>][iu][248]|[<>]f[248]|[<>]c(8|16)|\|b1|\|V[1-9]\d{0,6}")
# The audit number, seccomp's own number and the allowed calls' numbers, from the kernel's headers.
MACHINES = {
    "x86_64": (0xC000003E, 317, {"read": 0, "write": 1, "preadv": 295, "preadv2": 327, "mmap": 9, "munmap": 11, "mremap": 25, "brk": 12, "futex": 202, "clock_gettime": 228, "exit_group": 231}),
    "aarch64": (0xC00000B7, 277, {"read": 63, "write": 64, "preadv": 69, "preadv2": 286, "mmap": 222, "munmap": 215, "mremap": 216, "brk": 214, "futex": 98, "clock_gettime": 113, "exit_group": 94}),
}


class PartFailed(OSError):
    """The child could not read a part, and said so."""


class FilterMissing(PartFailed):
    """The child's HDF5 lacks a filter that the part is compressed with."""


class Refused(RuntimeError):
    """The file stays unopened, for a reason that the message gives with a way round."""


def confine(source):
    """Leave this process its memory, its two pipes and reads of the descriptor `source`. Any other system call fails."""
    audit, seccomp, numbers = MACHINES[platform.machine()]
    allowed = [("read", {0: 0}), ("write", {0: 1}), ("preadv", {0: source}), ("preadv2", {0: source}),
               ("mmap", {2: 3, 3: 0x22}), ("mmap", {2: 3, 3: 0x4022}),  # fresh private memory to read and write, never to run; jemalloc adds MAP_NORESERVE
               ("munmap", {}), ("mremap", {3: 1}), ("brk", {}), ("futex", {1: 129}),  # 129: wake, within this process
               ("clock_gettime", {0: time.CLOCK_MONOTONIC}), ("exit_group", {})]
    load, same, answer = 0x20, 0x15, 0x06
    steps = [(load, 0, 0, 4), (same, 1, 0, audit), (answer, 0, 0, 0x80000000)]  # another architecture's call ends the process
    for name, arguments in allowed:
        # Offsets in struct seccomp_data. The number is compared whole, so x32's numbers match nothing.
        words = [(0, numbers[name])] + [word for at, value in arguments.items() for word in ((16 + 8 * at, value), (20 + 8 * at, 0))]
        for done, (offset, value) in enumerate(words):
            steps += [(load, 0, 0, offset), (same, 0, 2 * (len(words) - done) - 1, value)]  # no match: on to the next call
        steps.append((answer, 0, 0, 0x7FFF0000))
    steps.append((answer, 0, 0, 0x00050001))  # EPERM
    program = ctypes.create_string_buffer(b"".join(struct.pack("HBBI", *step) for step in steps))
    header = ctypes.create_string_buffer(struct.pack("HP", len(steps), ctypes.addressof(program)))
    libc, word = ctypes.CDLL(None, use_errno=True), ctypes.c_long
    for call, arguments in ((libc.prctl, (4, 0, 0, 0, 0)), (libc.prctl, (38, 1, 0, 0, 0)),  # not dumpable, no new privileges
                            (libc.syscall, (seccomp, 1, 1, ctypes.addressof(header)))):  # a filter, on every thread
        if call(*map(word, arguments)):
            raise OSError(ctypes.get_errno(), "the filter did not load")
    if os.access("/", os.F_OK):
        raise OSError("the filter is not enforced")


def as_json(value):
    return json.dumps(value, default=lambda name: name.decode("latin-1"))


def counts(values, least=0, below=1 << 48):
    if len(values) > 32 or not all(type(value) is int and least <= value < below for value in values):
        raise ValueError
    return tuple(values)


def kind_of(dtype):
    """Describe a type as a list that JSON can carry and type_of reads."""
    text, names = h5py.check_string_dtype(dtype), h5py.check_enum_dtype(dtype)
    if text:
        return ["text", text.encoding, text.length]
    if names:
        return ["enum", dtype.str, names]
    if dtype.names:
        return ["record", [[name, kind_of(dtype[name])] for name in dtype.names]]
    if dtype.subdtype:
        return ["array", kind_of(dtype.base), dtype.shape]
    return ["reference"] if h5py.check_ref_dtype(dtype) is h5py.Reference else ["other"] if dtype.metadata else ["plain", dtype.str]


def type_of(kind, depth=0):
    """The numpy type that kind_of described. Raises for anything else."""
    what, *more = kind
    if type(kind) is not list or len(more) != {"reference": 0, "plain": 1, "record": 1}.get(what, 2):
        raise TypeError
    if what == "plain" and PLAIN.fullmatch(more[0]):
        return numpy.dtype(more[0])
    if what == "text" and more[0] in ("ascii", "utf-8"):
        return h5py.string_dtype(more[0], None if more[1] is None else counts(more[1:], 1, 1 << 26)[0])
    if what == "reference" and not depth:
        return h5py.ref_dtype
    if what == "enum" and PLAIN.fullmatch(more[0]) and more[0][1] in "iu" and more[1] and all(type(value) is int for value in more[1].values()):
        return h5py.enum_dtype(more[1], more[0])
    if what == "record" and more[0] and depth < 8 and all(type(name) is str and name for name, _ in more[0]):
        fields = [(name, type_of(field, depth + 1)) for name, field in more[0]]
        if sum(field.itemsize for _, field in fields) <= LARGEST_RECORD:
            return numpy.dtype(fields)
    if what == "array" and 0 < depth < 8 and not (base := type_of(more[0], depth + 1)).hasobject:
        if base.itemsize * math.prod(shape := counts(more[1], 1, 1 << 26)) <= LARGEST_RECORD:
            return numpy.dtype((base, shape))
    raise TypeError


@functools.lru_cache(256)
def types(kind):
    """For a kind as JSON text: the kind, the numpy type, and HDF5's type in memory and in a file."""
    dtype = type_of(json.loads(kind))
    memory, stored = h5py.h5t.py_create(dtype), h5py.h5t.py_create(dtype, logical=True)
    if memory.get_size() != dtype.itemsize or (not dtype.hasobject and stored.get_size() != dtype.itemsize) or len(stored.encode()) > LONGEST_TYPE:
        raise TypeError
    if dtype.names and max(dtype.itemsize, stored.get_size()) > LARGEST_RECORD:
        raise TypeError
    return json.loads(kind), dtype, memory, stored


def blocks(shape, chunks, filtered, dtype):
    """The shape in which a dataset travels: whole chunks of the file, so that each is unpacked once."""
    room = max(1, BLOCK // dtype.itemsize)
    if chunks and (filtered or math.prod(chunks) <= 32 * room):
        block = list(map(min, chunks, shape))
        return (min(shape[0], block[0] * max(1, room // max(1, math.prod(block)))), *block[1:])
    block = []
    for size in reversed(shape):
        block.insert(0, min(size, room))
        room = max(1, room // max(1, size))
    return tuple(block)


def slabs(shape, block):
    """Each block's start and size."""
    starts = itertools.product(*(range(0, size, max(1, step)) for size, step in zip(shape, block)))
    return ((start, tuple(min(step, size - at) for at, step, size in zip(start, block, shape))) for start in starts)


def selected(dataset, start, count):
    space = dataset.get_space()
    if count == space.shape:
        return h5py.h5s.ALL, h5py.h5s.ALL
    space.select_hyperslab(start, count)
    return h5py.h5s.create_simple(count), space


def fetched_late(dtype, shape):
    """Whether a Mirror leaves the values in the child until they are read. HDF5 stores variable-length text outside a dataset's bytes, so it can't be served raw."""
    return bool(shape) and not dtype.hasobject and math.prod(shape) * dtype.itemsize > 1 << 16


def pointers(file, most, longest, seconds):
    """List what the parts of the open `file` point at, as [part, other file, how], and whether the list was cut short. Reads no
    data and follows no links."""
    found, deadline = [], time.monotonic() + seconds

    def in_time(_=None):
        return time.monotonic() < deadline

    def places(name, link):
        if link.type == h5py.h5l.TYPE_EXTERNAL:
            other, inside = file.id.links.get_val(name)
            yield [name, other, ["link", inside]]
        part = h5py.h5o.open(file.id, name) if link.type == h5py.h5l.TYPE_HARD else None
        if not isinstance(part, h5py.h5d.DatasetID):
            return
        storage = part.get_create_plist()
        if storage.get_layout() == h5py.h5d.VIRTUAL:
            for other in dict.fromkeys(map(storage.get_virtual_filename, itertools.takewhile(in_time, range(storage.get_virtual_count())))):
                if other != ".":  # this same file
                    yield [name, os.fsencode(other), ["virtual"]]
        left = part.get_storage_size() if storage.get_external_count() else 0
        for i in range(storage.get_external_count()):
            other, start, size = storage.get_external(i)
            yield [name, other, ["bytes", part.dtype.str, part.shape, min(size, left), start]]
            left -= min(size, left)

    def visit(name, link):
        # A forged file can make the walk endless, or deep enough to overflow the stack.
        if len(found) > most or len(name) > longest or not in_time():
            return True
        with contextlib.suppress(Exception):  # what cannot be described stays unnamed
            found.extend(itertools.islice(itertools.takewhile(in_time, places(name, link)), most + 1))

    stopped = True
    with contextlib.suppress(Exception):
        stopped = file.id.links.visit(visit, info=True) or len(found) > most or not in_time()
    return found[:most], bool(stopped)


class Window:
    """Wraps a descriptor as a file object for h5py. It keeps its own offset, which forked processes would otherwise share."""

    def __init__(self, handle):
        self.handle, self.at, self.size = handle, 0, os.fstat(handle).st_size

    def seek(self, offset, whence=0):
        self.at = offset + (0, self.at, self.size)[whence]

    def tell(self):
        return self.at

    def flush(self):
        pass

    def readinto(self, buffer):
        rest = memoryview(buffer)
        while rest:
            found = os.preadv(self.handle, [rest], self.at + len(buffer) - len(rest))
            if not found:
                raise OSError("the file ends before the part that was asked for")
            rest = rest[found:]
        return len(buffer)

    def open(self, name, cache):
        access = h5py.h5p.create(h5py.h5p.FILE_ACCESS)
        access.set_fileobj_driver(h5py.h5fd.fileobj_driver, self)
        access.set_cache(0, 521, cache, 0.75)
        return h5py.h5f.open(name, h5py.h5f.ACC_RDONLY, access)


def serve(source):
    """The child's work: confine itself, then answer the parent's requests until it goes."""

    def send(*pieces):
        for piece in pieces:
            replies.write(struct.pack("<Q", len(piece)))
            replies.write(piece)

    def address(part):
        return h5py.h5o.get_info(part).addr

    @functools.lru_cache(256)
    def kind_text(stored):
        return as_json(kind_of(h5py.h5t.decode(stored).dtype))

    def packed(values, kind):
        if not values.dtype.hasobject:
            return [numpy.ascontiguousarray(values).reshape(-1).view("u1")]
        if kind[0] == "record":
            return [piece for name, field in kind[1] for piece in packed(values[name], field)]
        if kind[0] == "text":
            return [b"\0".join(value or b"" for value in values.flat)]
        return [numpy.array([address(h5py.h5r.dereference(value, root)) if value else 0 for value in values.flat], "<u8").view("u1")]

    def missing_filter(dataset):
        with contextlib.suppress(Exception):
            storage = dataset.get_create_plist()
            numbers = (storage.get_filter(i)[0] for i in range(storage.get_nfilters()))
            return next(number for number in numbers if not h5py.h5z.filter_avail(number))
        return 0

    def send_slabs(dataset, kind, wanted):
        kind, dtype, memory, _ = types(kind)
        for start, count in wanted:
            values = numpy.zeros(count, dtype)
            try:
                dataset.read(*selected(dataset, start, count), values, memory)
                send(*packed(values, kind))
            except Exception:
                return replies.write(struct.pack("<Q", FAILED - missing_filter(dataset)))

    def send_attribute(part, name):
        try:
            attribute = h5py.h5a.open(part, name)
            text, shape, pieces = kind_text(attribute.get_type().encode()), attribute.shape, []
            kind, dtype, memory, _ = types(text)
            if shape is not None:
                values = numpy.empty(shape, dtype)
                attribute.read(values, memory)
                pieces = packed(values, kind)
            send(as_json(["attribute", name, text, shape]).encode(), *pieces)
        except Exception:
            nested = False  # whether its type holds references inside lists or records
            with contextlib.suppress(Exception):
                stored = h5py.h5a.open(part, name).get_type()
                nested = stored.get_class() != h5py.h5t.REFERENCE and stored.detect_class(h5py.h5t.REFERENCE)
            send(as_json(["attribute", name, None, None, *(["leave out"] if nested else [])]).encode())

    def described(group, name, seen):
        link = group.links.get_info(name)
        if link.type != h5py.h5l.TYPE_HARD:
            return None, ["soft", 0, group.links.get_val(name)] if link.type == h5py.h5l.TYPE_SOFT else ["outside link", 0]
        part, at = h5py.h5o.open(group, name), link.u
        if at in seen:
            return None, ["same", at]
        seen.add(at)
        storage = part.get_create_plist()
        if isinstance(part, h5py.h5g.GroupID):
            return part, ["group", at, [storage.get_attr_creation_order(), storage.get_link_creation_order()]]
        if storage.get_external_count() or storage.get_layout() == h5py.h5d.VIRTUAL:
            return None, ["outside data", at]
        kind, chunks = kind_text(part.get_type().encode()), storage.get_chunk() if storage.get_layout() == h5py.h5d.CHUNKED else None
        if types(kind)[0] == ["reference"]:  # carried in attributes alone
            raise TypeError
        fill = None
        if storage.fill_value_defined() == h5py.h5d.FILL_VALUE_USER_DEFINED and types(kind)[1].kind in NUMBERS:
            fill = numpy.zeros(1, types(kind)[1])
            storage.get_fill_value(fill)
        return part, ["dataset", at, [storage.get_attr_creation_order()], kind, part.shape, chunks, storage.get_nfilters(), fill if fill is None else fill.tobytes()]

    def describe():
        groups, seen = [(root, address(root), list(root))], {address(root)}
        send(as_json(address(root)).encode())
        h5py.h5a.iterate(root, lambda name: send_attribute(root, name))
        while groups:
            group, folder, members = groups.pop()
            for name in members:
                try:
                    (part, record), names = described(group, name, seen), []
                    if part is not None:
                        h5py.h5a.iterate(part, names.append, index_type=h5py.h5.INDEX_CRT_ORDER if record[2][0] else h5py.h5.INDEX_NAME)
                    text = as_json([record[0], name, folder, *record[1:]])
                    if record[0] == "group":
                        groups.append((part, record[1], list(part)))
                except Exception:
                    record, names, text = ["unreadable"], [], as_json(["unreadable", name, folder, 0])
                send(text.encode())
                if record[0] == "dataset" and record[4] is not None:
                    kind, shape, chunks, filtered = record[3:7]
                    if not fetched_late(types(kind)[1], shape):
                        send_slabs(part, kind, slabs(shape, blocks(shape, chunks, filtered, types(kind)[1])))
                for attribute in names:
                    send_attribute(part, attribute)
        send(b'["end", ""]')

    window, requests, replies = Window(source), open(0, "rb"), open(1, "wb", buffering=1 << 16)
    confine(source)
    send(b"confined")
    replies.flush()
    file = h5py.File(window.open(b"file", 1 << 20))
    root, head = h5py.h5g.open(file.id, b"/"), bytearray(12)
    os.preadv(source, [head], file.userblock_size)
    opened = functools.lru_cache(8)(lambda path: h5py.h5d.open(root, path.encode("latin-1")))
    for what, *more in map(json.loads, requests):
        if what == "pointers":
            send(as_json(pointers(file, *more)).encode())
        elif head[8] > 2 and head[11]:  # a version 3 superblock's flags say that a writer has the file open; HDF5 skips this check for a file object
            return
        elif what == "describe":
            describe()
        else:
            send_slabs(opened(more[0]), more[1], [tuple(map(tuple, more[2:]))])
        replies.flush()


def plugin_home():
    """The folder that holds hdf5plugin, which has the other compression filters, or "". The child imports it before it confines
    itself, so only the copy that the script has imported or one in a folder that pip installs into counts."""
    if "hdf5plugin" in sys.modules:
        return os.path.dirname(sys.modules["hdf5plugin"].__path__[0])
    folders = ([site.getusersitepackages()] if site.ENABLE_USER_SITE else []) + site.getsitepackages()
    # A Claude Science cell also imports from its environment's layers, then from the folder that pip is told to install into.
    folders += [*os.environ.get("CS_ENV_PATH", "").split(os.pathsep), os.environ.get("PIP_TARGET", "")]
    return next((folder for folder in folders if os.path.isabs(folder) and os.path.isfile(os.path.join(folder, "hdf5plugin", "__init__.py"))), "")


class Reader:
    """The child that parses the file at the descriptor `source`, which this object owns."""

    def __init__(self, source):
        self.source, self.child, self.owner, self.ahead, self.plugin = source, None, None, None, ""

    def close(self):
        try:
            self.stop()
        finally:
            if self.source is not None:
                os.close(self.source)
                self.source = None

    __del__ = close

    def start(self):
        import fcntl

        self.stop()
        self.plugin, homes = plugin_home(), [os.path.dirname(package.__path__[0]) for package in (h5py, numpy)]
        # Linux can end the child when the thread that started it ends, which only for the main thread means this process.
        lasting = os.getpid() if threading.current_thread() is threading.main_thread() else 0
        settings = {"OPENBLAS_NUM_THREADS": "1", "OMP_NUM_THREADS": "1", "MKL_NUM_THREADS": "1", "LD_LIBRARY_PATH": os.environ.get("LD_LIBRARY_PATH", "")}
        self.child = subprocess.Popen([sys.executable, "-I", "-S", "-B", __file__, str(self.source), str(lasting), self.plugin, *homes], bufsize=0, cwd="/", env=settings, pass_fds=[self.source],
                                      stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        self.owner, self.ahead, self.replies = os.getpid(), None, io.BufferedReader(self.child.stdout, 1 << 16)
        with contextlib.suppress(OSError):
            fcntl.fcntl(self.child.stdout, fcntl.F_SETPIPE_SZ, 1 << 20)
        if self.replies.read(16)[8:] != b"confined":
            raise Refused(NO_SANDBOX)

    def stop(self):
        if self.child and self.owner == os.getpid():
            self.child.kill()
            self.child.communicate()
        self.child = None

    @contextlib.contextmanager
    def asking(self, *request, then=None):
        """Send a request, and the request `then` for the child to work on meanwhile. After a fork or an exception, a new
        child answers the next request."""
        try:
            if not self.child or self.owner != os.getpid() or self.child.poll() is not None:
                self.start()
            if self.ahead not in (None, request):
                with contextlib.suppress(PartFailed):
                    self.piece()
            for one in ([] if self.ahead == request else [request]) + ([then] if then else []):
                self.child.stdin.write(as_json(one).encode() + b"\n")
            self.ahead = then
            yield
        except BaseException:
            self.stop()
            raise

    def piece(self, into=None):
        """The next piece of the answer, which must fill `into` exactly where that is given."""
        head = self.replies.read(8)
        size = struct.unpack("<Q", head)[0] if len(head) == 8 else 1 << 63
        if size == FAILED:
            raise PartFailed("a part of the file could not be read")
        if size > FAILED - FILTERS:
            raise FilterMissing((NO_FILTER if self.plugin else NEEDS_PLUGIN) % (FAILED - size))
        if (size <= 1 << 30) if into is None else (size == len(into)):
            into = bytearray(size) if into is None else into
            if self.replies.readinto(into) == size:
                return into
        raise OSError("the file could not be read")

    def values(self, kind, dtype, shape):
        """The next array of the answer. References come as the addresses of their targets."""
        dtype = numpy.dtype("<u8") if kind[0] == "reference" else dtype
        if math.prod(shape) * dtype.itemsize > 1 << 30:
            raise ValueError
        values = numpy.empty(shape, dtype)
        if not dtype.hasobject:
            self.piece(values.reshape(-1).view("u1"))
        elif kind[0] == "record":
            for name, field in kind[1]:
                values[name] = self.values(field, dtype[name], shape)
        else:
            text = bytes(self.piece())
            if text.count(b"\0") != max(0, values.size - 1):
                raise ValueError
            values.reshape(-1)[:] = numpy.array(text.split(b"\0")[:values.size], object)
        return values

    def pointers(self, *limits):
        with self.asking("pointers", *limits):
            return json.loads(self.piece())

    def write(self, file, mirror):
        """Write the file's parts into the new h5py file `file`. Large numeric datasets stay unwritten, and `mirror` is told where
        they lie and what could not be carried. Each name is written once, and nothing that was written is deleted or replaced."""

        def settings(kind):
            made = h5py.h5p.create(kind)
            made.set_attr_phase_change(0, 0)
            return made

        def space(shape):
            return h5py.h5s.create_simple(shape) if shape else h5py.h5s.create(h5py.h5s.NULL if shape is None else h5py.h5s.SCALAR)

        def attach(part, name, kind, shape, values):
            # h5py reads no dates of this type, so the stand-in for an attribute that can't be carried fails when it is read.
            attribute = h5py.h5a.create(part, name, types(kind)[3] if kind else h5py.h5t.UNIX_D32LE, space(shape if kind else None))
            if not kind:
                mirror.lacking.add(h5py.h5o.get_info(part).addr)
            if values is not None:
                attribute.write(values, types(kind)[2])

        def unreadable(part, failed):
            mirror.unreadable[h5py.h5o.get_info(part).addr] = str(failed) if isinstance(failed, FilterMissing) else None
            return part

        def dataset(path, order, text, shape, chunks, filtered, fill):
            (kind, dtype, memory, stored), storage = types(text), settings(h5py.h5p.DATASET_CREATE)
            if kind == ["reference"] or (fill is not None and dtype.kind not in NUMBERS):  # the values would be taken as pointers
                raise ValueError
            storage.set_attr_creation_order(*counts(order, 0, 4))
            if shape is None:
                return h5py.h5d.create(root, path, stored, space(None), storage, names)
            shape, chunks = counts(shape), chunks and counts(chunks, 1)
            if (chunks and len(chunks) != len(shape)) or math.prod(shape) * stored.get_size() >= 1 << 56:
                raise ValueError
            if fill is not None:
                storage.set_fill_value(numpy.frombuffer(fill.encode("latin-1"), dtype).reshape(1).copy())
            block, later = blocks(shape, chunks, filtered, dtype), fetched_late(dtype, shape)
            if later:
                if len(shape) > MOST_AXES:
                    raise PartFailed
                if math.prod(-(-size // step) for size, step in zip(shape, block)) > 1 << 24 or math.prod(block) * dtype.itemsize > 1 << 30:
                    raise PartFailed
                storage.set_chunk(block)
                storage.set_alloc_time(h5py.h5d.ALLOC_TIME_EARLY)
                storage.set_fill_time(h5py.h5d.FILL_TIME_NEVER)
            part = h5py.h5d.create(root, path, stored, space(shape), storage, names)
            if not later:
                for start, count in slabs(shape, block):
                    try:
                        values = self.values(kind, dtype, count)
                    except PartFailed as failed:
                        return unreadable(part, failed)
                    part.write(*selected(part, start, count), values, memory)
                return part
            first, last = (part.get_chunk_info_by_coord(at) for at in ((0,) * len(shape), tuple((size - 1) // step * step for size, step in zip(shape, block))))
            # Mirror counts on blocks in order, with nothing between them.
            places = ((start, first.byte_offset + number * last.size) for number, (start, _) in enumerate(slabs(shape, block)))
            if hasattr(part, "chunk_iter"):
                wrong = set()
                part.chunk_iter(lambda chunk: wrong.add((chunk.chunk_offset, chunk.byte_offset) != next(places, None)))
                scattered = True in wrong or next(places, None)
            else:  # slow for a large dataset
                scattered = any(part.get_chunk_info_by_coord(start).byte_offset != at for start, at in places)
            if scattered or last.byte_offset + last.size != first.byte_offset + part.get_storage_size():
                raise ValueError
            mirror.late.append((first.byte_offset, last.byte_offset + last.size, path, text, shape, block))
            return part

        root, names = h5py.h5g.open(file.id, b"/"), h5py.h5p.create(h5py.h5p.LINK_CREATE)
        names.set_char_encoding(h5py.h5t.CSET_UTF8)
        path, attributes, taken, left_out = b"/", {}, set(), set()
        with self.asking("describe"):
            at = json.loads(self.piece())
            paths, folders = {at: path}, {at: b""}
            while True:
                what, name, *more = json.loads(self.piece())
                name = name.encode("latin-1")
                if what == "end":
                    break
                if b"\0" in name or len(name) > LONGEST_NAME or (what != "attribute" and (name in (b"", b".") or b"/" in name)):
                    raise ValueError
                if what == "attribute" and more[2:]:
                    left_out.add(path)
                    continue
                if what == "attribute":
                    kind, shape = more[0], None if more[1] is None else counts(more[1])
                    values = self.values(*types(kind)[:2], shape) if kind and shape is not None else None
                    attributes.setdefault(path, []).append((name, kind, shape, values))  # written last, once the targets of references are known
                    continue
                folder, at, *more = more
                new = folders[folder] + b"/" + name  # leads through groups alone, so that nothing here follows a link
                if new in taken or (what == "soft" and len(more[0]) > LONGEST_TARGET):
                    raise ValueError
                taken.add(new)
                if what == "soft":
                    root.links.create_soft(new, more[0].encode("latin-1"), names)
                elif what == "outside link":
                    root.links.create_external(new, NOWHERE, b"/", names)
                elif what == "same" and at in paths:
                    root.links.create_hard(new, root, paths[at], names)
                elif what == "group":
                    group, orders = settings(h5py.h5p.GROUP_CREATE), counts(more[0], 0, 4)
                    group.set_attr_creation_order(orders[0])
                    group.set_link_creation_order(*orders[1:])
                    h5py.h5g.create(root, new, names, group)
                    paths[at] = folders[at] = path = new
                else:
                    paths[at] = path = new
                    try:
                        if what != "dataset":
                            raise PartFailed
                        dataset(path, *more)
                    except PartFailed as failed:
                        storage = settings(h5py.h5p.DATASET_CREATE)
                        if what == "outside data":
                            storage.set_external(b"/dev/null/x", 0, 1)  # /dev/null isn't a folder, so no file is there and a read of the stand-in fails
                        part = h5py.h5d.create(root, path, h5py.h5t.STD_U8LE, space((1,)), storage, names)
                        if what != "outside data":
                            unreadable(part, failed)
        paths.pop(0, None)  # the address given for unreadable parts
        mirror.lacking.update(h5py.h5o.get_info(h5py.h5o.open(root, path)).addr for path in left_out)
        for path, listed in attributes.items():
            part = h5py.h5o.open(root, path)
            for name, kind, shape, values in listed:
                if values is not None and types(kind)[0] == ["reference"]:
                    if all(at in paths for at in values.flat if at):
                        targets = [h5py.h5r.create(root, paths[at], h5py.h5r.OBJECT) if at else h5py.Reference() for at in values.flat]
                        values = numpy.array(targets, h5py.ref_dtype).reshape(values.shape)
                    else:
                        kind = values = None
                attach(part, name, kind, shape, values)


class Mirror(Window):
    """An HDF5 file of this process's own writing, kept in memory. The bytes of its large numeric datasets are never stored:
    the child answers each read of them."""

    def __init__(self, reader):
        self.reader, self.handle, self.late, self.next = reader, None, [], None
        # The addresses of the parts that can't be read, each with the words for a missing filter or None, and of those that lack an attribute.
        self.unreadable, self.lacking = {}, set()
        try:
            self.handle = os.memfd_create("h5ad")
        except (OSError, AttributeError):
            raise Refused(NO_SANDBOX) from None
        store = io.FileIO(os.dup(self.handle), "r+")
        creation, access = h5py.h5p.create(h5py.h5p.FILE_CREATE), h5py.h5p.create(h5py.h5p.FILE_ACCESS)
        creation.set_attr_phase_change(0, 0)
        creation.set_obj_track_times(False)
        access.set_fileobj_driver(h5py.h5fd.fileobj_driver, store)
        access.set_libver_bounds(h5py.h5f.LIBVER_V110, h5py.h5f.LIBVER_LATEST)  # a part that a script copies out keeps this format, which older programs must read
        with h5py.File(h5py.h5f.create(b"copy", h5py.h5f.ACC_TRUNC, creation, access)) as file:
            reader.write(file, self)
        store.close()  # not after an interrupt: HDF5 may still write to it, and crashes later if that fails
        for at in self.unreadable:
            os.pwrite(self.handle, bytes(4), at)
        self.late.sort(key=lambda place: place[0])
        self.starts = [place[0] for place in self.late]
        # HDF5 reads a block whole, and once, only where its cache can hold it.
        self.cache = max([64 << 20] + [2 * math.prod(block) * types(text)[1].itemsize for *_, text, _, block in self.late])
        super().__init__(self.handle)

    def __del__(self):
        if self.handle is not None:
            os.close(self.handle)

    def readinto(self, buffer):
        if self.at in self.unreadable:  # so that HDF5 can neither open nor copy it
            missing = self.unreadable[self.at]
            raise FilterMissing(missing) if missing else PartFailed("a part of the file could not be read")
        index = bisect.bisect_right(self.starts, self.at) - 1
        if index < 0 or self.at >= self.late[index][1]:
            return super().readinto(buffer)
        first, end, path, text, shape, block = self.late[index]
        kind, dtype, *_ = types(text)
        each = math.prod(block) * dtype.itemsize
        number, skip = divmod(self.at - first, each)

        def request(number):
            start = [int(place) * step for place, step in zip(numpy.unravel_index(number, [-(-size // step) for size, step in zip(shape, block)]), block)]
            return "read", path, text, start, tuple(min(step, size - place) for place, step, size in zip(start, block, shape))

        wanted, in_order, self.next = request(number), self.next == self.at, self.at + each
        count = wanted[-1]
        with self.reader.asking(*wanted, then=request(number + 1) if in_order and self.next < end and not skip else None):
            if count == block and len(buffer) == each and not skip:
                return len(self.reader.piece(buffer))
            values = numpy.zeros(block, dtype)
            values[tuple(map(slice, count))] = self.reader.values(kind, dtype, count)
        memoryview(buffer)[:] = values.reshape(-1).view("u1")[skip:skip + len(buffer)]  # raises where a read runs past its block
        return len(buffer)


if __name__ == "__main__":
    try:
        signal.signal(signal.SIGINT, signal.SIG_DFL)
        if sys.argv[3]:
            sys.path.insert(-2, sys.argv[3])  # after the standard library, and before the folders of h5py and numpy, which may hold another copy
            with contextlib.suppress(Exception):  # a broken install must not stop other files
                import hdf5plugin  # noqa: F401
        if sys.argv[2] != "0" and (ctypes.CDLL(None).prctl(1, *map(ctypes.c_long, (signal.SIGKILL, 0, 0, 0))) or os.getppid() != int(sys.argv[2])):
            os._exit(0)
        serve(int(sys.argv[1]))
    finally:
        os._exit(0)
