import zlib from "node:zlib";
const CRC = Int32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0;k < 8; k++)
    n = n & 1 ? 3988292384 ^ n >>> 1 : n >>> 1;
  return n;
});
const four = (n) => Buffer.from([n >>> 24, n >>> 16, n >>> 8, n]);
export function png({ w, h, pixels }) {
  const rows = Buffer.alloc(h * (w * 4 + 1), 1);
  for (let y = 0, i = 0;y < h; y++)
    for (let x = 0;x < w * 4; x++, i++)
      rows[i + y + 1] = pixels[i] - (x > 3 ? pixels[i - 4] : 0);
  const chunk = (name, ...parts) => {
    const body = Buffer.concat([Buffer.from(name), ...parts]);
    return [four(body.length - 4), body, four(~body.reduce((c, byte) => CRC[(c ^ byte) & 255] ^ c >>> 8, -1))];
  };
  const head = chunk("IHDR", four(w), four(h), Buffer.from([8, 6, 0, 0, 0]));
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), ...head, ...chunk("IDAT", zlib.deflateSync(rows)), ...chunk("IEND")]);
}
export function readPng(file) {
  if (file[24] !== 8 || file[25] !== 6)
    return;
  const w = file.readUInt32BE(16), h = file.readUInt32BE(20), parts = [], pixels = new Uint8Array(w * h * 4);
  for (let at = 8;at < file.length; at += 12 + file.readUInt32BE(at))
    if (file.toString("latin1", at + 4, at + 8) === "IDAT")
      parts.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
  const rows = zlib.inflateSync(Buffer.concat(parts));
  for (let y = 0, i = 0;y < h; y++)
    for (let x = 0, kind = rows[i + y];x < w * 4; x++, i++) {
      const a = x > 3 ? pixels[i - 4] : 0, b = y ? pixels[i - w * 4] : 0, c = y && x > 3 ? pixels[i - w * 4 - 4] : 0, pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      pixels[i] = rows[i + y + 1] + (kind === 0 ? 0 : kind === 1 ? a : kind === 2 ? b : kind === 3 ? a + b >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
    }
  return { w, h, pixels };
}
const diagonal = (i) => (i >> 3) + (i & 7), ZIGZAG = Array.from({ length: 64 }, (_, i) => i).sort((a, b) => diagonal(a) - diagonal(b) || (diagonal(a) % 2 ? a - b : b - a)), WAVES = Float32Array.from({ length: 64 }, (_, i) => Math.cos((2 * (i & 7) + 1) * (i >> 3) * Math.PI / 16) * (i < 8 ? Math.SQRT1_2 : 1) / 2), PLANES = [
  [0.299, 0.587, 0.114, -128],
  [-0.1687, -0.3313, 0.5, 0],
  [0.5, -0.4187, -0.0813, 0]
];
export function jpeg({ w, h, pixels }, coarse) {
  const steps = ZIGZAG.map((i) => Math.round(2 + coarse * (0.5 + diagonal(i)))), one = new Float32Array(64), two = new Float32Array(64), before = [0, 0, 0], stream = [], counts = new Uint32Array(512);
  const put = (base, value) => {
    const symbol = base + 32 - Math.clz32(Math.abs(value));
    counts[symbol] += 1;
    stream.push(symbol, (value < 0 ? value - 1 : value) & (1 << (symbol & 15)) - 1);
  };
  const transform = (from, to) => {
    for (let i = 0;i < 64; i++) {
      let sum = 0;
      for (let k = 0;k < 8; k++)
        sum += from[(i & 7) * 8 + k] * WAVES[(i & 56) + k];
      to[i] = sum;
    }
  };
  for (let y = 0;y < h; y += 8)
    for (let x = 0;x < w; x += 8)
      PLANES.forEach(([r, g, b, shift], plane) => {
        for (let i = 0;i < 64; i++) {
          const at = (Math.min(y + (i >> 3), h - 1) * w + Math.min(x + (i & 7), w - 1)) * 4;
          one[i] = r * pixels[at] + g * pixels[at + 1] + b * pixels[at + 2] + shift;
        }
        transform(one, two);
        transform(two, one);
        put(0, -before[plane] + (before[plane] = Math.round(one[0] / steps[0])));
        let zeros = 0;
        for (let i = 1;i < 64; i++) {
          const value = Math.round(one[ZIGZAG[i]] / steps[i]);
          if (!value && ++zeros)
            continue;
          for (;zeros > 15; zeros -= 16)
            put(256 + 240, 0);
          put(256 + zeros * 16, value);
          zeros = 0;
        }
        if (zeros)
          put(256, 0);
      });
  const out = [255, 216], codes = [], segment = (mark, body) => out.push(255, mark, body.length + 2 >> 8, body.length + 2 & 255, ...body);
  segment(224, [74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  segment(219, [0, ...steps]);
  segment(192, [8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 17, 0, 2, 17, 0, 3, 17, 0]);
  for (const table of [0, 1]) {
    const symbols = [...counts.keys()].filter((s) => s >> 8 === table && counts[s]).sort((a, b) => counts[b] - counts[a]);
    let code = 0, at = 0;
    const lengths = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125].map((most, i) => {
      const count = Math.min(most, symbols.length - at);
      for (let n = 0;n < count; n++)
        codes[symbols[at++]] = [code++, i + 1];
      code <<= 1;
      return count;
    });
    segment(196, [table << 4, ...lengths, ...symbols.map((s) => s & 255)]);
  }
  segment(218, [3, 1, 0, 2, 0, 3, 0, 0, 63, 0]);
  let held = 0, bits = 0;
  const write = (value, length) => {
    for (held = held << length | value, bits += length;bits >= 8; ) {
      out.push(held >> (bits -= 8) & 255);
      if (out.at(-1) === 255)
        out.push(0);
    }
  };
  for (let i = 0;i < stream.length; i += 2)
    write(...codes[stream[i]]), write(stream[i + 1], stream[i] & 15);
  write(127, 7);
  out.push(255, 217);
  return Buffer.from(out);
}
