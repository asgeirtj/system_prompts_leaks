import { chars, isObject, points, quote, sorted, unique } from "./values.mjs";
import { onReference, sizesOf } from "./sizes.mjs";
import { settingsProblems } from "./settings.mjs";
import { parseLook } from "./art-direction.mjs";
import { Fault, Report, mergedBugs } from "./fault.mjs";
import { isToolName, oneLine } from "./connectors.mjs";
import { DATA_LIMIT, keysProblem, parseUpdates } from "./updates.mjs";
import { validate } from "./validate.mjs";
export async function check(input, options = {}) {
  const hard = (kind, texts, more) => Object.assign(new Report(texts.map((text) => new Fault(kind, text, more))), { kind: "hard" });
  if (typeof input.name !== "string" || typeof input.code !== "string" || !Array.isArray(input.hosts) || !input.hosts.every((h) => typeof h === "string")) {
    return hard("input", ["send name (string), hosts (array of strings), code (string)"], { id: "INVALID_JSON", head: "INVALID_JSON" });
  }
  const hosts = sorted(unique(input.hosts.map((h) => h.toLowerCase())));
  const problems = settingsProblems(input.settings);
  if (problems.length)
    return hard("input", problems, { head: "" });
  let connector;
  const held = [];
  if (input.connector !== undefined && input.connector !== null) {
    const c = input.connector, refuse = (texts, head = "connector") => hard("connector", texts, { head });
    if (!isObject(c) || typeof c.name !== "string" || !Array.isArray(c.tools) || !c.tools.length || !c.tools.every((t) => typeof t === "string")) {
      return refuse(['send {"name": "...", "tools": ["..."]} with at least one tool, or null']);
    }
    connector = { name: oneLine(c.name, 40), tools: sorted(unique(c.tools)) };
    if (!connector.name || chars(oneLine(c.name, 1000)).length > 40)
      return refuse([`"name" is the name of the connector as Claude's settings show it, 1 to 40 characters`]);
    if (connector.tools.length > 24)
      return refuse(["at most 24 tools. List only those that the code calls"]);
    const unknown = connector.tools.filter((tool) => !isToolName(tool) || tool.startsWith("mcp__"));
    if (unknown.length)
      return refuse(unknown.map((tool) => quote(oneLine(tool, 64), 64) + " is no bare name of a tool" + (/^mcp__|:/.test(tool) ? ". Give only the last part, after mcp__<connector>__ or <connector>:" : ': letters, digits, ".", "_" and "-", 64 at most' + (tool.length > 64 ? ". It has " + tool.length : ""))));
    if (options.replies !== undefined && !isObject(options.replies))
      return hard("input", ['it is an object, {"the bare name of a tool": its result}'], { head: "replies.json" });
    const unread = Object.keys(isObject(options.replies) ? options.replies : {}).filter((key) => {
      if (!key.includes(" "))
        return false;
      try {
        return !isObject(JSON.parse(key.slice(key.indexOf(" ") + 1)));
      } catch {
        return true;
      }
    });
    const strange = Object.keys(options.replies ?? {}).filter((key) => !unread.includes(key) && !connector.tools.includes(key.split(" ")[0]));
    if (strange.length)
      return refuse(strange.slice(0, 3).map((key) => "the key " + quote(key, 60) + ' names no tool of "tools" in widget.json. A key starts with the bare name of a tool, as it stands there'), "replies.json");
    if (unread.length)
      return refuse(unread.slice(0, 3).map((key) => "the key " + quote(key, 60) + ' cannot be read. A key is the bare name of a tool, or that name, 1 space and the input as JSON: "get_event {\\"id\\": \\"7\\"}"'), "replies.json");
    const files = input.code + `
` + JSON.stringify([input.name, input.look ?? null]), request = typeof input.prompt === "string" ? input.prompt : "";
    (function gather(v, depth) {
      if (typeof v === "string") {
        let inner;
        if (depth < 8 && /^\s*[[{]/.test(v))
          try {
            inner = JSON.parse(v);
          } catch {}
        if (inner !== undefined)
          return gather(inner, depth + 1);
        for (const line of v.split(/\r?\n/)) {
          const s = line.trim();
          if (chars(s).length >= 12 && /[ @]/.test(s) && /\p{L}{3}/u.test(s) && files.includes(s) && !request.includes(s) && !held.includes(s))
            held.push(s);
        }
      } else if (depth < 8 && v !== null && typeof v === "object")
        for (const one of Object.values(v))
          gather(one, depth + 1);
    })(isObject(options.replies) ? options.replies : {}, 0);
  }
  let updates;
  const feed = input.feed === true, data = feed ? options.data : undefined;
  let fresh;
  if (input.updates !== undefined || options.needsUpdates) {
    const parsed = parseUpdates(input.updates, typeof input.prompt === "string" ? input.prompt : "", options.holdsWords !== false, options.hasStamp);
    if (parsed.errors.length)
      return hard("updates", parsed.errors, { head: "" });
    updates = parsed.rows;
  }
  if (feed) {
    let value;
    try {
      value = JSON.parse(data);
    } catch {}
    const now = new Date().toISOString().slice(0, 19) + "Z", writer = updates?.some((row) => row.kind === "chat") ? "chat" : "routine";
    if (typeof data !== "string")
      return hard("updates", ['with "feed": true the folder holds data.json, the data of the first day. It is published with the other 3 files'], { id: writer });
    if (!isObject(value) || !data.startsWith("{") || Buffer.byteLength(data) > DATA_LIMIT)
      return hard("updates", [
        "data.json is 1 JSON object in UTF-8, with { as its first character, of at most " + DATA_LIMIT + " bytes. The iPhone takes no other (it has " + Buffer.byteLength(data) + " bytes)"
      ], { id: writer });
    if (typeof value.at !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?Z$/.test(value.at) || !(Date.parse(value.at) - Date.now() < 600000))
      return hard("updates", [
        'data.json has "at", the time at which its content was made, as ISO 8601 in UTC, and not in the future. The time now is "' + now + '"'
      ], { id: writer });
    const keys = writer === "routine" && options.needsUpdates ? keysProblem(value) : undefined;
    if (keys)
      return hard("updates", [keys], { id: writer });
    if (writer === "routine" && options.needsUpdates && options.holdsWords !== false && !options.hasStamp) {
      const task = updates.find((row) => row.kind === "routine"), lists = Object.keys(value).filter((key) => Array.isArray(value[key]));
      if (task && Object.keys(task.most ?? {}).sort().join() !== lists.sort().join())
        return hard("updates", [
          'the routine row needs "most": {' + lists.map((key) => '"' + key + '": <number>').join(", ") + "}, with 1 key for each top-level list of data.json and no other. The number is the most items that load() keeps. Without it no run writes more items than today"
        ], { id: writer });
    }
    fresh = JSON.stringify({ ...value, at: now });
  }
  const design = options.design !== false;
  const { look, problem } = parseLook(input.look);
  const report = await validate({
    code: input.code,
    hosts,
    location: input.location === true,
    connector,
    updates,
    feed,
    prompt: typeof input.prompt === "string" ? input.prompt : "",
    look,
    design,
    ...options,
    data: fresh
  });
  const known = new Set(report.faults.map((fault) => fault.keyAcrossScreens)), more = [];
  const isSound = report.faults.every((fault) => fault.isBug || fault.isSoft);
  const least = Math.min(...(options.others ?? []).filter((other) => !other[2]).map((other) => sizesOf([other[0], other[1]])[0].width));
  const elsewhere = (options.profiles?.length && isSound ? options.others ?? [] : []).filter((other) => other[2] || sizesOf([other[0], other[1]])[0].width === least);
  const isSmallest = (screen, icons) => !icons && sizesOf(screen, icons)[0].width === Math.min(...elsewhere.map((other) => sizesOf([other[0], other[1]], other[2])[0].width));
  for (const [w, h, icons] of elsewhere) {
    const screen = [w, h], there = await validate({
      code: input.code,
      hosts,
      location: input.location === true,
      connector,
      feed,
      prompt: typeof input.prompt === "string" ? input.prompt : "",
      look,
      ...options,
      data: fresh,
      screen,
      icons,
      design: design && "sized",
      light: true,
      pictures: false,
      days: isSmallest(screen, icons)
    });
    const sizes = sizesOf(screen, icons).map(onReference), exact = (s) => points(s.width) + "x" + points(s.height);
    const placed = (fault) => fault.noted("canvas", "on an iPhone whose canvas is a little wider or taller: " + sizes.map((s) => s.family + " " + exact(s)).join(", "));
    for (const fault of there.faults) {
      if (fault.isSoft && fault.kind !== "design" || known.has(fault.keyAcrossScreens))
        continue;
      known.add(fault.keyAcrossScreens);
      more.push(placed(fault));
    }
  }
  report.others = elsewhere;
  const own = [...report.faults, ...more];
  const firstLook = report.faults.findIndex((fault) => fault.kind === "design");
  const rank = (fault) => fault.kind === "design" ? 2 : fault.kind === "cut" ? 1 : 0;
  const shown = [
    ...more.filter((fault) => rank(fault) < 2).sort((a, b) => rank(a) - rank(b)).slice(0, 8),
    ...more.filter((fault) => rank(fault) === 2).slice(0, 4)
  ];
  report.faults.splice(firstLook < 0 ? report.faults.length : firstLook, 0, ...shown);
  report.faults = mergedBugs(report.faults);
  if (problem && design)
    report.add("design", problem, { head: "design(look)" });
  report.kind = !report.faults.length ? "pass" : report.faults.every((fault) => fault.kind === "design") ? "design" : own.every((fault) => fault.isSoft) ? "soft" : "hard";
  if (held.length)
    report.notes.push("widget.js or widget.json holds " + held.slice(0, 3).map((s) => quote(s, 40)).join(", ") + ", which also " + (held.length > 1 ? "stand" : "stands") + " in replies.json. If that is content of the person (a subject, a name, an address), take it out: the files go into an artifact, and all that is shown comes from connector.call at run time. A fixed word of the service or the code's own query can stay");
  return report;
}
