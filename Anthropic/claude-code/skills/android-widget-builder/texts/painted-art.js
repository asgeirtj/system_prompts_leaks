const { painted, GROUND } = (() => {
  const front = null, places = () => [];
  // The art only draws: these names are empty in it.
  const art = (function (fetch, connector, claude, storage, location, app, widget, globalThis, action, openUrl, Painting) { return (() => {
// ART
;return { GROUND, small, wide, tall, large, flat, front, places };
  })(); })();
  // The frame that suits the cell: its width, its least and its most height. What is left of the cell shows the ground around it, which fades into GROUND.
  const FRAMES = { small: [170, 160, 200], wide: [340, 160, 200], tall: [170, 300, 400], large: [340, 300, 400], flat: [260, 96, 96] };
  return {
    GROUND: art.GROUND,
    painted(ctx, d, says, nodeFor = () => null) {
      const { width: W, height: H } = ctx, name = H < 135 && W > 1.6 * H ? 'flat' : W < (W > 1.6 * H ? 285 : 300) ? (H > 1.5 * W ? 'tall' : 'small') : H > 0.72 * W ? 'large' : 'wide';
      const [w, least, most] = FRAMES[name], k = Math.min(W / w, H / least), h = Math.round(Math.min(H / k, most)), left = (W / k - w) / 2, top = (H / k - h) / 2;
      const key = JSON.stringify({ ...d, now: undefined }), told = (place, node) => (globalThis.__place?.(place, !!node), node);
      const all = art.places(name, w, h, d), shown = Math.max(0, ...all.map(one => new Set(all.flatMap(other => (other.name === one.name ? other.index ?? [] : []))).size));
      // All sizes share state.from. Try item 0 first: a size that holds the whole list has no place to page, and shows it from there.
      if (ctx.atFirst && !(ctx.atFirst.fits = shown >= d.total && !all.some(one => /^more$/.test(one.name)))) return null;
      if (!ctx.atFirst && ctx.state?.from > 0 && widget.actions?.more) { const atFirst = {}, whole = widget.render({ ...ctx, atFirst, state: { ...ctx.state, from: 0 } }); if (atFirst.fits) return whole; }
      if (typeof says === 'function') says = says(shown);
      const sheet = (props, draw) => Painting(Modifier.size(W, H), { viewport: [W / k, H / k], ...props }, c => { c.translate(left, top); draw(c); });
      const fade = c => {
        for (let i = 0; i < 64; i++) c.restore();
        for (const [x, y, u, v, ...box] of left > 30 ? [[-8, 0, -38, 0, -left, 0, left, h], [w + 8, 0, w + 38, 0, w, 0, left, h]] : top > 30 ? [[0, -8, 0, -38, 0, -top, w, top], [0, h + 8, 0, h + 38, 0, h, w, top + 1]] : []) {
          c.fillStyle = c.createLinearGradient(x, y, u, v); c.fillStyle.addColorStop(0, 'transparent'); c.fillStyle.addColorStop(1, art.GROUND); c.fillRect(...box);
        }
      };
      return CompositionLocalProvider(LocalLayoutDirection.provides(LayoutDirection.Ltr), Box(Modifier.fillMaxSize().background(art.GROUND),
        sheet({ key, contentDescription: says }, c => { c.fillStyle = art.GROUND; c.fillRect(-left, -top, W / k, H / k); c.save(); c.fillStyle = '#000'; art[name](c, w, h, Object.defineProperty({ ...d }, 'now', { enumerable: false, get() { throw new Error('only front() reads d.now'); } })); fade(c); }),
        art.front && sheet({}, c => art.front(c, name, w, h, d)),
        all.map(({ x, y, w, h, size, ...place }) => told(place.name, nodeFor({ ...place, shown, size: size && size * k, m: Modifier.absoluteOffset((left + x) * k, (top + y) * k).size(w * k, h * k) })))));
    },
  };
})();
// LIVE PART: all below
