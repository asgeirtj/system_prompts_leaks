#!/usr/bin/env node
// preview-check: is the app the user previews (port 3000 of this sandbox) up and serving "/"?
//
//   node preview-check.mjs [--log <file>] [--port <n>] [--wait <seconds>]
//
// Prints one line of JSON and exits 0 only for {"status":"ready"}:
//   ready          "/" answers 200 from this conversation's server, no new errors in the log
//   not_listening  nothing listens on the port (waited up to --wait seconds for it to come up)
//   port_busy      another conversation's process holds the port (pid given); stop it, start this project's server
//   not_detached   the server was started by the command running this check and isn't detached, so the sandbox
//                  stops it when that command ends (pid given); restart it with setsid, check in a separate command
//   http_error     "/" did not answer 200 (status or request error given)
//   log_errors     the log shows errors written since the previous check (lines given)
// Exit codes: 0 ready, 1 not ready, 2 bad arguments.
//
// Owner of the port: the listening process's ZAI_CHAT_KEY env compared with ours, read from /proc
// (Linux only). When either key is unknown the listener is treated as ours.
// Log: only output written since the previous check of the same file is scanned (state in the OS
// temp dir); the first check scans the last 200 lines.

import { createHash } from "node:crypto";
import { closeSync, openSync, readFileSync, readSync, readdirSync, readlinkSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const DEFAULT_PORT = 3000;
const DEFAULT_WAIT_S = 15;
const REQUEST_TIMEOUT_MS = 30_000;
const FIRST_SCAN_LINES = 200;
const MAX_SCAN_BYTES = 256 * 1024;
const MAX_REPORTED_LINES = 20;

const ERROR_PATTERNS = [
  /\b(?:Type|Syntax|Reference|Range)?Error:/,
  /Failed to compile/i,
  /\bEADDRINUSE\b/,
  /Traceback \(most recent call last\)/,
  /Module not found/,
  /Cannot find module/,
  /\bUnhandled(?:PromiseRejection| Runtime Error| error)/i,
  /\[vite\].*(?:error|failed)/i,
  /\bERR!/,
];

// ---------- port owner (Linux /proc) ----------

/** Socket inodes of LISTEN sockets on `port` from the text of /proc/net/tcp or tcp6. */
export function listenInodes(procNetText, port) {
  const inodes = new Set();
  for (const line of procNetText.split("\n").slice(1)) {
    const cols = line.trim().split(/\s+/);
    if (cols.length < 10 || cols[3] !== "0A") continue;
    const localPort = parseInt(cols[1].split(":").pop(), 16);
    if (localPort === port && cols[9] !== "0") inodes.add(cols[9]);
  }
  return inodes;
}

/** Value of `name` in the NUL-separated text of /proc/<pid>/environ, or null. */
export function envValue(environText, name) {
  const prefix = `${name}=`;
  for (const kv of environText.split("\0")) if (kv.startsWith(prefix)) return kv.slice(prefix.length);
  return null;
}

/**
 * The process listening on `port`. Returns null when not found or not Linux, otherwise one of:
 *   { pid, chatKey }  the holder was found (chatKey from its env, null when unreadable)
 *   { pid: null, hidden: [{ pid, cmd }] }  no readable process holds the port, but these processes of the same
 *     user can't be inspected: in the user-mode sandbox each conversation runs in its own user namespace, and from
 *     inside one, another conversation's /proc/<pid>/fd and environ are "Permission denied" while pid and cmdline
 *     stay visible (seen on the test environment, 2026-12-01). The holder is one of them.
 */
export function findListener(port, proc = "/proc") {
  let inodes = new Set();
  for (const f of ["net/tcp", "net/tcp6"]) {
    try {
      for (const i of listenInodes(readFileSync(join(proc, f), "utf8"), port)) inodes.add(i);
    } catch {
      // no such file: not Linux, or no IPv6
    }
  }
  if (inodes.size === 0) return null;
  let pids;
  try {
    pids = readdirSync(proc).filter((d) => /^\d+$/.test(d));
  } catch {
    return null;
  }
  const uid = typeof process.getuid === "function" ? process.getuid() : null;
  const hidden = [];
  for (const pid of pids) {
    let fds;
    try {
      fds = readdirSync(join(proc, pid, "fd"));
    } catch (e) {
      // Same user but unreadable: another conversation's process (platform processes run as other users)
      if (e?.code === "EACCES" && uid !== null && Number(pid) !== process.pid) {
        try {
          if (statSync(join(proc, pid)).uid === uid) {
            const cmd = readFileSync(join(proc, pid, "cmdline"), "latin1").split("\0").filter(Boolean).join(" ");
            if (cmd) hidden.push({ pid: Number(pid), cmd: cmd.slice(0, 200) });
          }
        } catch {
          // gone or unreadable: skip
        }
      }
      continue;
    }
    const holds = fds.some((fd) => {
      try {
        const t = readlinkSync(join(proc, pid, "fd", fd));
        return t.startsWith("socket:[") && inodes.has(t.slice(8, -1));
      } catch {
        return false;
      }
    });
    if (!holds) continue;
    let chatKey = null;
    try {
      chatKey = envValue(readFileSync(join(proc, pid, "environ"), "latin1"), "ZAI_CHAT_KEY");
    } catch {
      // unreadable: owner unknown
    }
    return { pid: Number(pid), chatKey };
  }
  return hidden.length > 0 ? { pid: null, hidden } : null;
}

// ---------- will the listener outlive this command? (Linux /proc) ----------

/** { ppid, session } from the text of /proc/<pid>/stat, or null. The comm field may contain spaces and parentheses. */
export function statFields(statText) {
  const rest = statText.slice(statText.lastIndexOf(")") + 2).split(" "); // state ppid pgrp session ...
  const ppid = Number(rest[1]);
  const session = Number(rest[3]);
  return Number.isInteger(ppid) && Number.isInteger(session) ? { ppid, session } : null;
}

/** Whether SIGHUP is ignored, from the text of /proc/<pid>/status; null when the line is missing. */
export function ignoresSighup(statusText) {
  const m = /^SigIgn:\s*([0-9a-fA-F]+)/m.exec(statusText);
  return m ? (BigInt(`0x${m[1]}`) & 1n) !== 0n : null; // SIGHUP is signal 1, bit 0
}

/**
 * Whether the process `pid` will be stopped when the command running this check ends.
 *
 * The sandbox's Bash tool runs each command in a new session and, when the command returns, kills every process the
 * command started except those in another session (setsid) or ignoring SIGHUP (nohup), together with their children.
 * Node resets SIGHUP to the default at startup, so `nohup node server.js &` / `nohup npm run dev &` are killed too
 * (checked: nohup'd node dies on SIGHUP, nohup'd bun and sleep don't).
 * Inside the starting command such a server still answers, which made this check report "ready" for a preview that
 * went blank a moment later (HK test, 2026-12-03).
 *
 * True only when `pid` is in this check's own session and neither it nor any ancestor up to the session leader ignores
 * SIGHUP. Anything unreadable or unexpected gives false, i.e. the same result as before this check existed.
 */
export function diesWithCommand(pid, proc = "/proc", self = "self") {
  try {
    const own = statFields(readFileSync(join(proc, String(self), "stat"), "utf8"));
    if (!own) return false;
    let p = pid;
    for (let hops = 0; hops < 64; hops++) {
      if (p === own.session) return true; // reached the leader of this command's session: nothing detached it
      if (p <= 1) return false;
      const st = statFields(readFileSync(join(proc, String(p), "stat"), "utf8"));
      if (!st || st.session !== own.session) return false; // setsid, or started by another command / service
      if (ignoresSighup(readFileSync(join(proc, String(p), "status"), "utf8")) !== false) return false;
      p = st.ppid;
    }
    return false;
  } catch {
    return false;
  }
}

// ---------- HTTP ----------

/** GET / without following redirects. Resolves { status } or { error, code }. */
export function getRoot(port, host = "127.0.0.1", timeoutMs = REQUEST_TIMEOUT_MS) {
  return new Promise((done) => {
    const req = request({ host, port, path: "/", method: "GET", timeout: timeoutMs }, (res) => {
      res.resume();
      done({ status: res.statusCode, location: res.headers.location });
    });
    req.on("timeout", () => req.destroy(Object.assign(new Error(`no response in ${timeoutMs / 1000}s`), { code: "ETIMEDOUT" })));
    req.on("error", (e) => done({ error: e.message, code: e.code }));
    req.end();
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** GET /, retrying while nothing listens, until `waitMs` has passed. */
async function getRootWaiting(port, waitMs) {
  const deadline = Date.now() + waitMs;
  for (;;) {
    let res = await getRoot(port);
    // Some servers bind only to ::1 when asked for "localhost".
    if (res.code === "ECONNREFUSED") {
      const v6 = await getRoot(port, "::1");
      if (v6.code !== "ECONNREFUSED" && v6.code !== "EADDRNOTAVAIL" && v6.code !== "EAFNOSUPPORT") res = v6;
    }
    if (res.code !== "ECONNREFUSED" || Date.now() >= deadline) return res;
    await sleep(500);
  }
}

// ---------- log ----------

function statePath(logFile) {
  const id = createHash("sha256").update(resolve(logFile)).digest("hex").slice(0, 16);
  return join(tmpdir(), `preview-check-${id}.json`);
}

/** Text written to `logFile` since the previous call (last FIRST_SCAN_LINES lines the first time). */
export function readNewLog(logFile, stateFile = statePath(logFile)) {
  const size = statSync(logFile).size;
  let offset = null;
  try {
    const prev = JSON.parse(readFileSync(stateFile, "utf8"));
    if (Number.isInteger(prev.offset) && prev.offset <= size) offset = prev.offset; // smaller file: truncated, start over
  } catch {
    // first check of this file
  }
  const first = offset === null;
  const start = Math.max(first ? 0 : offset, size - MAX_SCAN_BYTES);
  const buf = Buffer.alloc(size - start);
  const fd = openSync(logFile, "r");
  try {
    readSync(fd, buf, 0, buf.length, start);
  } finally {
    closeSync(fd);
  }
  try {
    writeFileSync(stateFile, JSON.stringify({ offset: size }));
  } catch {
    // can't remember the offset: next check rescans, still correct
  }
  let text = buf.toString("utf8");
  if (first) text = text.split("\n").slice(-FIRST_SCAN_LINES).join("\n");
  return text;
}

export function errorLines(text) {
  return text
    .split("\n")
    .map((l) => l.replace(/\x1b\[[0-9;]*m/g, "").trimEnd())
    .filter((l) => ERROR_PATTERNS.some((p) => p.test(l)));
}

// ---------- check ----------

export async function check({
  port = DEFAULT_PORT,
  log,
  waitMs = DEFAULT_WAIT_S * 1000,
  ownKey = process.env.ZAI_CHAT_KEY || null,
  listener = findListener,
  dies = diesWithCommand,
  logState,
} = {}) {
  const res = await getRootWaiting(port, waitMs);
  if (res.code === "ECONNREFUSED") {
    return {
      status: "not_listening",
      port,
      hint: `Nothing listens on port ${port}. Start the dev server on 0.0.0.0:${port} in the background and check again; if it exited, read its log.`,
    };
  }

  const owner = listener(port);
  if (owner && owner.pid === null && ownKey) {
    const list = owner.hidden.map((p) => `pid ${p.pid} (${p.cmd})`).join(", ");
    return {
      status: "port_busy",
      port,
      candidates: owner.hidden,
      hint: `Port ${port} is held by a process of another conversation, not this project's server. It is one of: ${list}. Stop the one that is a web server (kill <pid>), start this project's dev server on port ${port} and check again.`,
    };
  }
  if (owner && owner.chatKey && ownKey && owner.chatKey !== ownKey) {
    return {
      status: "port_busy",
      port,
      pid: owner.pid,
      hint: `Port ${port} is held by another process (pid ${owner.pid}), not this project's server. Stop it (kill ${owner.pid}), start this project's dev server on port ${port} and check again.`,
    };
  }
  if (owner && owner.pid && dies(owner.pid)) {
    return {
      status: "not_detached",
      port,
      pid: owner.pid,
      hint: `The server on port ${port} (pid ${owner.pid}) was started by this same command without setsid, so the sandbox stops it as soon as this command ends and the preview goes blank (nohup alone doesn't help: Node undoes it). Stop it (kill ${owner.pid}), start it again with \`setsid nohup <start command> > <log file> 2>&1 < /dev/null &\`, then run this check as a separate command.`,
    };
  }

  if (res.status !== 200) {
    const got = res.status ? `HTTP ${res.status}${res.location ? ` (redirect to ${res.location})` : ""}` : res.error;
    return {
      status: "http_error",
      port,
      ...(res.status ? { httpStatus: res.status } : { error: res.error }),
      hint: `GET / on port ${port} returned ${got}; it must answer 200 directly. ${log ? "Read the recent log, fix it and check again." : "Read the dev server log, fix it and check again."}`,
    };
  }

  if (log) {
    let text;
    try {
      text = readNewLog(log, logState);
    } catch (e) {
      return { status: "http_error", port, httpStatus: 200, error: `can't read log ${log}: ${e.message}`, hint: "Pass the file the dev server writes its output to with --log." };
    }
    const lines = errorLines(text);
    if (lines.length > 0) {
      return {
        status: "log_errors",
        port,
        httpStatus: 200,
        lines: lines.slice(-MAX_REPORTED_LINES),
        hint: "The page loads but the dev server log shows new errors. Fix them and check again.",
      };
    }
  }

  return { status: "ready", port, httpStatus: 200 };
}

// ---------- CLI ----------

export async function main(argv = process.argv.slice(2), out = (s) => process.stdout.write(`${s}\n`)) {
  let opts;
  try {
    ({ values: opts } = parseArgs({
      args: argv,
      options: { log: { type: "string" }, port: { type: "string" }, wait: { type: "string" } },
    }));
  } catch (e) {
    out(JSON.stringify({ status: "invalid_args", error: e.message, hint: "Usage: preview-check.mjs [--log <file>] [--port <n>] [--wait <seconds>]" }));
    return 2;
  }
  const port = opts.port === undefined ? DEFAULT_PORT : Number(opts.port);
  const wait = opts.wait === undefined ? DEFAULT_WAIT_S : Number(opts.wait);
  if (!Number.isInteger(port) || port < 1 || port > 65535 || !Number.isFinite(wait) || wait < 0) {
    out(JSON.stringify({ status: "invalid_args", error: "--port must be a port number and --wait a number of seconds", hint: "Usage: preview-check.mjs [--log <file>] [--port <n>] [--wait <seconds>]" }));
    return 2;
  }
  const result = await check({ port, log: opts.log, waitMs: wait * 1000 });
  out(JSON.stringify(result));
  return result.status === "ready" ? 0 : 1;
}

// 按真实路径比较：经软链 / bind mount 的路径调用时 argv[1] 和 import.meta.url 不一样，
// 直接比会让 main() 不跑、什么都不输出还退出 0（看起来像检查通过）
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  process.exitCode = await main();
}
