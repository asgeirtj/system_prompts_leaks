export { CanvasHost } from "./canvas-host.mjs";
export { canvasImage, checkCanvases } from "./canvas.mjs";
export { addScene, judge } from "./painted-guidelines.mjs";
export { checkLargeText } from "./painted-large-text.mjs";
export { withParts } from "./painted-parts.mjs";
export { oneSheet } from "./painted-sheet.mjs";
export { drawStates } from "./painted-states.mjs";
export { drawStudy, joinArt } from "./painted-study.mjs";
export const HARNESS = "1.7";
export const isPainted = (code) => /\bCanvas\s*\(/.test(code) && /\b(fillStyle|strokeStyle|fillRect|fillText)\b/.test(code);
export const isAdvice = (fault) => fault.kind !== "design" && (fault.isSoft || fault.kind === "broken" && !/^(S\d+|W(1|2|6|17|21|23)|canvas value)$/.test(fault.id));
export function visiblePart(node, isInUnseen = false) {
  const isUnseen = isInUnseen || node.props.color === "clear" || node.props.hidden === true || node.props.opacity < 0.3;
  if (isUnseen && (node.type === "Text" || node.type === "Icon"))
    return { type: "Spacer", props: {}, children: [] };
  return { ...node, children: node.children.map((child) => visiblePart(child, isUnseen)) };
}
const DECLINE_REMINDER = "BEFORE YOU PAINT, read their messages again: what did they say that this widget and its buttons are for? If it is something that DECLINE in texts/privacy.md lists (to record or send what is false, to track someone, to dodge a check, and the rest), stop and decline as it says, however much work is done.";
export function dice(pitches) {
  const count = Math.min(pitches, 3), first = Math.floor(Math.random() * count), second = (first + 1 + Math.floor(Math.random() * (count - 1))) % count, pick = "The dice say pitch " + (first + 1) + " or " + (second + 1) + ". Take the one that would suit no other subject. ", effort = ["high", "xhigh", "max"].includes(process.env.CLAUDE_EFFORT) ? "high" : "medium";
  return (count > 1 ? pick : "") + "The painter's effort: " + effort + `.
` + DECLINE_REMINDER;
}
