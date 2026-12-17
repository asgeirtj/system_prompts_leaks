const TABLE = [
  [440, 956, 3, 530 / 3, 378, 394, 550 / 3, 390, 390],
  [430, 932, 3, 524 / 3, 372, 388, 544 / 3, 384, 384],
  [428, 926, 3, 523 / 3, 1115 / 3, 387, 181, 1151 / 3, 383],
  [420, 912, 3, 518 / 3, 1100 / 3, 382, 178, 1130 / 3, 376],
  [414, 896, 2, 166.5, 356, 371.5, 173, 368, 367],
  [402, 874, 3, 493 / 3, 1049 / 3, 365, 509 / 3, 1079 / 3, 359],
  [393, 852, 3, 488 / 3, 1034 / 3, 360, 168, 1064 / 3, 354],
  [390, 844, 3, 162, 342, 358, 502 / 3, 1058 / 3, 352],
  [375, 812, 3, 159, 1001 / 3, 349, 493 / 3, 1031 / 3, 343],
  [375, 667, 2, 146, 319, 318, 161, 339, 339],
  [0, 0, 3, 412 / 3, 860 / 3, 300, 138, 290, 290]
];
const IPADS = [
  [1024, 1366, 2, 170, 378.5, 378.5, 170, 378.5, 378.5, 586.5],
  [820, 1180, 2, 155, 342, 342, 155, 342, 342],
  [744, 1024, 2, 141, 305.5, 305.5, 141, 305.5, 305.5]
];
const rowOf = (screen) => screen[0] > 0 ? [...IPADS, ...TABLE].find((r) => screen[0] >= r[0] && screen[1] >= r[1]) ?? TABLE.at(-1) : TABLE[0];
export const pixelsOf = (screen = [0, 0]) => rowOf(screen)[2];
export function sizesOf(screen = [0, 0], icons) {
  const [small, wide, tall] = rowOf(screen).slice(icons ? 6 : 3);
  const gap = tall - 2 * small;
  return [
    ["small", small, small],
    ["medium", wide, small],
    ["large", wide, tall],
    ["extraLarge", wide, rowOf(screen)[9] ?? 3 * small + 2 * gap]
  ].map(([family, width, height]) => ({ family, width, height }));
}
export const REFERENCE = { small: [162, 162], medium: [342, 162], large: [342, 358], extraLarge: [342, 554] };
export const EXTRA_WIDE = { family: "extraWide", width: 742, height: 358 };
export const LOCK_SCREEN = [
  { family: "circular", width: 58, height: 58 },
  { family: "rectangular", width: 148, height: 58 },
  { family: "inline", width: 234, height: 26 },
  { family: "control", width: 342, height: 58 }
];
export const WALLPAPER = "#24365C";
export function onReference({ family, width, height }) {
  const [w, h] = REFERENCE[family], scale = Math.min(Math.max(Math.min(width / w, height / h), 0.5), 2);
  if (!Number.isFinite(scale))
    return { family, width, height };
  return { family, width: Math.round(width / scale * 100) / 100, height: Math.round(height / scale * 100) / 100 };
}
