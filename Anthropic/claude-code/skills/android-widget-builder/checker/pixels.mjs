import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { ROOT } from './root.mjs';

const SHARP = "Promise.allSettled(process.argv.slice(1).map(file => require('sharp')(file, { unlimited: true }).png({ compressionLevel: 1 }).toFile(file + '.png')))";
let tool,
  lost = 0;
export const hasNoPictures = () => tool === false;
export const lostPictures = () => lost;

export function picturesOf(svgs) {
  if (!svgs.length) return [];
  tool ??= ['rsvg', 'sharp'].find(one => drawnBy(one, ['<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'], 20000)[0]) ?? false;
  if (!tool) return undefined;
  const timeout = Math.min(40, lost ? 55 - process.uptime() : 40) * 1000,
    pictures = timeout > 2000 ? drawnBy(tool, svgs, Math.round(timeout)) : svgs.map(() => undefined);
  lost += pictures.filter(one => !one).length;
  return pictures;
}

function drawnBy(tool, svgs, timeout) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'painting-')),
    files = svgs.map((svg, i) => path.join(folder, i + '.svg'));
  try {
    files.forEach((file, i) => fs.writeFileSync(file, svgs[i]));
    const options = { cwd: ROOT, timeout };
    if (tool === 'rsvg') spawnSync('xargs', ['-P', '4', '-I', '%', 'timeout', '20', 'rsvg-convert', '-u', '-o', '%.png', '%'], { ...options, input: files.join('\n') });
    else spawnSync(process.execPath, ['-e', SHARP, ...files], options);
    return files.map(file => {
      try {
        return readPng(fs.readFileSync(file + '.png'));
      } catch {}
    });
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

function readPng(file) {
  const width = file.readUInt32BE(16),
    height = file.readUInt32BE(20),
    step = file[25] === 6 ? 4 : 3,
    parts = [];
  for (let at = 8; at < file.length; at += 12 + file.readUInt32BE(at)) if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
  const raw = zlib.inflateSync(Buffer.concat(parts)),
    row = width * step,
    data = new Uint8Array(width * height * 4).fill(255);
  for (let y = 0; y < height; y++) {
    const from = y * (row + 1) + 1,
      above = from - row - 1,
      kind = raw[from - 1];
    for (let x = 0; kind && x < row; x++) {
      const a = x >= step ? raw[from + x - step] : 0,
        b = y ? raw[above + x] : 0;
      if (kind < 4) raw[from + x] += kind === 1 ? a : kind === 2 ? b : (a + b) >> 1;
      else {
        const c = y && x >= step ? raw[above + x - step] : 0,
          pa = Math.abs(b - c),
          pb = Math.abs(a - c),
          pc = Math.abs(a + b - 2 * c);
        raw[from + x] += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
    }
    if (step === 4) data.set(raw.subarray(from, from + row), y * row);
    else for (let x = 0; x < row; x++) data[(y * width + Math.trunc(x / 3)) * 4 + (x % 3)] = raw[from + x];
  }
  return { width, height, data };
}

export function png({ width, height, data }) {
  const chunk = (type, bytes) => {
      const body = Buffer.concat([Buffer.from(type), bytes]),
        size = Buffer.alloc(4);
      size.writeUInt32BE(bytes.length);
      return Buffer.concat([size, body, zlib.gzipSync(body, { level: 0 }).subarray(-8, -4).reverse()]);
    },
    head = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, 8, 6, 0, 0, 0]),
    rows = Buffer.alloc(height * (width * 4 + 1));
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  for (let y = 0, at = 0; y < height; y++) {
    rows[at++] = 1;
    for (let x = 0, from = y * width * 4; x < width * 4; x++) rows[at++] = data[from + x] - (x < 4 ? 0 : data[from + x - 4]);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows, { level: 4 })), chunk('IEND', Buffer.alloc(0))]);
}


const hex = text => [...Buffer.from(text, 'hex')],
  ORDER = Array.from({ length: 64 }, (_, i) => i).sort((a, b) => (a >> 3) + (a & 7) - (b >> 3) - (b & 7) || (((a >> 3) + (a & 7)) & 1 ? a - b : b - a)),
  STEPS = [
    hex('100b0a101828333d0c0c0e131a3a3c370e0d1018283945380e11161d3357503e12162538446d674d182337405168715c31404e5767797865485c5f6270646763'),
    hex('1112182f6363636312151a4263636363181a3863636363632f42636363636363' + '63'.repeat(32)),
  ],
  RISING = '000102030405060708090a0b',
  TAIL = 'a2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9da',
  CODES = [
    ['00', '00010501010101010100000000000000', RISING],
    ['10', '0002010303020403050504040000017d', '01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999a' + TAIL + 'e1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa'],
    ['01', '00030101010101010101010000000000', RISING],
    ['11', '00020102040403040705040400010277', '000102031104052131061241510761711322328108144291a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999a' + TAIL + 'e2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa'],
  ],
  COSINES = Float32Array.from({ length: 64 }, (_, i) => (i < 8 ? Math.SQRT1_2 : 1) * 0.5 * Math.cos(((2 * (i & 7) + 1) * (i >> 3) * Math.PI) / 16));

function codesOf([, counts, symbols]) {
  const all = [],
    left = hex(symbols);
  let code = 0;
  hex(counts).forEach((count, i) => {
    for (let n = 0; n < count; n++) all[left.shift()] = [code++, i + 1];
    code *= 2;
  });
  return all;
}

export function jpeg({ width, height, data }, quality = 80) {
  const steps = STEPS.map(table => table.map((step, i) => (i ? Math.max(1, Math.round((step * (200 - 2 * quality)) / 100)) : 2))),
    codes = CODES.map(codesOf),
    two = n => [n >> 8, n & 255],
    part = (mark, bytes) => [255, mark, ...two(bytes.length + 2), ...bytes],
    out = [
      255, 216,
      ...steps.flatMap((table, i) => part(219, [i, ...ORDER.map(at => table[at])])),
      ...part(192, [8, ...two(height), ...two(width), 3, 1, 17, 0, 2, 17, 1, 3, 17, 1]),
      ...CODES.flatMap(table => part(196, hex(table.join('')))),
      ...part(218, [3, 1, 0, 2, 17, 3, 17, 0, 63, 0]),
    ],
    [block, half] = [new Float32Array(64), new Float32Array(64)],
    last = [0, 0, 0],
    MIX = [[0.299, 0.587, 0.114, -128], [-0.168736, -0.331264, 0.5, 0], [0.5, -0.418688, -0.081312, 0]];
  let held = 0,
    count = 0;
  const put = (bits, length) => {
      held = (held << length) | bits;
      for (count += length; count >= 8; count -= 8) {
        const byte = (held >> (count - 8)) & 255;
        byte === 255 ? out.push(255, 0) : out.push(byte);
      }
      held &= 255;
    },
    number = (table, zeros, value) => {
      const size = 32 - Math.clz32(Math.abs(value));
      put(...table[zeros * 16 + size]);
      if (size) put(value < 0 ? value - 1 + (1 << size) : value, size);
    };
  for (let top = 0; top < height; top += 8)
    for (let left = 0; left < width; left += 8)
      for (let k = 0; k < 3; k++) {
        const [r, g, b, shift] = MIX[k],
          table = steps[k && 1];
        for (let i = 0; i < 64; i++) {
          const at = (Math.min(top + (i >> 3), height - 1) * width + Math.min(left + (i & 7), width - 1)) * 4;
          block[i] = r * data[at] + g * data[at + 1] + b * data[at + 2] + shift;
        }
        for (const [from, to] of [[block, half], [half, block]])
          for (let i = 0; i < 64; i++) {
            let sum = 0;
            for (let n = 0; n < 8; n++) sum += from[(i & 7) * 8 + n] * COSINES[(i >> 3) * 8 + n];
            to[i] = sum;
          }
        const first = Math.round(block[0] / table[0]);
        number(codes[k ? 2 : 0], 0, first - last[k]);
        last[k] = first;
        let zeros = 0;
        for (let i = 1; i < 64; i++) {
          const value = Math.round(block[ORDER[i]] / table[ORDER[i]]);
          if (!value) zeros++;
          else {
            for (; zeros > 15; zeros -= 16) put(...codes[k ? 3 : 1][240]);
            number(codes[k ? 3 : 1], zeros, value);
            zeros = 0;
          }
        }
        if (zeros) put(...codes[k ? 3 : 1][0]);
      }
  put(127, 7);
  return Buffer.from([...out, 255, 217]);
}
