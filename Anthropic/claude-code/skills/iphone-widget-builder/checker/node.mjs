import { arr, dbl, isObject, jsonText, own, prefix, sorted, str, unique } from "./values.mjs";
import { CONTROLS, KNOWN_TYPES, MAX_DEPTH, MAX_NODES, MAX_ROWS, PATH_STEPS } from "./kinds.mjs";
import { color } from "./contrast.mjs";
export function decodeNode(o) {
  if (!isObject(o) || typeof o.type !== "string")
    throw new Error("not a node");
  const props = o.props ?? {}, children = o.children ?? [], text = o.text ?? undefined;
  if (!isObject(props) || !Array.isArray(children) || text !== undefined && typeof text !== "string")
    throw new Error("not a node");
  return { type: o.type, props, children: children.map(decodeNode), text };
}
export function walk(node, visit, depth = 0) {
  visit(node, depth);
  for (const child of node.children)
    walk(child, visit, depth + 1);
}
export const rows = (node) => node.children.length && node.children[0].type === "Header" ? node.children.slice(1) : node.children;
export const hasControls = (node) => CONTROLS.has(node.type) || node.type === "List" || node.children.some(hasControls);
export function allowedLink(text) {
  if (typeof text !== "string" || !/^https:\/\//i.test(text) || text.includes("\\") || /^https:\/\/[^/?#]*@/i.test(text))
    return;
  let host = "";
  try {
    host = new URL(text).hostname.toLowerCase();
  } catch {}
  return { host };
}
export function lint(root, actions) {
  const problems = [];
  let count = 0;
  walk(root, (node, depth) => {
    count += 1;
    if (depth === MAX_DEPTH + 1)
      problems.push("tree is deeper than " + MAX_DEPTH);
    if (!KNOWN_TYPES.has(node.type))
      problems.push("unknown node type " + node.type);
    if (node.type === "Button" || node.type === "Toggle") {
      const action = str(node.props.action);
      if (action === undefined)
        problems.push(node.type + " has no action prop");
      else if (!actions.has(action))
        problems.push(node.type + " names action '" + action + "' which widget.actions does not have");
    }
    if (node.type === "Path") {
      const steps = arr(node.props.d), isStep = (s) => Array.isArray(s) && typeof s[0] === "string" && own(PATH_STEPS, s[0]) === s.length - 1 && s.slice(1).every((n) => Number.isFinite(dbl(n)));
      const wrong = steps?.slice(0, 200).find((s) => !isStep(s));
      if (!steps || wrong !== undefined || steps.length > 200) {
        problems.push((!steps ? "Path has no list `d`" : wrong !== undefined ? "Path has the step " + prefix(jsonText(wrong), 40) + ", which iOS skips" : "Path has " + steps.length + " steps, the cap is 200") + '. Steps: ["M",x,y], ["L",x,y], ["Q",cx,cy,x,y], ["C",c1x,c1y,c2x,c2y,x,y], ["A",cx,cy,r,from,to], ["Z"], with x and y from 0 to 1');
      }
    }
    for (const value of Object.values(node.props)) {
      const mesh = isObject(value) ? arr(own(value, "mesh")) : undefined;
      if (mesh && ![4, 6, 9].includes(mesh.filter((stop) => color(stop, "light")).length))
        problems.push("a mesh takes 4, 6 or 9 colors");
    }
    if (node.type === "Link" && !allowedLink(str(node.props.url)))
      problems.push("Link url must be https://, with no name before the host and no backslash");
    if (node.children.some((child, index) => child.type === "Header" && (node.type !== "List" || index > 0)) || depth === 0 && node.type === "Header") {
      problems.push("a Header is the first child of a List");
    }
    if (node.type === "List") {
      if (rows(node).length > MAX_ROWS)
        problems.push("List has " + rows(node).length + " rows, the cap is " + MAX_ROWS);
      if (node.children.some((row) => {
        let found = false;
        walk(row, (inner) => {
          if (inner.type === "List")
            found = true;
        });
        return found;
      })) {
        problems.push("a List cannot be in a row of a List");
      }
    }
    if (CONTROLS.has(node.type) && node.children.some(hasControls))
      problems.push(node.type + " has a control in its label. A control cannot be in a control");
  });
  if (count > MAX_NODES)
    problems.push("tree has " + count + " nodes, the cap is " + MAX_NODES);
  return sorted(unique(problems));
}
export function ownLinkProblem(trees, code) {
  const acts = /^\/(api|edge-api|web-api|v1|v2|mcp-registry|sandbox|oauth|claudeai-rpc|redirect|cai|logout|sso-callback|magic-link|partner-callback|connect|connect-github|github-integration|lti|referral|partner-onboarding|local_sessions\/.+|cowork_sessions\/.+|cowork\/(?!(tasks|projects?)(\/|$)).+|chat\/(local|session|cse)_.*|(code\/)?artifact\/[^/]+\/chat)(\/|$)/;
  const kept = /^\/(oauth\/(authorize|code|device)|cai\/oauth\/authorize|api\/desktop|partner-callback\/signed-out)(\/|$)/;
  let found;
  for (const tree of trees)
    walk(tree, (node) => {
      const [, host, path] = /^https:\/\/((?:www\.)?claude\.(?:ai|com))(\/[^?#]*)/.exec(node.type === "Link" ? str(node.props.url) ?? "" : "") ?? [];
      if (host && code.includes(host) && acts.test(path) && !kept.test(path))
        found ??= host + "/" + path.split("/")[1];
    });
  return found && "Link(" + found + "): the iPhone opens no link to Claude's servers, to a page that acts as it loads, or to a Cowork session. Link to another page, or take the link out";
}
export function linkProblem(trees, isPrivate, hosts) {
  if (!isPrivate)
    return;
  const outside = new Set;
  for (const tree of trees) {
    walk(tree, (node) => {
      const url = node.type === "Link" ? allowedLink(str(node.props.url)) : undefined;
      if (url && !hosts.has(url.host))
        outside.add(url.host);
    });
  }
  if (!outside.size)
    return;
  return "a widget with location or a connector can link only to hosts in `hosts`, not to " + sorted(outside).join(", ");
}
