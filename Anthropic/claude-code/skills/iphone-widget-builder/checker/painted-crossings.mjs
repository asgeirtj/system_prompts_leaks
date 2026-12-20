export const ZOOM = 2;
const REACH = 4, LEAST_DIFFERENCE = 24, LEAST_MARK = 0.4;
function isExempt({ isOrnament, kind, parts: [passes] }) {
  const { matrix = [1, 0], paint } = passes.at(-1).item ?? {}, hasOutline = passes.some(({ item }) => item?.line?.width >= 2.5 && JSON.stringify(item.paint) !== JSON.stringify(paint));
  return isOrnament || kind === "lettering" || Math.abs(matrix[1]) > 0.05 * Math.abs(matrix[0]) || hasOutline;
}
function takeLine(marks, first, w) {
  const found = [first], box = [1 / 0, 1 / 0, 0, 0];
  marks[first] = 0;
  for (const i of found) {
    const x = i % w, y = Math.floor(i / w);
    box.splice(0, 4, Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y));
    for (const row of [i - w, i, i + w])
      for (const dx of [-1, 0, 1])
        if (x + dx >= 0 && x + dx < w && marks[row + dx]) {
          marks[row + dx] = 0;
          found.push(row + dx);
        }
  }
  return [box[2] - box[0], box[3] - box[1]];
}
function standOut({ tone }, { bare, shown, width }, i, sign) {
  const differences = [1, width, width + 1, width - 1].map((step) => Math.min(sign * (bare[i] - bare[i - REACH * step]), sign * (bare[i] - bare[i + REACH * step])) || 0), hidden = sign === Math.sign(tone) ? Math.max(sign * (bare[i] - shown[i]), 0) : 0;
  return Math.max(...differences) - hidden;
}
export function isCrossed(text, picture) {
  const [x0, y0, x1, y1] = text.box.map((side, n) => Math.round((side + (n < 2 ? 1 : -1)) * ZOOM)), w = x1 - x0, h = y1 - y0;
  if (w < 4 || h < 4 || w * h > picture.bare.length || isExempt(text))
    return false;
  const isLine = (i) => [1, -1].some((sign) => standOut(text, picture, i, sign) >= LEAST_DIFFERENCE);
  const marks = new Uint8Array(w * h).map((_, i) => isLine((y0 + Math.floor(i / w)) * picture.width + x0 + i % w));
  return marks.some((isMark, i) => {
    if (!isMark)
      return false;
    const [across, down] = takeLine(marks, i, w);
    return down >= h - 2 || across >= Math.min(2 * text.size * ZOOM, Math.max(0.9 * w, h));
  });
}
export function markedShare(text, picture) {
  const [x0, y0, x1, y1] = text.box.map((side) => Math.round(side * ZOOM)), area = (x1 - x0) * (y1 - y0), { tone } = text;
  if (!tone || !area || area > picture.bare.length || isExempt(text))
    return 0;
  let marks = 0;
  for (let y = y0;y < y1; y++)
    for (let x = x0;x < x1; x++)
      marks += standOut(text, picture, y * picture.width + x, Math.sign(tone)) > LEAST_MARK * Math.abs(tone);
  return marks / area;
}
