import { text } from "./texts.mjs";
export { CanvasHost } from "./canvas-host.mjs";
export { canvasImage, checkCanvases } from "./canvas.mjs";
export { addScene, judge } from "./painted-guidelines.mjs";
export { withParts } from "./painted-parts.mjs";
export { oneSheet } from "./painted-sheet.mjs";
export { drawStates } from "./painted-states.mjs";
export const HARNESS = "1.7";
export const isPainted = (code) => /\bCanvas\s*\(/.test(code) && /\b(fillStyle|strokeStyle|fillRect|fillText)\b/.test(code);
export const isAdvice = (fault) => fault.kind !== "design" && (fault.isSoft || fault.kind === "broken" && !/^(S\d+|W(1|2|6|17|21|23)|canvas value)$/.test(fault.id));
export function visiblePart(node, isInUnseen = false) {
  const isUnseen = isInUnseen || node.props.color === "clear" || node.props.hidden === true || node.props.opacity < 0.3;
  if (isUnseen && (node.type === "Text" || node.type === "Icon"))
    return { type: "Spacer", props: {}, children: [] };
  return { ...node, children: node.children.map((child) => visiblePart(child, isUnseen)) };
}
export function dice(pitches) {
  const count = Math.min(pitches, 3), first = Math.floor(Math.random() * count), second = (first + 1 + Math.floor(Math.random() * (count - 1))) % count, pick = "The dice say pitch " + (first + 1) + " or " + (second + 1) + ". Take the bolder one that belongs to the subject. ";
  return (count > 1 ? pick : "") + text("painted-dice");
}
