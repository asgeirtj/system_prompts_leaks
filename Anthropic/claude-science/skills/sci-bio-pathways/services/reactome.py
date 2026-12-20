"""HTTP bindings for this skill: Reactome pathway mapping. Standard library
only. Every request goes through REACTOME, made from the skill's own copy of
client.py, which kernel.py loads by its path before this file: it paces,
retries and sends only to the site that client.json and the egress folder
beside it declare. kernel.py imports the one public operation
(map_reactome_pathways); every other name here is internal."""

import binascii
import io
import math
import zipfile

from reactome_skill_client import Client, ClientError

# The site's host, pace, timeout and tries are data: client.json, beside client.py. decompress=False, because
# the client's gzip is C: see the inflate section below.
REACTOME = Client("Reactome", decompress=False)


# ----------------------------------------------------------------- arguments

def _reject_blank(**named):
    """The blank-input guard: a provided but
    blank string, or a blank entry in a list, never reaches an upstream."""
    bad = []
    for name, value in named.items():
        if isinstance(value, str) and not value.strip():
            bad.append(name)
        elif isinstance(value, (list, tuple)):
            bad.extend(f"{name}[{i}]" for i, v in enumerate(value)
                       if isinstance(v, str) and not v.strip())
    if bad:
        raise ValueError(f"{', '.join(bad)} must be non-empty when provided")


# ------------------------------------------------------------------- inflate
#
# The gene set file is an outsider's bytes, and Python's zlib, bz2 and lzma are C. So its one member is inflated
# here, in Python, where a crafted stream can raise an error and can't corrupt memory. It is far slower than zlib:
# a few MB a second.

# Bounds the time spent building the lookup tables of a stream of many small blocks, each with its own long codes
# (up to 65,536 entries a block). The tables of a gene set file at MAX_GENE_SET_BYTES hold about 20 million entries.
# The caller bounds the input's and the output's size: at those limits a crafted stream can take a few minutes of
# one CPU, and no more.
MAX_TABLE_ENTRIES = 32_000_000

_CODE_LENGTH_ORDER = (16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15)
_LENGTH_BASE = (3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258)
_LENGTH_EXTRA = (0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0)
_DISTANCE_BASE = (1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577)
_DISTANCE_EXTRA = (0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13)


class InflateError(ValueError):
    pass


def _huffman_table(lengths):
    """Lookup table indexed by the next max(lengths) bits of input.

    An entry is `symbol << 4 | code length`, or 0 where no code matches.
    """
    max_length = max(lengths)
    table = [0] * (1 << max_length)
    code = previous = 0
    for length, symbol in sorted((n, s) for s, n in enumerate(lengths) if n):
        code <<= length - previous
        previous = length
        if code >> length:
            raise InflateError("compressed data is damaged")
        # The stream holds a code's bits in reverse order.
        first = int(format(code, f"0{length}b")[::-1], 2)
        table[first::1 << length] = [symbol << 4 | length] * (1 << (max_length - length))
        code += 1
    return table


_FIXED_TABLES = (
    _huffman_table([8] * 144 + [9] * 112 + [7] * 24 + [8] * 8),
    _huffman_table([5] * 32),
)


class _Bits:
    """The input as a stream of bits, least significant first."""

    def __init__(self, data):
        self.data = data
        self.pos = 0  # next byte to load into `value`
        self.value = 0
        self.count = 0  # bits held in `value`

    def take(self, n):
        self._fill()
        result = self.value & ((1 << n) - 1)
        self.value >>= n
        self.count -= n
        return result

    def symbol(self, table):
        self._fill()
        entry = table[self.value & (len(table) - 1)]
        if not entry:
            raise InflateError("compressed data is damaged")
        self.take(entry & 15)
        return entry >> 4

    def take_bytes(self, n):
        """Skip to the next byte boundary, then take `n` bytes."""
        start = self.pos - (self.count >> 3)
        self.pos, self.value, self.count = start + n, 0, 0
        self.check_not_past_end()
        return self.data[start:start + n]

    def check_not_past_end(self):
        # Loading past the end yields zero bits; using one is the error.
        if self.pos - (self.count >> 3) > len(self.data):
            raise InflateError("compressed data ends early")

    def _fill(self):
        if self.count < 16:
            self.check_not_past_end()
            chunk = self.data[self.pos:self.pos + 4]
            self.value |= int.from_bytes(chunk, "little") << self.count
            self.pos += 4
            self.count += 32


def _dynamic_tables(bits):
    n_literals = bits.take(5) + 257
    n_distances = bits.take(5) + 1
    lengths = [0] * 19
    for i in _CODE_LENGTH_ORDER[: bits.take(4) + 4]:
        lengths[i] = bits.take(3)
    table = _huffman_table(lengths)

    lengths = []
    while len(lengths) < n_literals + n_distances:
        symbol = bits.symbol(table)
        if symbol < 16:
            lengths.append(symbol)
        elif symbol == 16:
            if not lengths:
                raise InflateError("compressed data is damaged")
            lengths += [lengths[-1]] * (3 + bits.take(2))
        elif symbol == 17:
            lengths += [0] * (3 + bits.take(3))
        else:
            lengths += [0] * (11 + bits.take(7))
    if len(lengths) > n_literals + n_distances:
        raise InflateError("compressed data is damaged")
    return _huffman_table(lengths[:n_literals]), _huffman_table(lengths[n_literals:])


def _decode_block(bits, literals, distances, out, max_size):
    # The hot loop: it works on local copies of the fields of `bits` for speed.
    data, pos, value, count = bits.data, bits.pos, bits.value, bits.count
    literal_mask, distance_mask = len(literals) - 1, len(distances) - 1
    end = len(data)
    while True:
        if count < 48:  # one length and distance pair takes at most 48 bits
            if pos - (count >> 3) > end:
                raise InflateError("compressed data ends early")
            if len(out) > max_size:
                raise InflateError("data is larger than its declared size")
            value |= int.from_bytes(data[pos:pos + 8], "little") << count
            pos += 8
            count += 64
        entry = literals[value & literal_mask]
        n = entry & 15
        symbol = entry >> 4
        value >>= n
        count -= n
        if symbol < 256:
            if not n:
                raise InflateError("compressed data is damaged")
            out.append(symbol)
            continue
        if symbol == 256:
            break
        if symbol > 285:
            raise InflateError("compressed data is damaged")
        n = _LENGTH_EXTRA[symbol - 257]
        length = _LENGTH_BASE[symbol - 257] + (value & ((1 << n) - 1))
        value >>= n
        count -= n

        entry = distances[value & distance_mask]
        n = entry & 15
        symbol = entry >> 4
        if not n or symbol > 29:
            raise InflateError("compressed data is damaged")
        value >>= n
        count -= n
        n = _DISTANCE_EXTRA[symbol]
        distance = _DISTANCE_BASE[symbol] + (value & ((1 << n) - 1))
        value >>= n
        count -= n

        start = len(out) - distance
        if start < 0:
            raise InflateError("compressed data is damaged")
        if distance >= length:
            out += out[start:start + length]
        else:  # the copy overlaps its output, so the tail repeats
            out += (out[start:] * (length // distance + 1))[:length]
    bits.pos, bits.value, bits.count = pos, value, count


def _inflate(data, max_size):
    """Decompress a raw DEFLATE stream, refusing output over `max_size` bytes and a
    stream whose blocks' tables pass MAX_TABLE_ENTRIES together. Every block uses up
    input, so the stream's length bounds their number."""
    bits = _Bits(data)
    out = bytearray()
    entries = 0
    while True:
        is_last = bits.take(1)
        block_type = bits.take(2)
        if block_type == 0:
            header = bits.take_bytes(4)
            size = int.from_bytes(header[:2], "little")
            if size ^ int.from_bytes(header[2:], "little") != 0xFFFF:
                raise InflateError("compressed data is damaged")
            out += bits.take_bytes(size)
        elif block_type == 1:
            _decode_block(bits, *_FIXED_TABLES, out, max_size)
        elif block_type == 2:
            literals, distances = _dynamic_tables(bits)
            entries += len(literals) + len(distances)
            if entries > MAX_TABLE_ENTRIES:
                raise InflateError("compressed data holds too many tables")
            _decode_block(bits, literals, distances, out, max_size)
        else:
            raise InflateError("compressed data is damaged")
        bits.check_not_past_end()
        if len(out) > max_size:
            raise InflateError("data is larger than its declared size")
        if is_last:
            return bytes(out)


# ------------------------------------------------------------------ Reactome

REACTOME_SPECIES = "Homo sapiens"
MAX_GENE_SET_BYTES = 64 * 1024 * 1024  # the most the unpacked file may hold
REACTOME_STATISTICS = (
    "Computed here, not by Reactome: a one-sided hypergeometric test of each pathway in Reactome's gene set "
    "file that holds a gene of the list, against every gene symbol in that file, with Benjamini-Hochberg FDR "
    "over every pathway in the file. Expect the ranking to be close to Reactome's own analysis and the numbers "
    "not to be equal: Reactome counts curated molecules, and this counts gene symbols.")

_gene_sets = None  # this process's copy of the file, which is the same for every call


def _parse_gene_sets(text):
    """[{stId, name, genes}] from a GMT file: each line is a pathway's name, its stable ID and then its gene
    symbols, separated by tabs."""
    sets = []
    for line in text.splitlines():
        name, _, rest = line.partition("\t")
        st_id, _, symbols = rest.partition("\t")
        genes = frozenset(s for s in symbols.split("\t") if s)
        if genes:
            sets.append({"stId": st_id, "name": name, "genes": genes})
    return sets


def _member_bytes(packed, member):
    """member's bytes as the archive packed holds them, found through its local header."""
    start = member.header_offset
    header = packed[start:start + 30]
    if len(header) != 30 or header[:4] != b"PK\x03\x04":
        raise zipfile.BadZipFile("its list of files points at a place that holds none")
    start += 30 + int.from_bytes(header[26:28], "little") + int.from_bytes(header[28:30], "little")
    return packed[start:start + member.compress_size]


def _unpacked(packed):
    """The text of the one .gmt file in the zip archive packed. zipfile only lists the archive: reading a member
    through it would hand the site's bytes to C, so the member is read from the archive and inflated here."""
    try:
        with zipfile.ZipFile(io.BytesIO(packed)) as archive:
            members = [m for m in archive.infolist()
                       if m.filename.endswith(".gmt") and not m.filename.startswith("__MACOSX/")]
            if len(members) != 1:
                raise ClientError(f"Reactome's gene set file holds {len(members)} .gmt files, not one")
            member = members[0]
            if member.file_size > MAX_GENE_SET_BYTES:
                raise ClientError(f"Reactome's gene set file is over {MAX_GENE_SET_BYTES >> 20} MiB unpacked, "
                                  "more than this call reads")
            if member.flag_bits & 1 or member.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED):
                raise ClientError("Reactome's gene set file is encrypted or packed in a way this call doesn't "
                                  "read: it reads stored and deflated files only")
            held = _member_bytes(packed, member)
            text = _inflate(held, member.file_size) if member.compress_type == zipfile.ZIP_DEFLATED else held
            if len(text) != member.file_size or binascii.crc32(text) != member.CRC:
                raise zipfile.BadZipFile("the file in it is damaged: its length or checksum is wrong")
            return text.decode("utf-8", "replace")
    except ClientError:
        raise
    except (zipfile.BadZipFile, zipfile.LargeZipFile, NotImplementedError, InflateError) as bad:
        raise ClientError(f"Reactome's gene set file can't be read as a zip archive: {bad}") from None


def _reactome_gene_sets():
    """Reactome's gene sets, read once in this process. No value of the caller's goes into this request."""
    global _gene_sets
    if _gene_sets is None:
        sets = _parse_gene_sets(_unpacked(REACTOME.send("GET", "/download/current/ReactomePathways.gmt.zip").body))
        if not sets:
            raise ClientError("Reactome's gene set file holds no gene sets")
        _gene_sets = sets
    return _gene_sets


def _log_choose(n, k):
    return math.lgamma(n + 1) - math.lgamma(k + 1) - math.lgamma(n - k + 1)


def _hypergeometric_tail(found, total, drawn, population):
    """The chance that drawn genes, taken at random from population genes, hold found or more of a pathway's
    total genes."""
    whole = _log_choose(population, drawn)
    terms = [math.exp(_log_choose(total, i) + _log_choose(population - total, drawn - i) - whole)
             for i in range(found, min(total, drawn) + 1) if drawn - i <= population - total]
    return min(1.0, math.fsum(terms))


def _benjamini_hochberg(p_values, tested):
    """Each given p-value's false discovery rate over tested tests, in the order given. The tests not given have a
    p-value of 1."""
    fdr, lowest = [0.0] * len(p_values), 1.0
    by_size = sorted(range(len(p_values)), key=p_values.__getitem__)
    for rank in range(len(by_size), 0, -1):
        at = by_size[rank - 1]
        lowest = min(lowest, p_values[at] * tested / rank)
        fdr[at] = lowest
    return fdr


def _enrichment(sets, found, population):
    """A record for each gene set that holds a gene of found, sorted by stId."""
    hit = [(s, len(s["genes"] & found)) for s in sets if s["genes"] & found]
    p_values = [_hypergeometric_tail(n, len(s["genes"]), len(found), population) for s, n in hit]
    fdr = _benjamini_hochberg(p_values, len(sets))
    records = [{"stId": s["stId"], "name": s["name"], "species": REACTOME_SPECIES, "entities_found": n,
                "entities_total": len(s["genes"]), "entities_ratio": len(s["genes"]) / population,
                "entities_pvalue": p_values[i], "entities_fdr": fdr[i]}
               for i, (s, n) in enumerate(hit)]
    return sorted(records, key=lambda r: (r["stId"], r["name"]))


def map_reactome_pathways(identifiers, id_type="symbol", species=REACTOME_SPECIES, resource="TOTAL",
                          include_disease=True, compact=True):
    """Map human gene symbols to Reactome pathways, from Reactome's gene set
    file. No identifier leaves this machine: the call makes two GETs with
    nothing of the caller's in them, for the release number and the file (once
    per process), and maps here. identifiers must be non-empty with no
    duplicates, and are matched exactly, so an alias reads as not found. The
    other arguments take only their defaults and refuse anything else, since
    the file holds human gene symbols only and marks neither disease pathways
    nor levels. compact returns {tool, source, reactome_version, id_type, species,
    n_input, genes: {identifier: {found, n_pathways, pathways: [{stId, name,
    species}] (every level of Reactome's hierarchy, sorted by stId)}}};
    compact=False adds parameters, identifiers and batch_summary
    {n_submitted, identifiers_not_found_count, identifiers_not_found,
    identifiers_found_count, pathways_found, background_genes, statistics,
    pathways: [{stId, name, species, entities_found, entities_total,
    entities_ratio, entities_pvalue, entities_fdr}]}. Those statistics are
    computed here and are not Reactome's: batch_summary's statistics says how."""
    identifiers = [identifiers] if isinstance(identifiers, str) else [str(i) for i in identifiers]
    if id_type != "symbol":
        raise ValueError(f'id_type must be "symbol", got {id_type!r}: Reactome\'s gene set file holds gene '
                         "symbols, so this call can't map UniProt accessions")
    if species != REACTOME_SPECIES:
        raise ValueError(f'species must be "{REACTOME_SPECIES}", got {species!r}: this call reads human '
                         "pathways only, and can't map or project another species")
    if resource != "TOTAL":
        raise ValueError(f'resource must be "TOTAL", got {resource!r}: Reactome\'s gene set file has no '
                         "protein-level view")
    if not include_disease:
        raise ValueError("include_disease must be True: Reactome's gene set file doesn't mark disease "
                         "pathways, so this call can't leave them out")
    if not identifiers:
        raise ValueError("identifiers list is empty")
    _reject_blank(identifiers=identifiers)
    if len(set(identifiers)) != len(identifiers):
        raise ValueError("identifiers list contains duplicates")
    version = REACTOME.get_text("/ContentService/data/database/version").strip()
    sets = _reactome_gene_sets()
    background = frozenset().union(*(s["genes"] for s in sets))
    genes = {}
    for ident in identifiers:
        pathways = sorted(({"stId": s["stId"], "name": s["name"], "species": REACTOME_SPECIES}
                           for s in sets if ident in s["genes"]),
                          key=lambda p: (p["stId"], p["name"]))
        genes[ident] = {"found": ident in background, "n_pathways": len(pathways), "pathways": pathways}
    result = {"tool": "reactome-map", "source": "Reactome's gene set file, read and mapped on this machine",
              "reactome_version": version, "id_type": id_type, "species": species,
              "n_input": len(identifiers), "genes": genes}
    if compact:
        return result
    found = frozenset(identifiers) & background
    enriched = _enrichment(sets, found, len(background))
    not_found = sorted(set(identifiers) - found)
    return {**result,
            "parameters": {"include_disease": include_disease, "interactors": False,
                           "projection": False, "resource": resource},
            "identifiers": list(identifiers),
            "batch_summary": {"n_submitted": len(identifiers),
                              "identifiers_not_found_count": len(not_found),
                              "identifiers_not_found": not_found, "identifiers_found_count": len(found),
                              "pathways_found": len(enriched), "background_genes": len(background),
                              "statistics": REACTOME_STATISTICS, "pathways": enriched}}
