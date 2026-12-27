import { faceOf, widthOf } from "./canvas-fonts.mjs";
const OPS = "begin move line quad cubic close circle arc rect stash unstash fill fillEvenOdd stroke color gradient alpha blend width lineStyle matrix shadow filters font text clip unclip layer mask end baselineDrop".split(" ");
const BLENDS = "source-over multiply screen overlay darken lighten color-dodge color-burn soft-light hard-light difference exclusion hue saturation color luminosity lighter source-atop destination-over destination-out source-in source-out destination-in destination-atop xor".split(" ");
const FILTERS = ["blur", "brightness", "contrast", "saturate", "grayscale", "invert", "hue-rotate", "threshold"];
const IDENTITY = [1, 0, 0, 1, 0, 0];
export function decode(ops) {
  let at = 0, penX = 0, penY = 0, d = "", paint = { color: [0, 0, 0, 1] }, matrix = IDENTITY;
  let font = { ...faceOf([], 400), families: [], size: 10, italic: false, stretch: 0, spacing: 0 };
  let line = { width: 1, cap: "butt", join: "miter", miter: 10, dash: [], dashOffset: 0 };
  const common = { alpha: 1, blend: "source-over", shadow: null, filters: [] }, stashed = [], letterings = [];
  function int() {
    let bits = 0;
    for (let shift = 0;shift < 35 && at < ops.length; shift += 5) {
      const code = ops.charCodeAt(at++);
      bits |= (code - (code >= 93 ? 93 : 48) & 31) << shift;
      if (code < 93)
        break;
    }
    return bits >>> 1 ^ -(bits & 1);
  }
  const count = (most) => Math.min(Math.max(int(), 0), most), list = (most, read) => Array.from({ length: count(most) }, () => read());
  const length = () => int() / 32, number = () => int() / 1024, fine = () => int() / 16384;
  const point = () => [penX += length(), penY += length()];
  const pair = ([x, y]) => Math.round(x * 100) / 100 + " " + Math.round(y * 100) / 100, next = () => pair(point());
  const color = () => {
    const rgb = int();
    return [rgb >> 16 & 255, rgb >> 8 & 255, rgb & 255, (int() & 255) / 255];
  };
  const text = () => String.fromCharCode(...list(1000, int));
  function arc([endX, endY], ax, ay, bx, by, start, whole) {
    const sweep = Math.min(Math.max(whole, -7), 7), n = Math.max(Math.ceil(Math.abs(sweep) / 1.58), 1), step = sweep / n, handle = Math.tan(step / 4) * 4 / 3, x = endX - ax * Math.cos(start + sweep) - bx * Math.sin(start + sweep), y = endY - ay * Math.cos(start + sweep) - by * Math.sin(start + sweep);
    const place = (angle, along) => {
      const u = Math.cos(angle) - along * Math.sin(angle), v = Math.sin(angle) + along * Math.cos(angle);
      return pair([x + ax * u + bx * v, y + ay * u + by * v]);
    };
    for (let i = 0, a = start;i < n; i++, a += step)
      d += "C" + place(a, handle) + " " + place(a + step, -handle) + " " + place(a + step, 0);
  }
  function play(depth) {
    const all = [], outer = [];
    let items = all;
    const enter = (item) => {
      items.push(item);
      outer.push(items);
      items = item.items = [];
    };
    while (at < ops.length && depth <= 40) {
      const op = OPS[ops.charCodeAt(at++) - 48];
      switch (op) {
        case "begin":
          d = "";
          break;
        case "move":
          d += "M" + next();
          break;
        case "line":
          d += "L" + next();
          break;
        case "quad":
          d += "Q" + next() + " " + next();
          break;
        case "cubic":
          d += "C" + next() + " " + next() + " " + next();
          break;
        case "close":
          d += "Z";
          break;
        case "circle": {
          const [x, y] = point(), r = length();
          d += "M" + pair([x + r, y]);
          arc([x + r, y], r, 0, 0, r, 0, 2 * Math.PI);
          d += "z";
          break;
        }
        case "arc":
          arc(point(), length(), length(), length(), length(), fine(), fine());
          break;
        case "rect": {
          const [x, y] = point(), [u, v] = point();
          d += "M" + [
            [x, y],
            [u, y],
            [u, v],
            [x, v]
          ].map(pair).join("L") + "z";
          break;
        }
        case "stash":
          stashed.push(d);
          d = "";
          break;
        case "unstash":
          d = stashed.pop() ?? "";
          break;
        case "fill":
        case "fillEvenOdd":
          if (d)
            items.push({ op: "fill", d, evenOdd: op !== "fill", paint, matrix: paint.color ? IDENTITY : matrix, ...common });
          break;
        case "stroke":
          if (d && line.width > 0)
            items.push({ op, d, line, paint, matrix, ...common });
          break;
        case "color":
          paint = { color: color() };
          break;
        case "gradient": {
          const kind = int(), x = number(), y = number(), a = number(), b = number(), stops = list(128, () => [number(), color()]);
          paint = stops.length < 2 ? { color: stops[0]?.[1] ?? [0, 0, 0, 0] } : kind === 0 ? { kind: "linear", x0: x, y0: y, x1: a, y1: b, stops } : kind === 1 ? { kind: "radial", x, y, r0: a, r1: b, stops } : { kind: "conic", x, y, angle: a, stops };
          break;
        }
        case "alpha":
          common.alpha = count(255) / 255;
          break;
        case "blend":
          common.blend = BLENDS[count(BLENDS.length - 1)];
          break;
        case "width":
          line = { ...line, width: number() };
          break;
        case "lineStyle":
          line = {
            ...line,
            cap: ["butt", "round", "square"][count(2)],
            join: ["miter", "round", "bevel"][count(2)],
            miter: number(),
            dashOffset: number(),
            dash: list(16, () => Math.max(number(), 0.001))
          };
          if (line.dash.reduce((a, b) => a + b, 0) < 0.5)
            line.dash = [];
          break;
        case "matrix":
          matrix = [fine(), fine(), fine(), fine(), number(), number()];
          break;
        case "shadow": {
          const shadow = { color: color(), blur: Math.min(Math.max(number(), 0), 300), x: number(), y: number() };
          common.shadow = shadow.color[3] ? shadow : null;
          break;
        }
        case "filters":
          common.filters = list(4, () => ({ name: FILTERS[count(7)], value: number(), color: color() }));
          break;
        case "font": {
          const families = text().split(","), size = number();
          font = { ...faceOf(families, (count(8) + 1) * 100, int() === 1), families, size, stretch: count(3), spacing: number() };
          break;
        }
        case "baselineDrop":
          number();
          break;
        case "text": {
          const item = {
            op,
            line: int() === 1 ? line : null,
            x: number(),
            y: number(),
            anchor: count(2) / 2,
            maxWidth: number(),
            text: text()
          }, isOrnament = font.families.includes("ornament");
          if (font.families[0] === "lettering" && item.text) {
            const words = item.text.split(" ");
            letterings.push({ frame: words.slice(0, 4).map(Number), text: words.slice(4).join(" "), matrix, isOrnament });
          } else
            items.push({
              ...item,
              width: widthOf(item.text, font) + font.spacing * [...item.text].length,
              isOrnament,
              font,
              paint,
              matrix,
              ...common
            });
          break;
        }
        case "clip":
          enter({ op, d, evenOdd: int() === 1 });
          break;
        case "mask":
          enter({ op, invert: int() === 1, mask: play(depth + 1) });
          break;
        case "unclip":
          items = outer.pop() ?? items;
          break;
        case "layer":
          items.push({ op, ...common, items: play(depth + 1) });
          break;
        default:
          return all;
      }
    }
    return all;
  }
  return { items: play(0), letterings };
}
