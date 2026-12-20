const { abs, atan2, cos, hypot, max, sin, sqrt, PI } = Math;
const VALUES = { m: "xy", l: "xy", h: "x", v: "y", c: "xyxyxy", s: "xyxy", q: "xyxy", t: "xy", a: "nnnffxy", z: "" }, NUMBER = /[ ,\t\r\n]*([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/iy, FLAG = /[ ,\t\r\n]*([01])/y, LETTER = /[ ,\t\r\n]*([mlhvcsqtaz])/iy;
function arcCall([fromX, fromY], [width, height, degrees, isLarge, isForwards, x, y]) {
  const turn = degrees * PI / 180, co = cos(turn), si = sin(turn), across = (co * (fromX - x) + si * (fromY - y)) / 2, down = (co * (fromY - y) - si * (fromX - x)) / 2, half = hypot(across / width, down / height);
  if (!half || !isFinite(half))
    return ["lineTo", x, y];
  const rx = abs(width) * max(half, 1), ry = abs(height) * max(half, 1), u = across / rx, v = down / ry, k = (isLarge === isForwards ? -1 : 1) * sqrt(max(1 / (u * u + v * v) - 1, 0)), a = k * v, b = -k * u, center = [co * a * rx - si * b * ry + (fromX + x) / 2, si * a * rx + co * b * ry + (fromY + y) / 2];
  return ["ellipse", ...center, rx, ry, turn, atan2(v - b, u - a), atan2(-v - b, -u - a), !isForwards];
}
export function svgPathCalls(text) {
  const calls = [];
  let at = 0, letter, pen = [0, 0], start = pen;
  const take = (pattern) => {
    pattern.lastIndex = at;
    const found = pattern.exec(text);
    if (found)
      at = pattern.lastIndex;
    return found?.[1];
  };
  for (;; ) {
    letter = take(LETTER) ?? { M: "L", m: "l", Z: "", z: "" }[letter] ?? letter;
    const kind = letter?.toLowerCase();
    if (!kind || !calls.length && kind !== "m")
      return calls;
    const values = [...VALUES[kind]].map((value) => Number(take(value === "f" ? FLAG : NUMBER)) + (kind === letter && pen["xy".indexOf(value)] || 0));
    if (!values.every((value) => abs(value) <= 1e6))
      return calls;
    const end = { z: start, h: [values[0], pen[1]], v: [pen[0], values[0]] }[kind] ?? values.slice(-2), curve = "cs".includes(kind) ? "bezierCurveTo" : "quadraticCurveTo", last = calls.at(-1);
    if (kind === "m")
      calls.push(["moveTo", ...start = end]);
    else if (kind === "z")
      calls.push(["closePath"]);
    else if (kind === "a")
      calls.push(arcCall(pen, values));
    else if ("lhv".includes(kind))
      calls.push(["lineTo", ...end]);
    else if ("cq".includes(kind))
      calls.push([curve, ...values]);
    else
      calls.push([curve, ...pen.map((n, i) => last[0] === curve ? 2 * n - last.at(i - 4) : n), ...values]);
    pen = end;
  }
}
