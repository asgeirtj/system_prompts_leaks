const WIDTH = 1560, GAP = 14, STRIP = 26, ZOOM = { small: 3, medium: 3, large: 1.3, extraLarge: 0.84 };
export function oneSheet(pictures) {
  const rank = (p) => (p.name in ZOOM) ? 0 : p.later ? 1 : 2, sorted = [...pictures].sort((a, b) => rank(a) - rank(b));
  let x = GAP, y = GAP, bottom = 0, body = "";
  sorted.forEach((p, i) => {
    const [head, box] = /^<svg [^>]*viewBox="([\d. ]+)">/.exec(p.svg), [w, h] = box.split(" ").slice(2).map((side) => Math.round(side * (ZOOM[p.name] ?? 1.45)));
    if (x + w > WIDTH)
      x = GAP, y = bottom;
    body += '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" viewBox="' + box + '">' + p.svg.slice(head.length).replace(/ id="|="url\(#/g, (start) => start + "p" + i + "_") + '<text x="' + (x + 8) + '" y="' + (y + h + 20) + '" font-family="sans-serif" font-size="18">' + p.name + "</text>";
    x += Math.max(w, 140) + GAP, bottom = Math.max(bottom, y + h + STRIP + GAP);
  });
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + WIDTH + '" height="' + bottom + '"><rect width="100%" height="100%" fill="#B4B8C0"/>' + body + "</svg>";
  return sorted.length ? [{ names: sorted.map((p) => p.name), svg }] : [];
}
