---
name: fullstack-dev
description: Use when building or changing a web page or web app in this sandbox and the user needs to see it running. Covers how to run it so the user's preview works. For publishing or a shareable public link, use site-deploy instead.
---

# Sandbox Preview

The user sees the app in the **Preview Panel** through a gateway that forwards only port **3000** of this sandbox. Nothing on any other port is reachable from outside.

## Run the app on port 3000

- Serve the whole app on `0.0.0.0:3000`: pages, APIs, WebSocket and SSE all go through this one port, same origin. Don't make the browser call other ports; a separate backend process goes behind the port-3000 server (proxied), not called directly.
- If port 3000 is already in use, run the check script below: it reports `port_busy` with the pid holding the port. Stop that pid and start this project's server. Never move to another port, and don't stop any other process.
- The gateway sends a different `Host` header. If the dev server checks the host, allow any host.
- `/` shows the app directly (HTTP 200, no redirect), with assets loaded from the root path.
- Start the dev server yourself, with hot reload, detached with `setsid` and writing its output to a log file:

  ```
  cd <project dir> && setsid nohup <start command> > <log file> 2>&1 < /dev/null &
  ```

  When a command ends, the sandbox stops every process it started that isn't detached, so a server started with a plain `&` disappears as soon as the command returns. `nohup` alone is not enough: Node undoes it at startup, and most dev servers run on Node even when started through `npm run` or `bun run`. Keep the server running across edits; restart it only when its config changes.

## Requests from the page

- Use relative URLs only (`/api/items`), never `localhost`, an IP or a port number.
- For WebSocket, build the address from the current page (`wss:` when the page is `https:`) and reconnect when the connection drops.

## Check before reporting

After each change, run (`<skill-dir>` is the directory of this file):

```
node "<skill-dir>/scripts/preview-check.mjs" --log <dev server log file>
```

Run it as a command of its own, after the command that starts the server has returned. Don't chain it onto the start command (`… & sleep 1; node …/preview-check.mjs`): inside that command a server that is about to be stopped still answers.

It prints one line of JSON. `{"status":"ready",...}` means the preview works. Any other status comes with a `hint`: follow it, fix the problem and run the check again. Tell the user the preview is ready only after `ready`.

A `ready` result is also what opens the Preview Panel for the user: the interface has no button to open it, so it only appears when this check reports `ready`. Whenever the user wants to see the app ("preview", "show me", "open it", "I can't see it"), run the check again, even if nothing changed and it passed before; if it is not `ready`, start or fix the dev server first until it is.

## Telling the user where to look

- Never tell the user to visit `localhost`, `127.0.0.1` or any port. Those are internal to the sandbox.
- Point them to the **Preview Panel** on the right side of the interface.
- On the web interface, mention the **"Open in New Tab"** button above the Preview Panel.
- Through an IM platform, give them the generated preview link directly.

## Publishing

The preview is temporary and only lives in this sandbox. When the user wants a public or shareable link, use the site-deploy skill. A same-port, same-origin app can be deployed as is.

When the preview is `ready` and you tell the user where to look, add one short line saying the site can also be published as a public website that stays online and can be shared, and that they only need to ask. Offer it, don't publish unasked. Say it once per conversation, not after every check; skip it if the site is already published.
