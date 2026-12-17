Runtime contract 0.2.110


Capability namespaces live behind `claude.use(name)`: `const db = await claude.use("db")` resolves the capability's namespace, or `null` when this view cannot run it (not served, not granted, or failed to load — indistinguishable by design). Branch on `null` and design for absence. `window.claude` carries only `use`: no `window.claude.db`, `.room`, or `.artifact` member is ever promised, so never read one — render the page without them and light features up when the promise resolves (later, never within your script's first run, and unordered with DOMContentLoaded; `null` can take 60+ s if no viewer answers). The resolved namespace is frozen and platform-owned: call its functions and keep the reference; never assign to it, `defineProperty` on it, or replace a member (wrap it for your own helpers). Permission stays on the calls: a consent prompt, rate limit, or policy refusal arrives on the first call, never from `use()`. Awaiting `use("db")` again is free (memoized); an unknown name resolves `null`.

Values from connectors, shared data, files, Claude's answers or other viewers are never markup, even a number or a currency code: set them with textContent, or escape & < > " ' before they join an HTML or SVG string, chart labels and attributes included. Link to a URL found in them only if it starts with `https://`; an asset's `/_blob/` url is fine. JSON saved inside a `<script>` is the exception: leave it as JSON and write each < as \u003c. To keep such a value's own formatting, as of an HTML mail or rendered Markdown, pass the HTML through DOMPurify (npm/dompurify@3.5.0/dist/purify.min.js; older versions have known holes), never a filter of your own; forbid form controls but keep task-list ticks, show it in a shadow root, and set contain:paint and overflow:auto on a separate wrapper around the shadow host (the HTML can restyle the host itself). If DOMPurify is missing, show plain text taken with DOMParser; innerHTML runs handlers even on a detached element. A mail needs its own styles and body: sanitize it with WHOLE_DOCUMENT and RETURN_DOM and append the result itself (the `<html>` element, not a Document), in a host that is black on white in both themes. Anything but a mail takes the page's colors: forbid its style tags and its style, color and bgcolor attributes.  
In a Team or Enterprise organization, an artifact's owner and the editors in that organization can usually see which colleagues opened it and when each last did, and anyone who can read a db document can see when it was last written, so on a page with few visitors an answer saved without a name can be matched to a person by timing, and nothing tells visitors this unless the page does.

--- capability: assets ---

`assets` stores uploaded assets: `const assets = await claude.use("assets")`; `assets.upload(blob)` (image, SVG, video, PDF, font, CSS/JS, or CSV/Markdown/JSON/text; 32 MiB cap, SVG 2 MiB and sanitized) resolves `{id, url, sizeBytes, contentType}`; `assets.list()` resolves `{assets, usage}`; `assets.delete(id)` removes one for good: only on a deliberate user action, updating rows that held it. Declare `capabilities: {assets: {}}`: only Editors and up get it, others get `null` from `use("assets")` (hide asset UI; handle errors). Only if the user wants uploads from non-editors, declare `{assets: {upload: "interact"}}`: where enabled, Contributors can upload but list and delete only their own, and their files show only in the organization; never run any asset as code, CSS or HTML. Store the `id` in `db` rows as the durable pointer; use the returned `url` as an `<img>`/`<video>`/`<a>` source (SVG: `<img>` or CSS only); a stored id serves at `"/_blob/" + id`. The type definitions are authoritative.

An Editor invited from outside the owner's organization can upload only these kinds of file: font, image, css, js, video. The same limit applies to Contributors once the artifact has been edited or copied from outside the organization. `upload` rejects any other file from them with `unsupported_type`, so when a request has such people uploading other files, tell the user that they can't. Pass a file's true type on the first call. On `unsupported_type`, show `error.message` as it is, and never retry the file, repackage it or send it another way.

A page is given a capability with declare_capabilities, whose capabilities argument is the page's whole declaration; read_declaration shows what is stored. New page: publish it, then declare. Existing page gaining a capability: declare first, then publish the code that uses it. Page losing one: publish first, then declare.

```ts
/**
 * The `assets` capability — store binary assets (image, SVG, video, PDF,
 * or web font) and text files (CSV, Markdown, JSON, plain text, CSS,
 * JavaScript) for this artifact and get back durable asset ids.
 *
 * Methods: `upload(blob, options?)` resolves `{id, url, sizeBytes,
 * contentType}`; `list()` resolves the stored assets this viewer may
 * list plus the artifact's storage usage; `delete(ref)` removes one
 * asset. Assets live with the artifact: they survive reloads and
 * republishes, are shared by the artifact's viewers (one outside the
 * owner's organization may be refused an asset), and are deleted with
 * the artifact. The
 * `db` document an id is stored in remains the asset's index — a listing
 * carries no names or meaning of its own, so `list()` is for
 * housekeeping (a storage meter, removing assets no row points at), not
 * a gallery source. On a runtime predating a method, calling it rejects
 * `capability_removed`, so handle rejection codes rather than probing
 * for members.
 *
 * The capability is a NAMESPACE of methods: obtain it with
 * `const assets = await claude.use("assets")`, then call
 * `assets.upload(...)`. Declare `capabilities: {assets: {}}` (declare
 * `db` too — an asset id without a document to live in is lost when the
 * page reloads). Declared that way every method is for people who can
 * EDIT the artifact (the share menu's Editor and Owner, the `db` levels
 * `admin` and `owner`): the platform grants the capability only to
 * them, so on any other view `use("assets")` resolves `null` — hide
 * upload and delete affordances on `null`, and still handle the
 * rejection codes on every call (`not_granted` remains the per-call
 * backstop).
 *
 * UPLOADS FROM PEOPLE WHO CANNOT EDIT. Declare
 * `capabilities: {assets: {upload: "interact"}}` and the platform can
 * also grant the capability to signed-in members of the owner's
 * organization who hold the `interact` level (the share menu's
 * Contributor, the level that writes shared `db` documents by default),
 * for a page where people who only use the artifact add files: demo
 * videos on a submission form, photos on a team wall, a profile
 * picture. It is not switched on everywhere yet. Where it is not, and
 * on an artifact that no person owns (such as one Claude made in a
 * channel or project that nobody has claimed), the page still publishes
 * and only people who can edit get the capability. Admission follows
 * the version people are served (the Shared version, if one is pinned),
 * so declare the key there. `upload: "admin"`, like leaving `upload`
 * out, keeps the default above; any other value is refused at publish.
 * Declare `"interact"` only when the user asks for, or clearly
 * describes, a page where people who cannot edit add files, not because
 * the page might have other users; when the request does not say, leave
 * it out. Once it is declared, every such member can fill the
 * artifact's shared storage quota, and only people who can edit can
 * remove someone else's files. On an artifact shared publicly, or with
 * the whole organization at Contributor, that is nearly every member: a
 * person's own Viewer or Commenter row does not hold them below
 * Contributor there. Pages then load no asset as script or stylesheet
 * (below), so keep the page's own code and styles in its files.
 *
 * A viewer admitted this way uploads the same types within the same
 * limits as an editor (on some artifacts the platform refuses more
 * types: handle `unsupported_type`). A stored id does not say who
 * uploaded it, so on an artifact that declares, or has ever declared,
 * `"interact"`, pages use every asset only as an image, video, font,
 * download link or data they parse: they never run one as code
 * (`<script>`, `import()`, a Worker), load one as a stylesheet
 * (`<link>`, `@import`) or insert its text as HTML (Markdown rendered
 * to HTML included). Otherwise someone who cannot edit the page could
 * write the id of their own upload into a `db` row the page reads and
 * change what it does for everyone who opens it, editors included.
 * Filtering or sanitizing the file first does not make loading it safe:
 * not even a filtered copy goes into a `<style>`. `delete` removes only
 * an asset that same person uploaded (anyone else's rejects
 * `not_uploader`, as for an editor invited from outside the
 * organization), and `list()` resolves only the assets that person
 * uploaded, while its `usage` still counts the whole artifact. People
 * whose level is Viewer or Commenter, people from outside the
 * organization who cannot edit and signed-out visitors get `null`.
 * `use("assets")` resolving non-null means this viewer may upload, and
 * delete what they uploaded: gate those controls on that. Gate controls
 * that delete someone else's asset or do housekeeping on the `user`
 * capability's `can("assets.write")`, which is false for a viewer
 * admitted this way.
 *
 * A file uploaded by a viewer admitted by `upload: "interact"` is
 * served only to members of the owner's organization who open the
 * artifact signed in to that organization. On a public artifact,
 * visitors from outside the organization, signed in or not, are not
 * served it, nor is a member whose browser sends the artifact no
 * cookies; nor are people invited from outside the organization. Its
 * URL fails to load for them, which does not mean the file is gone.
 * Show a placeholder, and do not rely on such files being visible
 * outside the organization.
 *
 * What to store where, the one invariant worth designing around: store
 * the returned `id` (an opaque 32-char string) in `db` documents as the
 * durable pointer — e.g. `{"ticket_id": 7, "screenshot": id}` — and
 * build the display URL per view from it. The returned `url` is that
 * display URL, already correct for the current view — use it verbatim
 * as an `<img>`/`<video>` `src`, a `<script>` `src` or stylesheet
 * `<link>` `href` (never either of those two on an artifact that has
 * declared `upload: "interact"`), an `@font-face` `src: url()`, or a
 * download link's `href`.
 * To display an asset whose id you read back
 * from `db`, build `"/_blob/" + id`: that root-relative path resolves
 * from every page and version of the artifact (the one root-relative
 * path the platform serves).
 * An SVG asset displays through `<img>` or CSS `url()` only — it is
 * served as an image, never as a document to inline or navigate to.
 * SVG is sanitized on upload: scripts, event handlers, `<foreignObject>`,
 * `<style>`/`<link>`, animation elements, external `<use>` references
 * and `javascript:`/`data:` URLs are removed and the file is re-encoded
 * (`sizeBytes` is the stored size), so style SVG with attributes, not
 * `<style>` blocks, and upload rasters separately rather than inlining
 * them as `data:` (a design-tool export with embedded images uploads
 * fine, but those images render blank). SVG files are capped at 2 MiB,
 * other types at 32 MiB.
 *
 * Text files (`text/csv`, `text/markdown`, `application/json`,
 * `text/plain`, `text/css`, `text/javascript`) are stored and served
 * byte-for-byte under their declared type, never rendered as a page: a
 * page that ingests a data file reads it back from its `url` and parses
 * the text itself; a stylesheet or script asset takes effect where one
 * of the artifact's own pages references it, same-origin, e.g.
 * `<link rel="stylesheet" href={url}>` or `<script src={url}>`, except
 * on an artifact that has declared `upload: "interact"` (see above). The
 * type must be the exact spelling — a `;charset=` parameter or a
 * platform alias (a `.csv` picked on Windows can report
 * `application/vnd.ms-excel`; `.js` often reports
 * `application/javascript`) rejects — so pass `options.type` chosen
 * from the file's extension whenever `blob.type` is not already one of
 * the six. The text must be valid UTF-8 (a byte-order mark is fine);
 * UTF-16, UTF-32 or a legacy single-byte encoding rejects
 * `invalid_request`, so re-encode such a file before uploading. The
 * four data types are otherwise never inspected: a Markdown or
 * plain-text file that opens with an HTML tag or comment is stored as
 * given. A stylesheet or script must also read as text: one that opens
 * with markup or carries binary content rejects `unsupported_type`.
 * Markup under any other type uploads only as `image/svg+xml`.
 */

declare namespace Claude {
  /**
   * Failure design: branch the UX on the error `code`, never on message
   * text. `store_unavailable` is the only retry-once code; everything
   * else is either a page bug, a per-view permanent condition, or needs
   * the viewer to change what they are uploading or deleting.
   */
  namespace assets {
    /** Options for {@link Claude.Assets.upload}. */
    interface UploadOptions {
      /** Content type to record and serve, overriding `blob.type`.
       * Required when `blob.type` is empty; must be in the accepted
       * set. Exact media types only — no parameters. Font files picked
       * from disk often carry an empty or legacy `blob.type`; pass the
       * `font/` form (`font/woff2`, `font/woff`, `font/ttf`,
       * `font/otf`) here. Text files often carry a charset
       * parameter, an empty type, or a platform alias such as
       * `application/vnd.ms-excel` for `.csv` or `application/javascript`
       * for `.js`; pass the bare `text/csv`, `text/markdown`,
       * `application/json`, `text/plain`, `text/css` or
       * `text/javascript`, picked by file extension. */
      type?: string;
    }

    /** Resolution shape for {@link Claude.Assets.upload}. */
    interface UploadResult {
      /** Opaque 32-char asset id — the DURABLE pointer. Store this in
       * `db` documents; it never changes and never embeds content. */
      id: string;
      /** Display URL for the current view; use it verbatim. Derivable
       * from `id` at any time as `"/_blob/" + id`; do not store it. */
      url: string;
      /** Stored byte count, as the platform recorded it. */
      sizeBytes: number;
      /** The content type the asset will be served with. */
      contentType: string;
    }

    /** One stored asset, as {@link Claude.Assets.list} reports it. */
    interface Asset {
      /** Opaque 32-char asset id — the same durable pointer
       * {@link Claude.Assets.upload} resolved. */
      id: string;
      /** Display URL for the current view; use it verbatim. */
      url: string;
      /** The content type the asset is served with. */
      contentType: string;
      /** Stored byte count. */
      sizeBytes: number;
      /** Upload time, an RFC 3339 UTC timestamp. */
      createdAt: string;
    }

    /** The artifact's asset budget and how much of it is used. */
    interface Usage {
      /** Stored asset count. */
      files: number;
      /** Stored bytes across every asset. */
      bytes: number;
      /** The per-artifact asset-count limit. */
      maxFiles: number;
      /** The per-artifact byte quota. */
      maxBytes: number;
    }

    /** Resolution shape for {@link Claude.Assets.list}. */
    interface ListResult {
      /** The stored assets this viewer may list, oldest first. */
      assets: Asset[];
      usage: Usage;
    }

    /** Resolution shape for {@link Claude.Assets.delete}. */
    interface DeleteResult {
      /** `true` when this call removed the asset; `false` when nothing
       * was stored under that id (already deleted, or never uploaded to
       * this artifact). Both are success. */
      deleted: boolean;
    }

    /**
     * Rejection shape for every call. `message` is human-readable but
     * not localized.
     */
    interface UploadError {
      code: UploadErrorCode;
      message: string;
    }

    /**
     * Stable error codes. Treat unknown codes as `"upstream_error"`.
     *
     * - `invalid_request` — the call is malformed: upload's first
     *   argument is not a `Blob`/`File`, the blob is empty, `options`
     *   breaks a rule above, a text file (csv, markdown, json, plain,
     *   css, javascript) is not valid UTF-8, or delete's argument is not
     *   an asset id or its `url`. A page bug, or a file to re-encode;
     *   fix the call.
     * - `too_large` — over the per-file limit (2 MiB for SVG, 32 MiB
     *   for other types). Compress or split; the limit is not
     *   negotiable per call.
     * - `unsupported_type` — the content type is not in the accepted
     *   set (png, jpeg, gif, webp, svg+xml, mp4, webm, pdf, woff2,
     *   woff, ttf, otf, text/csv, text/markdown, application/json,
     *   text/plain, text/css, text/javascript), it carries a parameter,
     *   an SVG body is not an SVG document, a body declared as an
     *   image, video, PDF or font type starts with markup (a first
     *   non-blank `<` under a binary type is accepted only as
     *   `image/svg+xml`), or a stylesheet or script starts with markup
     *   or does not read as text (the four data types are never
     *   inspected). The set is closed; wrap other data in a
     *   supported container or store small data in `db`.
     * - `quota_or_state` — the artifact cannot accept the call right
     *   now: its storage quota or file count is exhausted (upload), or
     *   it is unpublished, being deleted, or retired. Surface the
     *   condition; uploading something smaller, or deleting assets no
     *   row points at, may work for the quota half only.
     * - `not_uploader` — delete only: this viewer may delete only the
     *   assets they uploaded themselves and this one is someone else's (a
     *   viewer admitted by `upload: "interact"`, or an editor invited from
     *   outside the organization). Nothing was removed.
     * - `rate_limited` — calling too often; back off and let the
     *   viewer retry. Never loop.
     * - `upstream_auth` — the platform could not authenticate the
     *   call; ask the viewer to reload or sign in again.
     * - `capability_disabled` — granted but not usable in this view
     *   (the serving runtime predates it, its module failed to load,
     *   or the platform has it off here). Hide asset affordances.
     * - `store_unavailable` — transient platform trouble; retry once
     *   after a short delay.
     * - `upstream_error` — anything else, including every code this
     *   contract predates and an unanswered call.
     *
     * Lifecycle codes (from the runtime itself, not the store):
     * - `not_granted` — this view did not grant assets to the frame.
     * - `capability_removed` — the called method is not part of the
     *   runtime serving this view; treat like `capability_disabled`.
     * - `transform_error` — the runtime's instrumentation pipeline
     *   failed on this call; treat like `upstream_error`.
     */
    type UploadErrorCode =
      | "invalid_request"
      | "too_large"
      | "unsupported_type"
      | "quota_or_state"
      | "not_uploader"
      | "rate_limited"
      | "upstream_auth"
      | "capability_disabled"
      | "store_unavailable"
      | "upstream_error"
      | "not_granted"
      | "capability_removed"
      | "transform_error";
  }

  /**
   * The method namespace `await claude.use("assets")` resolves for a
   * viewer the platform lets upload (`null` for everyone else).
   */
  interface Assets {
    /**
     * Store `blob` as an artifact asset and resolve with its id and
     * display URL. The id is the durable pointer: write it into the
     * document store right after the call resolves (for instance, a
     * ticket row keeping a screenshot field), and use the resolved
     * `url` for image or video sources in the current view. A later
     * view rebuilds the source from the stored id as `"/_blob/" + id` —
     * ids never expire, and that path resolves from every page and
     * version of the artifact.
     *
     * The upload is not transactional with any `db` write: write the id
     * into its document right after the call resolves, and treat a pointer
     * whose asset 404s as missing (render a placeholder).
     *
     * @param blob The bytes: a `Blob` or `File`, 1 byte to 32 MiB (2 MiB
     *   for SVG), whose type (or
     *   `options.type`) is in the accepted set.
     * @param options `{type?}` — see {@link assets.UploadOptions}.
     */
    upload(
      blob: Blob,
      options?: assets.UploadOptions,
    ): Promise<assets.UploadResult>;

    /**
     * List the assets stored for this artifact, oldest first, with the
     * artifact's storage usage. A housekeeping read: drive a storage
     * meter from `usage`, or reconcile against the ids your `db` rows
     * hold to find assets nothing points at. It is not a substitute for
     * those rows — entries carry no names, order keys, or ownership.
     * For a viewer admitted by `upload: "interact"` the listing holds only
     * the assets that person uploaded, while `usage` covers the whole
     * artifact. An editor invited from outside the organization is not
     * shown Contributors' files, in the listing or in `usage`.
     */
    list(): Promise<assets.ListResult>;

    /**
     * Delete one asset by id (or its url exactly as `upload`/`list`
     * returned it) and resolve `{deleted}`.
     * IRREVERSIBLE and artifact-wide: every viewer's `<img>`/link to it
     * starts returning 404, so remove or rewrite the `db` rows holding
     * the id in the same deliberate user action, and otherwise call it
     * only on ids no row points at — never speculatively or in bulk on
     * load. Idempotent: an id with nothing stored resolves
     * `{deleted: false}`. A viewer who may delete only their own uploads
     * gets `not_uploader` for anyone else's.
     */
    delete(ref: string): Promise<assets.DeleteResult>;
  }
}

interface ClaudeCapabilityMap {
  assets: Claude.Assets;
}
```
