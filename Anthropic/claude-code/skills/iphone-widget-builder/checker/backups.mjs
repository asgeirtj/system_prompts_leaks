import { render } from "./render.mjs";
import { Runtime } from "./runtime.mjs";
import { prefix } from "./values.mjs";
const MOST_MS = 5000, LABEL = " with its backup request";
const formOf = (address) => address.replace(/(^\w+:\/\/[^/?]*|\/v\d+)|\d[\d,.-]*/g, (_, kept) => kept ?? "0");

class FailingRuntime extends Runtime {
  asked = new Map;
  forced = new Set;
  checked(text, method) {
    if (method === "GET" && !this.asked.has(formOf(text)))
      this.asked.set(formOf(text), text);
    return super.checked(text, method);
  }
  perform(text, url) {
    if (formOf(text) !== this.options.failing)
      return super.perform(text, url);
    this.forced.add("fetch(" + prefix(text, 160) + "): HTTP 404");
    return { status: 404, headers: "{}", body: "Not Found", extraBlocks: 0 };
  }
}
export async function drawBackups(v) {
  const { input, report } = v;
  if (input.connector || input.light || input.mayBeDataOnly || !v.runtime.loadCalls.has("fetch"))
    return;
  const until = Date.now() + MOST_MS, before = report.faults.length;
  const load = (failing) => {
    const runtime = new FailingRuntime(input.code, { ...v.runtime.options, failing });
    runtime.answer = input.answer;
    return runtime.run("load", "", null, input.state ?? null, v.context("medium")).then((state) => ({ runtime, state }), (error) => ({ runtime, error }));
  };
  const usual = await load();
  if (usual.error || usual.runtime.failedFetches.length)
    return;
  for (const [form, address] of usual.runtime.asked) {
    if (Date.now() > until || report.faults.length > before)
      return;
    const { runtime, state, error } = await load(form), backup = [...runtime.asked].find(([other]) => !usual.runtime.asked.has(other))?.[1];
    if (!backup)
      continue;
    const lines = runtime.failedFetches.filter((line) => !runtime.forced.has(line) && !usual.runtime.replacedFetches.has(line)), cause = ". The check made " + prefix(address, 160) + " fail, and load() then asked for ";
    for (const line of lines)
      v.runtime.fail(line + cause + "this address");
    if (lines.length || runtime.unanswered > usual.runtime.unanswered)
      continue;
    if (error)
      report.add("load", error.message + cause + prefix(backup, 160) + ". Mend the code, or give the second address its own reply in replies.json", { state: LABEL });
    else if (!before) {
      const { storage } = v.runtime;
      v.runtime.storage = runtime.storage;
      render(v, state, LABEL);
      v.runtime.storage = storage;
    }
  }
}
