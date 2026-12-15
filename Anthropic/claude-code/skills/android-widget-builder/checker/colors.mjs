import { isObject } from './values.mjs';

export const rgba = (r, g, b, a = 1) => ({ r, g, b, a });

export const color = hex => rgba(...[1, 3, 5, 7].map(at => parseInt(hex.slice(at, at + 2) || 'ff', 16) / 255));

export const over = (c, back) => rgba(c.r * c.a + back.r * (1 - c.a), c.g * c.a + back.g * (1 - c.a), c.b * c.a + back.b * (1 - c.a));

export function luminance(c) {
  const linear = x => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
  return 0.2126 * linear(c.r) + 0.7152 * linear(c.g) + 0.0722 * linear(c.b);
}

export function ratio(a, b) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export const distance = (a, b) => Math.max(Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b));

export const isShade = isObject;

export const colorsOf = style => (isShade(style) ? (style.linear ?? style.radial ?? style.sweep ?? style.mesh) : [style]).map(color);
