import { createHash } from "node:crypto";
import { decode } from "./canvas-decode.mjs";
import { svgPathCalls } from "./canvas-svg.mjs";
import { drawings } from "./canvas.mjs";
import { walk } from "./node.mjs";
import { skillFile } from "./root.mjs";
function addMarks() {
  const { Canvas } = globalThis;
  let c, methods;
  function withFont(font, draw, args) {
    const before = c.font;
    c.font = font;
    draw(...args);
    c.font = before;
  }
  function begin(context) {
    const real = Object.getPrototypeOf(c = context), marked = (draw) => (...args) => withFont(c.ornament ? c.font + ",ornament" : c.font, draw, args);
    methods ??= {
      __proto__: real,
      fillText: marked(real.fillText),
      strokeText: marked(real.strokeText),
      lettering: (text, x, y, w, h) => withFont("10px lettering", methods.fillText, [[+x, +y, +w, +h, String(text).slice(0, 80)].join(" "), 0, 0])
    };
    c.ornament = false;
    return Object.setPrototypeOf(c, methods);
  }
  const wrapped = (draw) => Object.assign((context, w, h) => draw(begin(context), w, h), { toString: () => String(draw) });
  globalThis.Canvas = (...args) => Canvas(...args.map((arg) => typeof arg === "function" ? wrapped(arg) : arg));
}

export class CanvasHost {
  isDrawn = false;
  timelineCharacters = 600000;
  functions = {
    measureText(recording) {
      const [{ width, font }] = decode(recording).items;
      return JSON.stringify([width, 0.95 * font.size, 0.25 * font.size, font.cap * font.size]);
    },
    svgPathJSON: (text) => JSON.stringify(svgPathCalls(text))
  };
  beforePrelude = "const { Math, Number } = globalThis; __host.svgPathCalls = ((read, parse) => text => parse(read(text)))(__host.svgPathJSON, JSON.parse);" + skillFile("checker/canvas-prelude.js");
  afterPrelude = "(" + addMarks + ")();";
  take(tree, recordings) {
    walk(tree, (node) => {
      if (node.type !== "Canvas")
        return;
      this.isDrawn = true;
      const { drawing, url, ...props } = node.props, { ops, width, height, withoutColor } = recordings[drawing], hash = createHash("sha1").update([width, height, withoutColor].join()).update(ops).digest("hex");
      if (!drawings.has(hash))
        drawings.set(hash, { recording: ops, ops: withoutColor ? "" : ops, width: +width, height: +height });
      Object.assign(node, { type: "Image", props: { ...props, drawing: hash } });
    });
  }
}
