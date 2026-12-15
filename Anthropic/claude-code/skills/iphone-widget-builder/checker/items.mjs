import { chars, firstChars, isObject, sorted } from "./values.mjs";
export function itemLists(state) {
  let root;
  try {
    root = JSON.parse(state);
  } catch {
    return [];
  }
  if (state == null || root === null || typeof root !== "object")
    return [];
  const found = [];
  const words = (item) => {
    const texts = typeof item === "string" ? [item] : isObject(item) ? Object.values(item).filter((v) => typeof v === "string") : [];
    return new Set(texts.map((t) => t.trim()).filter((t) => chars(t).length >= 3 && !t.includes("://")));
  };
  const visit = (value, at, depth) => {
    if (Array.isArray(value)) {
      const all = value.map(words);
      const uses = new Map;
      for (const set of all)
        for (const text of set)
          uses.set(text, (uses.get(text) ?? 0) + 1);
      const mine = all.map((set) => new Set([...set].filter((text) => uses.get(text) === 1)));
      if (value.length >= 2 && mine.every((set) => set.size))
        found.push({ path: at, items: mine });
    } else if (isObject(value) && depth < 3) {
      for (const key of sorted(Object.keys(value)))
        if (!key.startsWith("__"))
          visit(value[key], at ? at + "." + key : key, depth + 1);
    }
  };
  visit(root, "", 0);
  return found;
}
export function itemGaps(state, seen) {
  const gaps = [];
  const families = Object.keys(seen);
  for (const { path: list, items } of itemLists(state)) {
    const isShort = (text, words) => {
      const t = text.trim().toLowerCase(), w = words.toLowerCase();
      return chars(t).length >= 3 && (w === t || w.startsWith(t) && /^[\s,:(\u2013-]/.test(w.slice(t.length)));
    };
    const shows = (family, item) => [...item].some((words) => [...seen[family]].some((text) => text.includes(firstChars(words, 24)) || isShort(text, words)));
    const drawn = items.filter((item) => families.some((family) => shows(family, item)));
    if (drawn.length < 2)
      continue;
    for (const family of sorted(families)) {
      const missing = drawn.filter((item) => !shows(family, item)).length;
      if (missing > 0)
        gaps.push({ family, list, missing, total: drawn.length });
    }
  }
  return gaps;
}
