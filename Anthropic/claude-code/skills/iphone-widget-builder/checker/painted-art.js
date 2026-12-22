const { picture, front, places, GROUND } = (() => {
  // Paints a color that is computed for each point, as rows of gradients.
  const shade = (c, x, y, w, h, colorAt, samples = 12000) => {
    const step = Math.max(Math.sqrt(w * h / samples), 0.5), cols = Math.ceil(w / step) + 4, rows = Math.ceil(h / step) + 4;
    const left = x - 2 * step, top = y - 2 * step, hex = Array.from({ length: 256 }, (_, n) => (n + 256).toString(16).slice(1));
    const part = v => hex[v > 0 ? v < 1 ? v * 255 + 0.5 | 0 : 255 : 0];
    // A blur ignores the transform, so it needs the scale.
    const m = c.getTransform(), zoom = Math.hypot(m.c, m.d);
    c.layer({ filter: "blur(" + step * 0.45 * zoom + "px)" }, () => {
      for (let j = 0; j < rows; j++) {
        const row = [];
        for (let i = 0; i <= cols; i++) {
          const p = colorAt(left + i * step, top + (j + 0.5) * step);
          row.push("#" + part(p[0]) + part(p[1]) + part(p[2]));
        }
        // A gradient holds 64 stops.
        for (let from = 0; from < cols; from += 63) {
          const n = Math.min(63, cols - from), start = left + from * step, g = c.createLinearGradient(start, 0, start + n * step, 0);
          for (let i = 0; i <= n; i++) g.addColorStop(i / n, row[from + i]);
          c.fillStyle = g;
          c.fillRect(start, top + j * step, n * step + 1, step + 1);
        }
      }
    });
  };
  // For art that has no front or places of its own.
  const front = () => {}, places = () => [];
  const art = (() => {
// ART
;return { GROUND, small, medium, large, tall, front, places };
  })();
  // The nearest frame, centered in this size. On a wider device a few points of ground show at its sides.
  const fit = (w, h) => {
    const [name, W, H] = w > 1.5 * h ? ["medium", 342, 162] : h > 1.3 * w ? ["tall", 342, 554] : w < 250 ? ["small", 162, 162] : ["large", 342, 358];
    const k = Math.min(w / W, h / H);
    return { name, W, H, k, left: (w - W * k) / 2, top: (h - H * k) / 2 };
  };
  return {
    GROUND: art.GROUND,
    picture(c, w, h, d) {
      const { name, W, H, k, left, top } = fit(w, h);
      c.fillStyle = art.GROUND;
      c.fillRect(0, 0, w, h);
      c.transform(k, 0, 0, k, left, top);
      art[name](c, W, H, d);
    },
    front(c, w, h, d) {
      const { name, k, left, top } = fit(w, h);
      c.transform(k, 0, 0, k, left, top);
      art.front(c, name, d);
    },
    places(ctx, d) {
      const { name, k, left, top } = fit(ctx.width, ctx.height);
      return art.places(name, d).map(({ x, y, w, h, ...rest }) => ({ ...rest, offset: { x: left + x * k, y: top + y * k }, width: w * k, height: h * k }));
    },
  };
})();
