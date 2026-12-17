Runtime contract 0.2.110


Capability namespaces live behind `claude.use(name)`: `const db = await claude.use("db")` resolves the capability's namespace, or `null` when this view cannot run it (not served, not granted, or failed to load — indistinguishable by design). Branch on `null` and design for absence. `window.claude` carries only `use`: no `window.claude.db`, `.room`, or `.artifact` member is ever promised, so never read one — render the page without them and light features up when the promise resolves (later, never within your script's first run, and unordered with DOMContentLoaded; `null` can take 60+ s if no viewer answers). The resolved namespace is frozen and platform-owned: call its functions and keep the reference; never assign to it, `defineProperty` on it, or replace a member (wrap it for your own helpers). Permission stays on the calls: a consent prompt, rate limit, or policy refusal arrives on the first call, never from `use()`. Awaiting `use("db")` again is free (memoized); an unknown name resolves `null`.

Values from connectors, shared data, files, Claude's answers or other viewers are never markup, even a number or a currency code: set them with textContent, or escape & < > " ' before they join an HTML or SVG string, chart labels and attributes included. Link to a URL found in them only if it starts with `https://`; an asset's `/_blob/` url is fine. JSON saved inside a `<script>` is the exception: leave it as JSON and write each < as \u003c. To keep such a value's own formatting, as of an HTML mail or rendered Markdown, pass the HTML through DOMPurify (npm/dompurify@3.5.0/dist/purify.min.js; older versions have known holes), never a filter of your own; forbid form controls but keep task-list ticks, show it in a shadow root, and set contain:paint and overflow:auto on a separate wrapper around the shadow host (the HTML can restyle the host itself). If DOMPurify is missing, show plain text taken with DOMParser; innerHTML runs handlers even on a detached element. A mail needs its own styles and body: sanitize it with WHOLE_DOCUMENT and RETURN_DOM and append the result itself (the `<html>` element, not a Document), in a host that is black on white in both themes. Anything but a mail takes the page's colors: forbid its style tags and its style, color and bgcolor attributes.  
In a Team or Enterprise organization, an artifact's owner and the editors in that organization can usually see which colleagues opened it and when each last did, and anyone who can read a db document can see when it was last written, so on a page with few visitors an answer saved without a name can be matched to a person by timing, and nothing tells visitors this unless the page does.

--- capability: mcp ---

`mcp` lets a page call the viewer's claude.ai connectors: `await claude.use("mcp")` (`null`: unavailable); calls use the viewer's credentials, never exposing tokens. Declare `capabilities: {mcp: {servers: [{server, tools}]}}`; `server` is a connector's display name, or `host:NAME` for a local MCP server on the viewer's device (Claude app only; else `server_not_connected`). Keep the manifest minimal: a viewer-consented grant; outside viewers get `null`. Two arms: DISPLAYING data registers `watchTool(server, tool, input, handler, opts?)` (replays cache, refreshes when stale, polls only via `refetchInterval`); an ACTION calls `callTool` once and reads `result.payload` or `(await server(name)).<tool>(input)` for the payload. Tool failures REJECT (`tool_error`); watches get error events. Branch UX per error code, retry only `retryable` errors, drop data on authz denials, show freshness (`cache.storedAt`). Types omit tool arguments: read `describeTool` or observe a real call, else say so at publish; never guess.

Where a connector's tools are listed to you as `mcp__<connector>__<tool>`: in the declaration, server is the connector's display name, usually `<connector>` with its underscores read as spaces, and tools holds the exact `<tool>` names. Viewers are shown these names as written, and nothing checks them against the user's connectors. A result's payload can hold only its first text block: where a tool answers in several, such as one per item, parse each JSON text block of result.content from callTool or a watch's event. A watchTool handler's data event is {type:"data", result}: read event.result.payload. Never run a write only to learn its result. What a call returns is the user's real data: learn its shape, and never put those values in the page as sample data.  
If Claude Code Remote's tools are listed to you: declare the connector by that exact name, and know that a page gets fewer of its tools than you do. Most viewers' pages get at most create_trigger, delete_trigger, fire_trigger, list_environments, list_triggers and update_trigger, a few also cancel_trigger_run and duplicate_trigger, and no page gets create_session or send_message. No setting of the viewer's or their organization's adds to them. So build on those tools, have the page call listTools() and show a feature as unavailable where its tool is missing, and for sessions link to https://claude.ai/code.  
A page is given a capability with declare_capabilities, whose capabilities argument is the page's whole declaration; read_declaration shows what is stored. New page: publish it, then declare. Existing page gaining a capability: declare first, then publish the code that uses it. Page losing one: publish first, then declare.

```ts
/**
 * The `mcp` capability — call the viewer's connected MCP tools from inside a frame.
 *
 * One decision, two arms: displaying data that should stay current is
 * `watchTool`; performing an action once is `callTool`. Use `listTools()`
 * to see which servers the viewer has available, and `server(name)` for a
 * handle whose methods are one server's tools. Calls run with the
 * viewer's credentials; your code never sees tokens. Obtain the
 * namespace with `const mcp = await claude.use("mcp")` — `null` means
 * this view cannot run the capability; design for absence. Besides the
 * viewer's connectors, a view may reach Claude's own servers for this
 * artifact (`kind: "artifact"` in `listTools()`; today `artifacts_data`,
 * this artifact's document store, on a page that declared `db`): then
 * `use("mcp")` resolves whatever the connector manifest's state — none
 * declared, or declared but not granted to this viewer.
 *
 * Claude Docs (connector `"Claude Docs"`, manifest entry `{server:
 * "Claude Docs", tools: [...]}` naming the tools the page calls): a page
 * can `read` the Claude Sheets its VIEWER can open, and create a NEW Doc
 * they own with `batch`. It cannot change a Sheet, read or edit their
 * existing Docs, or share, list or search their documents, and some
 * Sheets are out of its reach, such as one restricted to named people.
 * The viewer allows each tool as for any connector, and later calls
 * usually run without asking, whether or not the viewer wanted a new
 * Doc. Only your page's code can check that: create only when the viewer
 * uses a control that says so, once per use, with `callTool`, never on
 * load or a timer.
 *
 * A Sheet takes the reads that the connector's `guide` tool teaches you;
 * `describeTool` gives the forms. To create a Doc, send these members
 * and no others:
 *
 *     callTool("Claude Docs", "batch", {container: {kind: "project",
 *       create: {name, doc: {markdown}}}, batch: []})
 *
 * `name`, the title: 1-200 code points, none of them `\p{Cc}`, `\p{Cf}`,
 * `\p{Zl}` or `\p{Zp}` (so no line break or tab) except U+200C and
 * U+200D. `markdown`: not empty, under 32 KB as UTF-8 bytes (not
 * `.length`); Docs refuses an image, footnote or TeX math in it. Check
 * the `name` and the size first: outside those limits, or with an extra
 * member, the call rejects `self_only`. A create's outcomes (other
 * codes: as below):
 * - resolves: `payload` includes `created: true` and may include `url`;
 *   link to `url` if set.
 * - `approval_required`: declined, or this view cannot ask. Keep the
 *   control; say creating the document needs the viewer's approval, and
 *   that claude.ai asks for it when the artifact is open there.
 * - `tool_error` whose `result?.structuredContent` is `{created: false,
 *   reason}`: nothing was created. Say so and show `reason`, a code such
 *   as `unsupported_construct` (an image, footnote or TeX math); do not
 *   show `message`, it is JSON.
 * - other `tool_error`, `server_unavailable`, `upstream_error`: the
 *   document may exist. Say so and suggest checking Claude Docs; call
 *   again only on a new click, whatever `retryable` says.
 */

declare namespace Claude {
  /**
   * Failure design — read before writing any call site. Connector calls
   * fail routinely in normal operation (lapsed auth, a connector the
   * viewer has not added, a briefly unreachable upstream), and each code
   * on {@link Claude.mcp.McpError} has a different correct response.
   * Design the page's degraded states alongside its happy path:
   *
   * - Branch the UX on the error `code`, never on message text, and
   *   never collapse all failures into one generic banner. A single
   *   catch-all ("transient connector failure", "something went wrong")
   *   is the named anti-pattern for this capability: it hides the one
   *   action that would fix the page (reconnect, add the connector,
   *   choose one, or simply wait) and turns recoverable states into
   *   dead ends. A default branch with generic copy is fine for codes
   *   you do not handle individually — the anti-pattern is collapsing
   *   the codes that do have a distinct fix into that one banner.
   * - Retry only errors stamped `retryable: true` (today
   *   `server_unavailable`, `rate_limited` if it ever fires, and the
   *   `upstream_error` a first call gets when the viewer's consent for
   *   that connector could not be asked or was left undecided just now)
   *   — at most once per user-visible refresh, after a short randomized
   *   delay, honoring `retryAfterMs` when present, and ONLY for reads.
   *   `server_unavailable` (the runtime's reply timeout and upstream
   *   5xx land here) and `upstream_error` are AMBIGUOUS outcomes for
   *   writes: a rejection is NOT proof the tool did not run. Re-issue a
   *   write only behind a fresh user gesture, and where the connector
   *   offers a read, re-read state first. Never retry `needs_reauth` or
   *   `server_not_connected` unattended — neither is ever stamped
   *   `retryable`: `needs_reauth` means credential refresh was already
   *   exhausted upstream, and `server_not_connected` means the viewer has
   *   no callable connector by that name, most often for one of the
   *   reasons listed under that code below (for a `host:` server: no host
   *   bridge on this surface, or the local server is not running). None of
   *   those clears by repeating the call at once: the viewer has to act, or
   *   an unreachable connector has to answer again, and a later viewer
   *   action may bring a host server back. Render the documented fallback
   *   or no-host fallback copy instead.
   * - Consent is readable and requestable per connector via the
   *   `permissions` capability's scoped names: `"mcp:<server>"`, with
   *   the server name exactly as declared in the manifest (the same
   *   string passed to {@link Claude.mcp.callTool}). A multi-connector
   *   page should gate each section on its own server's state
   *   (`state("mcp:<server>")`) and ask per section
   *   (`request(["mcp:<server>"])`) rather than asking for everything
   *   up front; bare `"mcp"` remains the whole-manifest aggregate —
   *   "granted" only when every declared server is covered, and asking
   *   it asks for all of them. `use("mcp")` resolving non-`null` is
   *   the availability gate. Any state other
   *   than `"unavailable"` from a permissions read means present, and
   *   `"prompt"` means proceed (the first call asks) — never gate
   *   rendering on `=== "granted"`, and tolerate rejection on any
   *   permissions read (`.catch(() => "unavailable")`). Handle the
   *   lifecycle rejection codes on every call — availability is
   *   per-view and can change across a re-boot.
   * - A tool-level failure REJECTS with `tool_error` (the connector was
   *   reachable and answered, but reported failure) — the full result
   *   envelope rides the rejection's `result` field for the rare
   *   inspector. An immediate retry with the same arguments rarely
   *   helps; surface the reported message in the affected section.
   * - Host servers (`host:NAME`): a manifest entry whose `server`
   *   starts with `host:` names an MCP server running on the VIEWER'S
   *   DEVICE, reached through the Claude app that shows the page (the
   *   desktop app first). `NAME` is the local server's name with
   *   anything outside `[A-Za-z0-9_-]` replaced by `_`. The API is the
   *   same — `callTool("host:filesystem", "read_file", {...})`, consent
   *   per server via `"mcp:host:filesystem"` — with three differences:
   *   outside the app (a browser tab, an embedded drawer) every call
   *   fails — `server_not_connected` once the shell routes `host:`
   *   calls to the app; the service itself never runs a `host:` tool —
   *   and there `listTools()` then omits the server, so always render a
   *   no-host fallback; the app may ask the viewer to confirm a call
   *   that is not annotated read-only, which can take a while or come
   *   back `cancelled`; and only the Artifact's owner can use host
   *   servers for now. Once the shell routes `host:` calls to the app,
   *   tool input goes to the device rather than the service, which then
   *   sees which tool ran, never its arguments.
   * - Pages that make several calls per refresh (dashboards,
   *   multi-section reports) contain each failure in the section it
   *   affects: one failed call annotates or greys out its own section
   *   while the rest render normally. Keep the previous successful
   *   data visible with a stale/last-updated indicator (drive it from
   *   the result's `cache.storedAt`, never `Date.now()`), and prefer
   *   {@link Claude.mcp.watchTool} for such sections — it replays,
   *   refreshes, and coalesces for you. When every section fails at
   *   once with the same code, treat it as a page-level condition:
   *   show one message with a reload affordance instead of repeating
   *   the same error in every section.
   * - In a {@link Claude.mcp.watchTool} handler: transient errors keep
   *   last-good data; authz denials (`needs_reauth`,
   *   `server_not_connected`, `blocked_by_policy`, `approval_required`)
   *   RETRACT rendered data; registration failures mean no live updates
   *   will ever arrive — full doctrine on {@link Claude.mcp.watchTool}.
   */
  namespace mcp {
    /**
     * Rejection shape for {@link callTool} and {@link listTools}, and
     * the `error` payload of {@link watchTool} events. Branch on `.code`
     * for UX; `.message` is human-readable but not localized. `.server`
     * echoes the connector display name when the failure is scoped to
     * one connector.
     *
     * For one of Claude's own servers (`kind: "artifact"`) the codes keep
     * their meaning with these readings: `not_in_manifest` — this
     * artifact's data is not reachable for this viewer any more (or the
     * call named another artifact); `bad_request` — a tool the page may
     * not call, or malformed input; `capability_disabled` — this view has
     * lost its binding to the server; `server_unavailable` (retryable) —
     * the server did not answer in time or is paused; `tool_error` — the
     * store refused the operation, `.message` carrying its error envelope
     * as JSON text (`{"error":{"code", ...}}`) and `.result` the whole
     * result. `needs_reauth`, `selection_required` and
     * `blocked_by_policy` do not arise for them.
     */
    interface McpError {
      code: McpErrorCode;
      /** Connector display name (e.g. `"Google Calendar"`), when applicable. */
      server?: string;
      message: string;
      /**
       * Stamped ONLY as `true`, by the layer that produced the error,
       * when repeating the call unattended (no viewer action) may
       * succeed — correct even for codes newer than this contract.
       * Absent = do not auto-retry. Licenses AT MOST one retry per
       * user-visible refresh, after a short randomized delay; honor
       * `retryAfterMs`. Never loop.
       */
      retryable?: boolean;
      /** Earliest sensible retry, ms from receipt (shell-clamped at 60 s max). */
      retryAfterMs?: number;
      /** Present on `tool_error`: the full result envelope the tool
       * returned, for the rare inspector that needs more than
       * `.message`. */
      result?: unknown;
    }

    /**
     * Stable error codes. Treat unknown codes as `"upstream_error"`.
     *
     * - `needs_reauth` — connector token expired/revoked. The shell
     *   usually pre-empts this with its own reconnect prompt at the first
     *   refused call, so don't build an always-on reconnect banner; keep a
     *   lightweight in-frame fallback ("Reconnect {server} in claude.ai
     *   Settings → Connectors") for mid-session lapses and
     *   dismissed/suppressed prompts.
     * - `server_not_connected` — no callable connector with this display
     *   name for the current viewer: most often it is not added, was added
     *   but not connected, or was unreachable at the viewer's last connector
     *   check (`message` may say which; never branch on it). A signed-out
     *   connector usually arrives as `needs_reauth` instead. At the first
     *   refused call the shell may also prompt the viewer to add or connect
     *   the connector (never for an unreachable one); in-frame fallback:
     *   "{server} isn't connected — check claude.ai Settings →
     *   Connectors". A live watch also ends with this code when its tool
     *   drops out of the scope the viewer consented to mid-session: retract
     *   that section's data. For a `host:` server it also means this
     *   surface has no host bridge (not inside the Claude app) or the local
     *   server is not running — render the no-host fallback; the shell
     *   never prompts for these.
     * - `selection_required` — the viewer has more than one callable
     *   connector with this display name and has not yet chosen one. The
     *   shell prompts the viewer to choose at most once per loaded version
     *   of the artifact (a live version update can re-arm one prompt); if
     *   they dismiss the prompt the error can persist. Back off or fall
     *   back to a degraded view, as for `server_not_connected`.
     * - `server_not_found` — resolved server no longer exists upstream.
     * - `server_unavailable` — upstream MCP server unreachable/5xx/timeout;
     *   transient, stamped `retryable: true`.
     * - `not_in_manifest` — `(server, tool)` is outside the frame's
     *   published manifest (a page bug), or outside the scope the viewer
     *   consented to: they turned this connector off for the page, or
     *   declined it when the page's first call on it asked. Render that
     *   connector's section as not allowed for this view; do not re-ask
     *   in a loop.
     * - `blocked_by_policy` — tool is in the manifest but this call is
     *   refused for this viewer. Org policy is only one cause: they may
     *   have switched the tool off, their connector may not list it, or
     *   artifacts may not be offered it, which no setting changes. Say
     *   that it is unavailable, not that an admin blocked it.
     * - `self_only` — the artifacts connector and Claude Docs work from a
     *   page only on the page's own artifact: `get_artifact` and
     *   `publish_version` naming this artifact (a page that also reads
     *   other artifacts' data or project files cannot republish itself),
     *   and Claude Docs `export` when this artifact is a Doc. The
     *   exceptions, for any page: creating a Doc, and a Sheet's
     *   `read`, as at the top of this file. Anything else on these
     *   two connectors is refused for every viewer. Permanent for that
     *   call, a page bug: remove or correct it.
     *   Claude in a conversation can still use these connectors. The
     *   artifacts connector is the viewer's connector to artifacts on
     *   Claude, the one with `get_artifact` and `publish_version`; it is
     *   not one of Claude's own servers for this artifact, such as
     *   `artifacts_data`.
     * - `approval_required` — this call needs the viewer's approval and
     *   none was given. The shell asks only while a page's own
     *   `callTool` waits; on Allow that call resolves as usual. A watch
     *   never asks, however it is refreshed: its handler gets this
     *   code, as does a call whose ask the viewer declines, leaves
     *   unanswered or is not shown. Not retryable without viewer
     *   action: render a "needs approval" degraded state with a button
     *   that makes the same call once with `callTool`, and render that
     *   result. Keep the watch and the button: the watch's next refetch
     *   delivers if the Allow covers later calls, never if each call
     *   needs its own. (Older runtimes degrade this code to
     *   `upstream_error` per the unknown-code rule.)
     * - `tool_error` — the tool ran but reported failure. The call
     *   REJECTS with this code; the full envelope rides the rejection's
     *   `result`. (Tool failures no longer resolve with an `isError`
     *   flag.)
     * - `bad_request` — caller bug: `server`/`tool` not strings, `input`
     *   not JSON-serializable (or arguments not structured-cloneable),
     *   a duplicate watch registration, the per-view watch limit (64 —
     *   unsubscribe unused watches), or an unknown method on an older
     *   shell.
     * - `cancelled` — the call's `AbortSignal` fired (upstream outcome
     *   UNKNOWN: the tool may still have run), or, for a `host:` server
     *   only, the viewer declined the app's confirm for a call that is
     *   not annotated read-only (that call never ran). Without a signal
     *   it is only ever the latter.
     * - `response_too_large` — the connector's answer was larger than
     *   the platform passes on to a page, so none of it arrived; `message`
     *   gives the limit. The tool may have run, so a write may have taken
     *   effect. Repeating the same call will not help: change the input so
     *   the tool aggregates, filters or returns its result in smaller parts.
     * - `rate_limited` — RESERVED: never returned today, but handle it
     *   anyway. The shell refused the call locally (the page exceeded
     *   its connector budget). Wait `retryAfterMs` (else a few
     *   seconds), retry at most once, never tighten a polling loop.
     *   Upstream throttling stays `server_unavailable`.
     * - `upstream_error` — anything else. Also the unanswered-call
     *   shape when an established shell stops replying — after the
     *   shell-announced reply budget (~130 s by default). Also a first
     *   call on a connector whose consent the viewer could not give just
     *   then (another prompt was open, or the prompt closed before a
     *   decision): stamped `retryable: true` with `retryAfterMs`, and
     *   that call never reached the connector, so re-issuing it after the
     *   wait is safe even for a write — but it is not distinguishable by
     *   shape from other retryable `upstream_error`s, so a write that
     *   must not run twice still waits for a fresh user gesture. Top-level,
     *   a page served by the platform on the artifact's own host has
     *   `window.claude`, and `use("mcp")` resolves this same namespace
     *   there only when the platform lets the artifact act as the
     *   signed-in viewer (the platform answers its calls with these same
     *   codes plus the two top-level codes below; Claude's own artifact
     *   servers are not reachable there) and `null` otherwise; any other
     *   top-level copy has no `window.claude` at all; an
     *   embedded-but-unserved frame resolves `use("mcp")` `null` within
     *   about 10 s (it can take 60 s or more in a viewer that never
     *   answers). Gate on `use("mcp")`'s resolution, never by probing
     *   with a call. A real call can still reject with `held_export`,
     *   below, after it resolves.
     *
     * Lifecycle codes (from the runtime itself, not the connector path):
     * - `not_granted` — the viewer's session did not grant MCP to this
     *   frame; render the no-MCP experience.
     * - `capability_disabled` — MCP was granted but is not usable in this
     *   view (the serving runtime predates it, its module failed to
     *   load, or this boot carries no connector bridge); render the
     *   no-MCP experience.
     * - `capability_removed` — the called method is not part of the
     *   runtime serving this view; treat like `capability_disabled`.
     * - `transform_error` — the call's arguments could not be prepared;
     *   treat like `bad_request`.
     * - `held_export` — no connector or `host:` server can run on this
     *   artifact for this viewer. Inside a viewer only. `use("mcp")` still
     *   resolves on such a view, so a rejection with this code is how the
     *   page learns it. It takes the place of the codes a connector call
     *   would otherwise get, and `listTools()` with no server named
     *   rejects with it too; Claude's own servers keep answering when
     *   named (`listTools(name)`, {@link server}, {@link callTool},
     *   {@link describeTool}), though `invalidate` rejects with it even
     *   for those, and a `watchTool` on one ends with an error event that
     *   carries it. Repeating the call in this view will not help. The
     *   message, when it is not empty, is a sentence for the viewer: show it
     *   as it stands; when it is empty, render the no-MCP experience.
     *
     * Top-level codes (only on a page served top-level on the artifact's
     * own host; never inside a viewer):
     * - `consent_required` — the viewer has not allowed this connector for
     *   this artifact there: they declined when the call asked, or the
     *   call waited about ten minutes for an answer (its "Review in Claude"
     *   notice stays up). The call never reached the connector. Render
     *   that connector's section as not allowed with a way to try again,
     *   and call again only behind a fresh user gesture: that call asks
     *   again, except that right after a decline the runtime waits out a
     *   short quiet spell (seconds, longer after repeated declines) before
     *   its notice goes up, the call waiting meanwhile; in a
     *   {@link watchTool} handler treat it as a denial — the watch asks
     *   again by itself once the viewer allows the connector or returns to
     *   the tab.
     * - `user_changed` — the account signed in on this host is no longer
     *   the viewer the page was loaded for; the runtime replaces the page.
     *   Render nothing from the call and make no further calls.
     */
    type McpErrorCode =
      | "needs_reauth"
      | "server_not_connected"
      | "selection_required"
      | "server_not_found"
      | "server_unavailable"
      | "not_in_manifest"
      | "blocked_by_policy"
      | "self_only"
      | "approval_required"
      | "tool_error"
      | "bad_request"
      | "cancelled"
      | "response_too_large"
      | "rate_limited"
      | "upstream_error"
      | "not_granted"
      | "capability_disabled"
      | "capability_removed"
      | "transform_error"
      | "consent_required"
      | "user_changed"
      | "held_export";

    /** One content block in a {@link CallToolResult}. */
    type ContentBlock =
      | { type: "text"; text: string }
      | { type: "image"; data: string; mimeType: string }
      | { type: string; [k: string]: unknown };

    /** Resolution of {@link callTool} and the `data` payload of
     * {@link watchTool} events — the tool's result. */
    interface CallToolResult {
      content: ContentBlock[];
      /** Present when the connector emits structured output. */
      structuredContent?: unknown;
      /**
       * Convenience: the JSON payload most connectors return —
       * `structuredContent` when present, else the first text block's
       * text parsed as JSON when it parses, else that text verbatim.
       * Some tools answer in several text blocks, such as one per item.
       * With no `structuredContent`, `payload` then holds the first
       * alone: parse every text block of `content`. (Text blocks no
       * longer carry a parsed `json` sibling.)
       */
      payload?: unknown;
      /**
       * Present only when this resolution was served from the call
       * cache — shell-attested: the broker strips any inbound `cache`
       * field from upstream results before store and before delivery.
       * `storedAt` is when the served result was originally produced
       * (epoch ms) — drive "last updated" indicators for CACHED results
       * from it, never `Date.now()`; a result with no `cache` marker
       * executed fresh and may be stamped at receipt. `revalidating` is
       * `true` only on a
       * {@link watchTool} replay whose refresh is already in flight —
       * a newer delivery will follow. Absent = executed fresh (or an
       * older shell — treat as fresh). A result that is not a JSON
       * object (a bare string or array) cannot carry this marker and
       * always reads as fresh.
       */
      cache?: { storedAt: number; revalidating: boolean };
    }

    /** Advisory tool annotations — UNVERIFIED connector
     * self-description. Use to shape UX (labels, refresh affordances,
     * an in-page confirm before a destructive action), never as a
     * safety proof. A hint is present only when the connector
     * explicitly declared it; absent means the server did not say —
     * treat as unknown. */
    interface ToolAnnotations {
      /** The tool declares it does not modify state. Informs the
       * shell's caching policy for reads — see {@link CallToolOptions}. */
      readOnlyHint?: boolean;
      /** The tool may perform destructive (non-additive) updates. */
      destructiveHint?: boolean;
    }

    /** One tool exposed by a server. */
    interface ToolInfo {
      name: string;
      description: string;
      /** Absent as a whole on older shells, and for tools whose
       * server declared nothing. */
      annotations?: ToolAnnotations;
    }

    /** {@link describeTool}'s answer: one tool with its JSON Schemas. */
    interface ToolDescription extends ToolInfo {
      /** JSON Schema of the tool's `input` argument. */
      inputSchema: unknown;
      /** JSON Schema of the call's `payload`, when the server declares one. */
      outputSchema?: unknown;
    }

    /**
     * A per-server handle from {@link server}: one own method per listed
     * tool (any valid tool name — letters, digits, `_`, `.`, `-` — except
     * `then`, `toJSON` and `Object.prototype` members; reach a hyphenated
     * one as `handle["get-doc"](input)`). Each method takes the tool's `input` (and
     * {@link CallToolOptions}), resolves to the call's `payload` (see
     * {@link CallToolResult}; the whole result when no payload is
     * derivable), and rejects with the same {@link McpError}
     * {@link callTool} would. For a tool that answers in several text
     * blocks, use {@link callTool}. The object is frozen; any other tool stays
     * reachable through {@link callTool}.
     */
    type ServerHandle = Readonly<
      Record<
        string,
        (input?: unknown, options?: CallToolOptions) => Promise<unknown>
      >
    >;

    /**
     * Connector auth posture — a CLOSED set, normalized by the runtime.
     * Treat any unrecognized value as `"unknown"` (an older shell can
     * forward a raw upstream string). A manifest server absent from
     * `servers` has no connector for this viewer — same fix copy as
     * `server_not_connected`.
     * - `"connected"` — no auth action needed (authenticated or
     *   no-auth); individual calls can still reject (e.g.
     *   `selection_required`, `blocked_by_policy`).
     * - `"needs_reauth"` — credentials lapsed; same fix copy as the
     *   `needs_reauth` error branch.
     * - `"unknown"` — status check degraded or newer state; do NOT
     *   render reconnect UI — branch on call-time codes.
     */
    type ServerAuthStatus = "connected" | "needs_reauth" | "unknown";

    /** One connector the viewer has connected, intersected with the
     * manifest — or, before the viewer has been asked about it, one the
     * page declares (`authStatus: "unknown"`).
     *
     * ADDRESSING (settled): `server` is the connector DISPLAY NAME and
     * will remain so — it will never accept a connector id (ids are
     * per-viewer-account facts; a published page runs for many
     * viewers). If machine-assisted disambiguation is ever added it
     * arrives additively as an options hint that narrows the single
     * per-view name binding (conflicting hints reject `bad_request`) —
     * never per-call resolution, never the `server` positional.
     * ServerInfo carries no viewer-account identifiers, no icon URLs,
     * and no provenance fields. Deliberate and stable. */
    interface ServerInfo {
      /** Connector display name — the `server` argument to {@link callTool}. */
      server: string;
      /** What kind of server this is: absent or `"connector"` — one of the
       * viewer's claude.ai connectors; `"artifact"` — one of Claude's own
       * servers for this artifact (no manifest entry, no viewer consent,
       * never bars public sharing; its tools act on this artifact only;
       * {@link watchTool}, {@link invalidate} and {@link CallToolOptions}
       * caching do not apply to it — keep live data on `use("db")`).
       * Older shells never list artifact servers. */
      kind?: "connector" | "artifact";
      authStatus: ServerAuthStatus;
      tools: ToolInfo[];
    }

    /** Resolution of {@link listTools}. */
    interface ListToolsResult {
      servers: ServerInfo[];
      /**
       * Present and `true` when a {@link callTool} input may carry a
       * {@link FileArgument} in this view (a full `listTools()` call only,
       * never the one-server form). Absent: an older viewer, or no file
       * route for this viewer and artifact — send the bytes inline
       * (base64 under the 1 MiB input limit) or hide the action.
       */
      fileArgs?: boolean;
    }

    /**
     * A file inside a tool's `input`: exactly one leaf whose object has
     * this single member, placed where the tool wants the file's base64
     * (for example `{title, base64Content: {$file: {...}}, contentMimeType}`).
     * The viewer stages the bytes on the platform and the tool receives
     * the base64 string in the leaf's place, so the call's 1 MiB input
     * limit does not count the file. Limits: `data` at most 16 MiB, a
     * media type the platform accepts for staging, and `name` a bare
     * file name with an extension (the platform refuses one that does not
     * match the type). Over the
     * limit, malformed, or two leaves: `bad_request`. No file route for
     * this view ({@link ListToolsResult.fileArgs} absent):
     * `capability_disabled`. Check `fileArgs` first: a viewer that
     * predates file arguments sends the leaf without its bytes (or
     * refuses a large one as too big) and the tool fails. A call carrying
     * a file is a write: never cached, never a {@link watchTool} input.
     */
    interface FileArgument {
      $file: {
        data: Blob | ArrayBuffer | ArrayBufferView;
        name: string;
        type: string;
      };
    }

    /** Options for {@link callTool}. */
    interface CallToolOptions {
      /**
       * `false` — never cache this call, including where the read-only
       * default would apply.
       * Omitted — tools with a wire-explicit `readOnlyHint: true`
       * annotation default to `{staleTime: 0, gcTime: 5 min}`: the
       * result is stored (feeding {@link watchTool} replays and
       * coalescing with concurrent identical calls), and a repeat call
       * past `staleTime` executes fresh. Unannotated tools and
       * declared writes are never cached by default.
       * Object — opt in / tune. On tools with a wire-explicit
       * `readOnlyHint: false` annotation the object is ignored and the
       * call runs uncached (policy floor: a declared write can never
       * be cached or re-executed by cache machinery). Tools that do
       * not declare `readOnlyHint` behave as before: uncached unless
       * you opt in. Need confirmed-fresh data after an action?
       * `{cache: {refresh: true}}`.
       *
       * Freshness (fetchQuery semantics): a cached entry is served
       * only when younger than `staleTime` (your declared freshness);
       * older entries EXECUTE and resolve fresh. `callTool` never
       * serves anything past its declared freshness and never
       * revalidates in the background — a promise resolves once, so a
       * background result would have no delivery path. Keep data
       * current instead with {@link watchTool}, whose handler can hear
       * every refresh.
       *
       * Call identity is order-insensitive: `input` objects differing
       * only in property order are the same call, sharing one entry
       * and any in-flight execution. Cached per viewer + artifact;
       * successful results only; best-effort, size-bounded, cleared on
       * logout/account change/denial. Older shells ignore this option
       * (same call, uncached) — no feature detection needed.
       */
      cache?:
        | false
        | {
            /** Serve-without-execution window. Default 0; capped at
             * 604800000 ms (7 days; 5 min on an older shell, and for a
             * connector the viewer chose among several with the same
             * name) — the cap bounds how long revoked access keeps
             * answering. Needs a `gcTime` at least as long. */
            staleTime?: number;
            /** Entry lifetime. Default 300000 ms (5 min); capped at
             * 604800000 (7 days; 24 h on an older shell, and for a
             * connector the viewer chose among several with the same
             * name); zero/negative disables caching. */
            gcTime?: number;
            /** Skip the cache read: execute upstream, overwrite the
             * entry ("invalidate then call" in one flag). Failed
             * results still aren't stored — the previous entry remains
             * unless the failure was a denial. Ignored when not
             * caching. */
            refresh?: boolean;
          };
      /**
       * Abort this call. Held by the runtime — never crosses to the
       * shell; abort rejects promptly with `{code: "cancelled"}` and
       * best-effort-cancels the upstream execution. Best-effort: the
       * tool MAY still have run — treat an aborted call as outcome-unknown
       * and never pass a signal on a one-shot action you cannot
       * double-fire. (A `host:` call can also reject `cancelled` with no
       * signal — the viewer declined the app's confirm; that one never
       * ran.) An AbortSignal such as `AbortSignal.timeout(ms)`,
       * where available, is the per-call deadline mechanism — there is
       * deliberately no `timeoutMs` option. Older shells ignore the
       * cancel: the promise still rejects promptly.
       */
      signal?: AbortSignal;
    }

    /**
     * Do it once, now — the arm for ACTIONS. Call a tool on one of the
     * viewer's connectors. Serves a cached result only when younger
     * than `staleTime` (your declared freshness); otherwise executes
     * and resolves fresh. Never serves stale and revalidates behind
     * your back — a promise cannot hear the refresh. Rendering data
     * that should stay current? That is {@link watchTool}.
     *
     * `server` is the connector's display name (e.g. `"Google
     * Calendar"`), not a UUID — or `host:NAME` for a local server on
     * the viewer's device (see the namespace doc). `(server, tool)`
     * must be inside the scope the viewer consented to or the call
     * rejects with `not_in_manifest`.
     *
     * `input` must be plain JSON: objects, arrays, strings, numbers,
     * booleans, `null`. `Map`/`Set`/`Date`/typed arrays/`BigInt` reject
     * with `bad_request`. Omit for tools that take no arguments. The one
     * non-JSON value allowed is a single {@link FileArgument} leaf, when
     * {@link ListToolsResult.fileArgs} is `true`.
     *
     * Resolves with {@link CallToolResult} — read `result.payload` for
     * the JSON answer, or every text block of `result.content` when the
     * tool answers in several. A tool-level failure REJECTS with
     * `{code: "tool_error"}`. Rejects with {@link McpError}; never
     * throws synchronously.
     *
     * @param server  Connector display name.
     * @param tool    Tool name as listed by {@link listTools}.
     * @param input   JSON-serializable arguments object.
     * @param options Caching + cancellation — {@link CallToolOptions}.
     */
    function callTool(
      server: string,
      tool: string,
      input?: unknown,
      options?: CallToolOptions,
    ): Promise<CallToolResult>;

    /** One event delivered to a {@link watchTool} handler. */
    type WatchEvent =
      | { type: "data"; result: CallToolResult }
      | { type: "error"; error: McpError };

    /** Returned by {@link watchTool}. Synchronous and idempotent: after
     * it returns, the handler never fires. */
    type Unsubscribe = () => void;

    /**
     * Keep this data current — the arm for DISPLAY. Replays the cached
     * entry immediately (marked via `result.cache`; `revalidating:
     * true` when its refresh is already in flight — the one place a
     * past-freshness value is served, because this handler hears the
     * correction), executes when the entry is missing or stale, and
     * delivers every newer result for the identity — from its own
     * executions, from `refetchInterval` polls (clamped to a ~30 s
     * floor, paused while the page is hidden with a catch-up refetch
     * on return, coalesced per identity so N sections cost one
     * flight), from other cached callers of the same identity (calls
     * that opt OUT of caching do not feed watchers), and from
     * {@link invalidate}.
     *
     * Watch reads only — never one-shot actions; tools with a
     * wire-explicit `readOnlyHint: false` annotation reject.
     *
     * Returns a SYNCHRONOUS {@link Unsubscribe}. The first delivery
     * (replay included) arrives no earlier than a microtask after
     * registration — store the unsubscribe before anything can fire.
     * The one synchronous throw on this surface: a non-function
     * `handler` is a `TypeError` (with no handler there is no event
     * channel to route the failure to).
     *
     * ALL failures arrive on the handler as `{type: "error"}` events —
     * registration failures included (an older shell's `bad_request`
     * for the unknown method, `not_granted`, the 64-watch per-view
     * limit): no live updates will arrive, and the page simply keeps
     * the static experience it already renders. Transient errors keep
     * last-good data visible; authz denials retract it (see the
     * failure-design notes above).
     *
     * @param server  Connector display name.
     * @param tool    Tool name as listed by {@link listTools}.
     * @param input   JSON-serializable arguments (use `null` for
     *                input-less tools).
     * @param handler Receives {@link WatchEvent}s until unsubscribed.
     * @param options `cache` as on {@link callTool} (no `refresh`);
     *                `refetchInterval` declares polling, in ms.
     */
    function watchTool(
      server: string,
      tool: string,
      input: unknown,
      handler: (ev: WatchEvent) => void,
      options?: {
        cache?: { staleTime?: number; gcTime?: number };
        refetchInterval?: number;
      },
    ): Unsubscribe;

    /**
     * Drop cached {@link callTool} results (this artifact + viewer only).
     * Each argument narrows the scope, and `undefined` is the same as
     * omitting it: `invalidate()` = all; `(server)` = one connector;
     * `(server, tool)` = one tool, any input; a non-`undefined` `input` =
     * one exact argument set, matched by the cache's order-insensitive
     * call identity (`null` and `{}` both mean the input-less call —
     * unlike callTool, where an `undefined` input is also that same
     * call). `input` requires `server` and `tool` (else `bad_request`).
     * Once resolved, a matching callTool re-executes, and matching
     * WATCHED identities re-execute and deliver — call after a write so
     * cached reads refetch.
     *
     * Old shells reject `bad_request` ("unknown method"); old runtimes
     * `capability_removed`. Treat any rejection as nothing-cached and
     * continue.
     */
    function invalidate(
      server?: string,
      tool?: string,
      input?: unknown,
    ): Promise<void>;

    /**
     * List the connectors callable from this frame: the frame's published
     * manifest intersected with the connectors the current viewer has
     * actually connected. Call at load to adapt the UI to what's available
     * before calling {@link callTool}. A connector the viewer has not yet
     * been asked about lists from the manifest alone — `authStatus:
     * "unknown"`, its declared tool names, empty descriptions, no
     * annotations — and the first {@link callTool} or {@link watchTool}
     * on it asks the viewer (the call waits for the answer); listing
     * never asks.
     *
     * Duplicate-connector selection FIELDS never reach pages, but the
     * pending state is observable: a duplicated, not-yet-chosen connector
     * lists here with an empty tool set (as a not-connected connector
     * does) until the viewer chooses, and {@link callTool} rejects with
     * `selection_required`. Render the same degraded view you use for
     * `server_not_connected`.
     *
     * With `server`, lists that one server or none. Claude's own servers
     * for this artifact (`kind: "artifact"`) list first when present; one
     * the shell cannot read right now is omitted from the list (ask
     * {@link server} for it to see why).
     *
     * Rejects with {@link McpError}; never throws synchronously.
     */
    function listTools(server?: string): Promise<ListToolsResult>;

    /**
     * A handle for one server — a connector from the manifest, or one of
     * Claude's own servers for this artifact — whose methods are its
     * listed tools ({@link ServerHandle}):
     *
     *     const data = await mcp.server("artifacts_data");
     *     await data.set({ path: "tasks/t1", data: { title: "Ship it" } });
     *     const { docs } = await data.query({ collection: "tasks" });
     *
     * Rejects `server_not_connected` when no server by that name is
     * reachable from this view or it lists with no callable tools (on an
     * older shell that is every artifact server), `needs_reauth` for a
     * connector that lists in that state, and otherwise with
     * {@link McpError} as {@link listTools} does.
     */
    function server(name: string): Promise<ServerHandle>;

    /**
     * One tool's description and JSON Schemas: `inputSchema` names the
     * members of the tool's `input`; `outputSchema`, when the server
     * declares one, the shape of the call's `payload` (many connectors
     * declare none). Answered for Claude's own artifact servers, and for
     * a connector tool in the manifest once the viewer has allowed that
     * connector for this page — the first {@link callTool} asks, or the
     * page asks with `permissions.request(["mcp:<server>"])`; describing
     * never asks. Rejects `not_in_manifest` for a connector tool outside
     * the manifest or not yet allowed, `server_not_connected` when no
     * server by that name is reachable from this view (`needs_reauth`
     * when the viewer must reconnect it), and `bad_request` when no
     * schema is available (an older shell or platform, a `host:` server,
     * a tool the connector no longer lists) — treat any rejection as "no
     * schema available".
     */
    function describeTool(
      server: string,
      tool: string,
    ): Promise<ToolDescription>;
  }
}

interface ClaudeCapabilityMap {
  mcp: typeof Claude.mcp;
}
```
