Runtime contract 0.2.110


Capability namespaces live behind `claude.use(name)`: `const db = await claude.use("db")` resolves the capability's namespace, or `null` when this view cannot run it (not served, not granted, or failed to load — indistinguishable by design). Branch on `null` and design for absence. `window.claude` carries only `use`: no `window.claude.db`, `.room`, or `.artifact` member is ever promised, so never read one — render the page without them and light features up when the promise resolves (later, never within your script's first run, and unordered with DOMContentLoaded; `null` can take 60+ s if no viewer answers). The resolved namespace is frozen and platform-owned: call its functions and keep the reference; never assign to it, `defineProperty` on it, or replace a member (wrap it for your own helpers). Permission stays on the calls: a consent prompt, rate limit, or policy refusal arrives on the first call, never from `use()`. Awaiting `use("db")` again is free (memoized); an unknown name resolves `null`.

Values from connectors, shared data, files, Claude's answers or other viewers are never markup, even a number or a currency code: set them with textContent, or escape & < > " ' before they join an HTML or SVG string, chart labels and attributes included. Link to a URL found in them only if it starts with `https://`; an asset's `/_blob/` url is fine. JSON saved inside a `<script>` is the exception: leave it as JSON and write each < as \u003c. To keep such a value's own formatting, as of an HTML mail or rendered Markdown, pass the HTML through DOMPurify (npm/dompurify@3.5.0/dist/purify.min.js; older versions have known holes), never a filter of your own; forbid form controls but keep task-list ticks, show it in a shadow root, and set contain:paint and overflow:auto on a separate wrapper around the shadow host (the HTML can restyle the host itself). If DOMPurify is missing, show plain text taken with DOMParser; innerHTML runs handlers even on a detached element. A mail needs its own styles and body: sanitize it with WHOLE_DOCUMENT and RETURN_DOM and append the result itself (the `<html>` element, not a Document), in a host that is black on white in both themes. Anything but a mail takes the page's colors: forbid its style tags and its style, color and bgcolor attributes.  
In a Team or Enterprise organization, an artifact's owner and the editors in that organization can usually see which colleagues opened it and when each last did, and anyone who can read a db document can see when it was last written, so on a page with few visitors an answer saved without a name can be matched to a person by timing, and nothing tells visitors this unless the page does.

--- capability: downloads ---

The `downloads` capability lets a published page offer a generated file to the viewer: declare `capabilities: {downloads: true}`, then `const downloads = await claude.use("downloads")` (`null`: unavailable — hide the affordance) and `await downloads.save({filename, data})`. Outsiders with the link always get `null`. The viewer usually sees a confirmation and may decline (in some browsers, a small file of a common type saved during the viewer's click or key in the page may skip it, one per press) — a save is never guaranteed, so offer it on explicit viewer intent and handle rejection. The type definitions are authoritative for the call contract and error codes.

A page is given a capability with declare_capabilities, whose capabilities argument is the page's whole declaration; read_declaration shows what is stored. New page: publish it, then declare. Existing page gaining a capability: declare first, then publish the code that uses it. Page losing one: publish first, then declare.

```ts
/**
 * The `downloads` capability — offer a file your frame generated to the
 * viewer. `save({filename, data})` shows the viewer a confirmation
 * (final filename + size); the file is saved only if they accept. Where
 * the platform allows it, one small file of a common type saved during the
 * viewer's click or key in the page may skip the confirmation; call `save`
 * from that handler. Frame code never downloads directly. Obtain the namespace with
 * `await claude.use("downloads")` — `null` means this view cannot run
 * the capability; design for absence.
 */

declare namespace Claude {
  namespace downloads {
    /** Rejection shape for {@link save}. Branch on `.code`. */
    interface DownloadsError {
      code: DownloadsErrorCode;
      message: string;
    }

    /**
     * Stable error codes; treat unknown codes as `"unavailable"`.
     * - `rejected_extension` — extension missing or outside the allowlist
     *   (`gif png jpg jpeg webp mp4 webm mov txt json md` and
     *   `docx pptx epub csv ttf html svg pdf xlsx zip fig ics mp3 m4a tif tiff otf woff2 psd ai sketch step stp stl`). Offer the format the
     *   content wants (a plain table is a `csv`, a workbook an `xlsx`);
     *   do not pre-build fallbacks to other formats. For a `mov`: the app
     *   around the artifact is out of date; the viewer needs to reload or
     *   update it.
     * - `extension_not_enabled` — the platform has switched the second
     *   list off for this view. Not the normal state: if it arrives, tell
     *   the viewer that format is unavailable here and stop — no retry,
     *   no pre-built fallback chain.
     * - `too_large` — this file is over a ceiling: an export answer
     *   (`request` set) larger than the destination the viewer chose
     *   accepts (32 MiB today), or an ordinary save over 200 MiB in a
     *   host that writes files itself (the Claude Android app). Other
     *   ordinary saves have no size limit: never cap, trim, or re-encode
     *   a download up front; on `too_large`, offer a smaller rendition.
     * - `declined` — the viewer said no (or let the prompt expire);
     *   never auto-retry.
     * - `rate_limited` — a prompt is already open, too many recent prompts
     *   (each `mov` save that is checked counts as one, shown or not, and so
     *   does each save that a click or key let skip the confirmation), or an
     *   earlier `mov` save still being checked; wait, then retry.
     * - `bad_request` — caller bug: bad filename (non-string or >512
     *   chars), bad/empty/detached data, a malformed `request`, or an
     *   answered export whose extension is not the requested format.
     * - `request_unknown` — `request` named no open export request
     *   (expired, already answered, or never issued to this page);
     *   nothing was saved. Drop the work; never retry with that token.
     * - `not_signed` — a `mov` is saved only with content credentials, and
     *   none were added; nothing was saved. A `mov` that your own code encodes
     *   is refused in claude.ai every time (it signs only the platform's
     *   built-in film export): do not retry it; offer `mp4` or `webm`. For that
     *   export, keep the file: the viewer can try again, or open the artifact in
     *   claude.ai if this view is outside it; reloading Claude may help.
     * - `host_unavailable` — the app around the artifact cannot save files
     *   (today, some Claude Android apps); nothing was saved, and a retry ends
     *   the same. Stop offering the file and tell the viewer to open the
     *   artifact in a browser or on a computer to save it.
     * - `unavailable` — saves unusable in this view; hide your save UI. For a
     *   `mov` it can also be a busy moment, and the code does not say which:
     *   keep the file and leave the viewer a way to retry.
     * - `not_granted`, `capability_disabled`, `capability_removed`,
     *   `transform_error` — runtime lifecycle; treat like `unavailable`
     *   (`transform_error` like `bad_request`).
     */
    type DownloadsErrorCode =
      | "rejected_extension"
      | "extension_not_enabled"
      | "too_large"
      | "declined"
      | "rate_limited"
      | "bad_request"
      | "request_unknown"
      | "not_signed"
      | "host_unavailable"
      | "unavailable"
      | "not_granted"
      | "capability_disabled"
      | "capability_removed"
      | "transform_error";

    interface SaveRequest {
      /**
       * Suggested filename with extension. It is sanitized (invisible
       * characters dropped, repeated whitespace made one space, at most 240
       * bytes of UTF-8) and allowlist-checked; the viewer confirms the
       * FINAL name, which may differ.
       */
      filename: string;
      /**
       * Non-empty contents; no size limit short of `too_large` above.
       * Strings encode UTF-8. An
       * ArrayBuffer is TRANSFERRED (detached after the call) — pass
       * `buf.slice(0)` if you still need it; views are copied; a Blob is
       * handed over as-is, neither read nor transferred (except when
       * `request` is set: then it is read into one buffer), so prefer
       * a Blob for large files. MIME comes from the extension; a Blob's
       * own type (and a File's name) is ignored.
       */
      data: string | Blob | ArrayBuffer | ArrayBufferView;
      /**
       * Only when answering an export the platform asked this page for:
       * the opaque token that arrived with the request, verbatim. The
       * viewer is then asked to let the file go where they chose instead
       * of saving it, and the call resolves `"delivered"`. Omit for an
       * ordinary save.
       */
      request?: string;
    }

    interface SaveResult {
      /**
       * `"saved"` = viewer accepted and the file was handed to the host's
       * save surface — the browser download, the native share sheet in
       * the Claude iOS app, or the Claude Android app's own file write,
       * which it confirmed (a browser host may still drop a download
       * downstream, unobservably). `"delivered"` = the save carried `request` and the
       * viewer accepted: the file was handed to the platform for the
       * destination they chose, not saved; show no "saved" notice.
       */
      status: "saved" | "delivered";
    }

    /**
     * Offer the file. Resolves when the viewer accepts; rejects with
     * {@link DownloadsError} for every other outcome. One undecided
     * prompt at a time (first-wins).
     */
    function save(request: SaveRequest): Promise<SaveResult>;
  }
}

interface ClaudeCapabilityMap {
  downloads: typeof Claude.downloads;
}
```
