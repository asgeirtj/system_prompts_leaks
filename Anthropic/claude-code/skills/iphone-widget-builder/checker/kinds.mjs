import { SWIFT } from "./swift.mjs";
export const MAX_DEPTH = SWIFT.Node.maxDepth, MAX_NODES = SWIFT.Node.maxNodes, MAX_ROWS = SWIFT.Node.maxRows;
export const KNOWN_TYPES = new Set([
  "VStack",
  "HStack",
  "ZStack",
  "Grid",
  "GridRow",
  "Group",
  "Spacer",
  "Divider",
  "Text",
  "Icon",
  "Image",
  "Rectangle",
  "RoundedRectangle",
  "Circle",
  "Ellipse",
  "Capsule",
  "Path",
  "Dots",
  "Gauge",
  "Progress",
  "Chart",
  "Button",
  "Toggle",
  "Link",
  "List",
  "Header"
]);
export const CONTROLS = new Set(["Button", "Toggle", "Link"]);
export const SHAPES = new Set(["Rectangle", "RoundedRectangle", "Circle", "Ellipse", "Capsule", "Path"]);
export const PATH_STEPS = { M: 2, L: 2, Q: 4, C: 6, A: 5, Z: 0 };
