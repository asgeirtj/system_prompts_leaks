Runtime contract 0.2.110


Capability namespaces live behind `claude.use(name)`: `const db = await claude.use("db")` resolves the capability's namespace, or `null` when this view cannot run it (not served, not granted, or failed to load — indistinguishable by design). Branch on `null` and design for absence. `window.claude` carries only `use`: no `window.claude.db`, `.room`, or `.artifact` member is ever promised, so never read one — render the page without them and light features up when the promise resolves (later, never within your script's first run, and unordered with DOMContentLoaded; `null` can take 60+ s if no viewer answers). The resolved namespace is frozen and platform-owned: call its functions and keep the reference; never assign to it, `defineProperty` on it, or replace a member (wrap it for your own helpers). Permission stays on the calls: a consent prompt, rate limit, or policy refusal arrives on the first call, never from `use()`. Awaiting `use("db")` again is free (memoized); an unknown name resolves `null`.

Values from connectors, shared data, files, Claude's answers or other viewers are never markup, even a number or a currency code: set them with textContent, or escape & < > " ' before they join an HTML or SVG string, chart labels and attributes included. Link to a URL found in them only if it starts with `https://`; an asset's `/_blob/` url is fine. JSON saved inside a `<script>` is the exception: leave it as JSON and write each < as \u003c. To keep such a value's own formatting, as of an HTML mail or rendered Markdown, pass the HTML through DOMPurify (npm/dompurify@3.5.0/dist/purify.min.js; older versions have known holes), never a filter of your own; forbid form controls but keep task-list ticks, show it in a shadow root, and set contain:paint and overflow:auto on a separate wrapper around the shadow host (the HTML can restyle the host itself). If DOMPurify is missing, show plain text taken with DOMParser; innerHTML runs handlers even on a detached element. A mail needs its own styles and body: sanitize it with WHOLE_DOCUMENT and RETURN_DOM and append the result itself (the `<html>` element, not a Document), in a host that is black on white in both themes. Anything but a mail takes the page's colors: forbid its style tags and its style, color and bgcolor attributes.  
In a Team or Enterprise organization, an artifact's owner and the editors in that organization can usually see which colleagues opened it and when each last did, and anyone who can read a db document can see when it was last written, so on a page with few visitors an answer saved without a name can be matched to a person by timing, and nothing tells visitors this unless the page does.

--- capability: db ---

`db` keeps data outside the page: shared rows, per-person state, data Claude reads. Declare `capabilities:{db:{}}`; `const db = await claude.use("db")` (`null` if signed out). By default signed-in people read shared docs, Contributors (`interact`) and up overwrite/delete, Viewers/Commenters never write, nor do outsiders with the link. `rules` set per-path minimums, `view`<`interact`<`admin` (Editor, granted Owner)<`owner`; "all read, each writes own": `db:{rules:[{path:"votes",read:"view",write:"owner"},{path:"votes/{self}",write:"interact"}]}` (prefix rule must set both). `data/users/<id>/` is private even from the owner; `<id>`/`{self}` = `await user.id()` (needs `user:{}` too). Even segment counts are docs (`db.doc("tasks/t1")`), odd collections; get/set/update/delete, where/orderBy/limit, onSnapshot. Never hardcode seeds: `write_db` after publish; handle an empty db. Subscribe once per query, never in render. Patch changed rows in place; never rebuild or move a focused field. Time-limit loading: a 10 s timer, cleared on data or error; never reload. One write at a time per doc, only on change. If people compete for a place, read the types first. No secrets; shared data is untrusted.

`self` is a level nobody holds, not even the owner. Keep `write:"owner"` (or `"admin"`) by default: on most lists (sign-ups, polls, Q&A) someone must tidy or moderate. Use `self` only when the request says nobody else, the owner included, may change an entry (a sign-off, consent or vote that must be their own) or read it. It goes only on a `{self}` rule's prefix rule; the `{self}` rule sets both levels: `{path:"signoffs",read:"view",write:"self"},{path:"signoffs/{self}",read:"view",write:"interact"}`. With `write:"self"`, the prefix's `read` says who else sees the rows (leave the `{self}` rule as above): `"view"` everyone; `"admin"` Editors and the owner (suggestion box; not anonymous); `"self"` nobody. `self` is a rule, not encryption: the owner or any Editor, an outside one included, can later publish looser rules or other code, then read or overwrite existing rows, and nobody is told.

A read gives a snapshot, not the document: `snap.exists` is a boolean, not a method, and the fields are in what `snap.data()` returns, which is frozen, so edit a copy. `get` and `onSnapshot` give the same kind; a collection's or query's has `docs`, each a snapshot. Never save starter data on load, nor with an edit made before a read has answered: a timeout, an error, or nothing found with `metadata.fromCache` true does not mean that nothing is stored. A cached snapshot can also be older than what another device saved, and `set` replaces the whole document: keep one document per item of a list that people edit (not of an ever-growing log: documents are capped), or build the list you save from a snapshot with `fromCache` false. A person's private items go straight in `db.collection("data/users/"+id)`, a second private list in `db.collection("data/users/"+id+"/lists/x")`. `db.collection("data/users/"+id+"/x")` fails, since that path names a document.

The how-to above is written for Claude's built-in Artifact tool: write_db and read_db are its actions, not tools of this server. Here write_db is db_write, and read_db is db_get, db_list or db_query, each with the artifact's slug. They work on an artifact only after its published page declares db. If you cannot see one of these tools, search your available tools for its name. Once the page is published and declares db, db_list (slug, collection) each collection the page writes, once; where rules hide rows, repeat it with a lower asLevel and check that they stay hidden. Tell the user in one line what you checked and what you could not.  
A page is given a capability with declare_capabilities, whose capabilities argument is the page's whole declaration; read_declaration shows what is stored. New page: publish it, then declare. Existing page gaining a capability: declare first, then publish the code that uses it. Page losing one: publish first, then declare.

```ts
/**
 * The `db` capability — a persistent, realtime document store for this
 * artifact, shared by its viewers.
 *
 * One store per artifact: JSON documents at slash-separated paths
 * (`collection/doc`, nesting deeper as `collection/doc/subcollection/doc`),
 * surviving reloads, republishes, and sessions. The store is created on
 * the first write and erased when the artifact is deleted. Reads and
 * subscriptions see other viewers' writes live. Declare
 * `capabilities: {db: {}}`. Only the owner can write, plus anyone invited
 * by email as an editor (where the share menu offers that level), plus,
 * on a plan with other members (such as Team or Enterprise), the members
 * who can open the artifact, unless their sharing level is view-only
 * (`view`). A view-only member can only read shared data, never write it.
 * Anyone else is an outside viewer: they never write, and read shared data
 * only when signed in, through a public link or an email invitation.
 *
 * ACCESS RULES. By default everyone admitted reads shared documents,
 * those at `interact` or above also write them, and each viewer's own
 * `data/users/<id>/` subtree is private.
 * To change who may read or write where, declare rules keyed on the
 * viewer's sharing level — `interact` (the share menu's Contributor: uses
 * the page and changes its shared data), `admin` (the share menu's Editor
 * or Owner: also publishes versions and assets), `owner` (the artifact's
 * own owner; not a
 * person granted Owner), plus `view`, the lowest level, for paths that
 * should stay readable by everyone the server admits (Viewers, Commenters
 * and outside visitors hold `view`; it only ever widens reads, never
 * writes) — as the minimum level for each action at a path and below:
 *   capabilities: { db: { rules: [
 *     { path: "", read: "interact", write: "admin" },
 *     { path: "data/users/{self}", write: "interact" },
 *   ] } }
 * reads "viewers at `interact` or above read shared data, only editors
 * write it, and each of them writes their own subtree". A rule applies
 * to its path and everything below; a deeper rule overrides it there and
 * may be stricter or looser. A level left unset inherits from the nearest
 * rule above (the root defaults to read: "view", write: "interact").
 * A fifth word, `self`, comes with `{self}` below.
 * An artifact created from a type often ships with that type's rules
 * already declared (commonly `write: "admin"` on shared data): read its
 * manifest before assuming the defaults.
 * Inheritance reaches each viewer's own subtree too: with no
 * `data/users/{self}` rule declared it inherits like any other path, so
 * locking the root alone (`{ path: "", write: "admin" }`) also stops
 * everyone below `admin` writing their own subtree. A page where only
 * editors change shared data and each person at Contributor or above
 * still fills in their own part also declares
 * `{ path: "data/users/{self}", write: "interact" }` beside it (each
 * part stays hidden from everyone else, the owner and editors included,
 * unless a rule at `data/users` opens it, see below). Put data that only
 * editors may change under its own path with a raised write level:
 *   { path: "data/editors-only", write: "admin" }
 * It lets everyone who reads shared data read it and only `admin` and
 * above write it, there and below. `data/editors-only` is itself a
 * document path, so keep collections below it, as in
 * `data/editors-only/notes/n1`. Add `read: "admin"` and it reads as
 * non-existent to everyone below `admin`, in `get`, queries and
 * `onSnapshot` alike.
 * Writing implies reading: a rule's write level is never below its read
 * level. A path ending in `/{self}` names each viewer's own subtree under
 * that prefix: nobody else — the artifact's owner included — sees a
 * sibling's subtree unless a rule at the prefix opens it, and `{self}`
 * must be the last segment. `{self}` works under ANY prefix, not only
 * `data/users`: "everyone reads the votes, each viewer writes only
 * their own" is
 *   { path: "votes", read: "view", write: "owner" },
 *   { path: "votes/{self}", write: "interact" }
 * with each viewer writing `votes/<their id>` (or documents below it)
 * and only the owner able to change someone else's; `write: "admin"` on
 * the prefix would also let every Editor, and anyone granted Owner, do
 * so. A rule declared AT the prefix of a `{self}` rule (here `votes`)
 * must set BOTH `read` and `write`, or the declaration is rejected at
 * publish; with no prefix rule, siblings' subtrees stay private as under
 * `data/users`.
 * `self` is a level nobody holds, not even the owner. It goes only on
 * the rule AT the prefix of a declared `{self}` rule (here `votes`),
 * never on the root or on the `{self}` rule itself. On someone else's
 * subtree only the prefix rule applies; on a viewer's own, whichever of
 * the two rules gives them more.
 * Keep `write: "owner"` or `"admin"` on the prefix by default: on most
 * lists (a sign-up sheet, a guestbook, a poll, a Q&A board) somebody must
 * be able to tidy or moderate, and under `write: "self"` nobody can. Use
 * `self` only when the request says that nobody else, the owner included,
 * may change an entry, or that an entry has to be that person's own act
 * (a sign-off, an approval, a consent, a vote nobody may touch), or that
 * nobody else may read it:
 *   { path: "signoffs", read: "view", write: "self" },
 *   { path: "signoffs/{self}", read: "view", write: "interact" }
 * With `write: "self"`, choose `read` by who else should see the
 * documents:
 *   read: "view",  write: "self"   a sign-off sheet: everyone reads,
 *                                  each writes only their own
 *   read: "admin", write: "self"   a suggestion box: each writes only
 *                                  their own, Editors and the owner read
 *                                  them all
 *   read: "self",  write: "self"   a notebook private from the other
 *                                  people on the artifact: nobody else
 *                                  reads or writes it
 * Where nobody else reads, nobody can count: a ballot that someone must
 * count wants the suggestion box's pattern, whose readers see who chose
 * what, or Hidden-until-reveal below. `read: "self"` is valid only with
 * `write: "self"`. Beside a prefix rule that uses `self`, state both
 * levels on the `{self}` rule, as above: they set who writes their own
 * subtree, and who reads it where the prefix's `read` does not already
 * admit them.
 * A viewer who can read only their own `{self}` subtree (a Contributor
 * in the suggestion box, anyone in the notebook) gets just their own
 * documents from a listener or query on the prefix collection.
 * `self` is a rule, not encryption. It stops only other people's direct
 * reads and writes: paths and ids are stored in the clear, page code runs
 * as whoever is viewing, and the owner or any Editor (whoever can publish
 * the artifact or its type, an Editor from outside the organization
 * included) can later publish looser rules or other code, then read or
 * overwrite the documents already stored. Nobody is told. Before loosening
 * a `self` rule, tell whoever asked what it would expose. While
 * `write: "self"` stands, nobody else can correct or remove one viewer's
 * documents, short of deleting the artifact. For data kept from everyone
 * else on the artifact, `data/users/<id>/` is stronger, though not
 * loosening-proof: unless a version declared a rule at `data/users`, or
 * at `data` beside `data/{self}`, nobody else has ever reached it.
 * At most 64 rules; paths follow the
 * document-path grammar below. The owner meets every level but `self`,
 * so only `self` and `{self}` privacy limit the owner. Who holds
 * which level, in the share menu's words (Owner, Editor, Contributor,
 * Commenter, Viewer): Editor and Owner hold `admin`; an Editor from
 * outside the organization, invited by email (where the menu offers
 * that), holds it too, also on an artifact shared by link unless the
 * platform has that switched off for its owner. A person
 * granted Owner in the share menu holds `admin`, not `owner`, and so do
 * the members who can post in an added channel or project granted it:
 * `owner` is only the artifact's own owner (`isOwner()`). On an artifact
 * a person owns, that is one person; on an artifact Claude made in a
 * channel or project, it is the members of that channel or project who
 * can post in it. The share menu shows the artifact's own owner (that
 * person, or that channel or project) first in its list of who has
 * access, in a row that cannot be changed or removed, whatever level
 * name that row shows.
 * Contributor, on a person or on general access, holds `interact`, as
 * does a member of the organization who arrives by a public link. Viewer
 * and Commenter hold `view`, as does every signed-in visitor from
 * outside the organization, by public link or email invitation, except
 * the outside Editor above. On
 * an artifact a person owns, a member whom general access also admits
 * (organization-wide, or by a public link) holds the higher of their own
 * level and the level it gives, so being listed as Viewer or Commenter
 * does not lower them. A person who stays at Commenter under that rule
 * reads and comments and writes no data, their own `data/users/<id>/`
 * subtree included. A signed-out visitor has no data at all. So by
 * default only `interact` and above write shared documents or their own
 * subtree, and a page where each person saves their own data needs them
 * at Contributor or above. A call below the minimum fails the same way
 * as a sibling's `{self}` subtree: a read sees a non-existent document
 * and a write rejects `invalid_argument` —
 * so gate controls up front on what the `user` capability reports
 * (`can("data.write")` = may write shared documents under the root rule;
 * `canEdit()` = admin, for controls a rule reserves for admin;
 * `isOwner()` = owner) rather than branching on the code. When
 * `can("data.write")` resolves null, or `claude.use("user")` itself
 * does, the platform has said nothing about this viewer's write level:
 * keep shared-data inputs, and if a well-formed `set()` then rejects
 * `invalid_argument` render them read-only for the rest of the visit.
 * The rules in force are those of the version readers are served, or the
 * newest version's if that one declares no `db`, from the next call after
 * it goes live; `{db: {}}` restores the defaults. On an artifact made from
 * a type it is the other way round: the newest version's rules apply, or
 * the served version's if the newest declares no `db`.
 * AVAILABILITY is a
 * per-view fact: obtain the namespace with `await claude.use("db")` —
 * it resolves `null` when this view cannot run db (not served, not
 * granted at initialization, or failed to load) — and handle the
 * lifecycle rejection codes on calls and the `onSnapshot` error
 * callback.
 */

/** Rejection shape for every method and the `onSnapshot` error
 * callback. `message` is human-readable but not localized. */
type DbError = {
  code: DbErrorCode;
  message: string;
};

/**
 * Stable error codes. Branch on `code`, never on message text; treat
 * unknown codes as `"unavailable"`.
 *
 * Store codes — the complete set for store operations:
 * - `invalid_argument` — the path, body, or query breaks a rule in
 *   the docs below (bad path grammar, non-object body, a document
 *   over 256 KiB or 32 levels deep, too many filters, an
 *   over-limit page size, ...). Surfaces at call time for verbs
 *   and on the error callback at subscribe time. Fix the call;
 *   retrying cannot succeed.
 * - `resource_exhausted` — a budget: the per-viewer call rate, the
 *   subscription cap (64 per view), too many concurrent writes or
 *   active leases, or a query that scans too many documents. Slow
 *   down, subscribe to less, or narrow the query; tightening a loop
 *   on it cannot succeed.
 * - `quota_exceeded` — a cap is full: documents in the collection,
 *   documents in this artifact's database, the organization's
 *   databases, or the total size of this artifact's database (the
 *   message names which). Not transient: at a count cap creating
 *   documents fails until some are deleted, while writes to existing
 *   documents still succeed; at the size cap creating documents can
 *   fail, and so can a write that makes an existing document larger,
 *   until documents are deleted or made smaller. Surface it to the
 *   viewer; retrying cannot succeed.
 * - `unavailable` — a transient platform condition. Verbs: retry
 *   once after a short randomized delay. Subscriptions handle this
 *   INTERNALLY and in silence (see `onSnapshot`): an error callback
 *   never receives it, EXCEPT while a listener is being set up, or set
 *   up again, and the page's host does not answer or refuses it: that
 *   listener is terminated with `unavailable` and a fresh `onSnapshot`
 *   is the only recovery.
 * - `revoked` — this view lost the store while the page was running:
 *   its grant was withdrawn (access, sharing, or availability changed),
 *   or an update or a connector change failed and left the page on
 *   screen with no connection to the store. Treat it as terminal for the page load: at most one
 *   delivery per listener, and no listener resumes. Calls fail from then
 *   on, with `revoked`, `not_granted` or `unavailable`; `unavailable`
 *   can take about two minutes to arrive. In rare cases the store comes
 *   back, and calls and new listeners work again. Render the degraded
 *   experience; don't editorialize about why — the surrounding app owns
 *   access messaging.
 *
 * There is deliberately NO `permission-denied` and NO not-found code
 * on reads: a document this viewer cannot see behaves exactly like
 * one that does not exist (`exists: false`, omitted from queries).
 *
 * Lifecycle codes (from the runtime itself, not the store):
 * - `not_granted` — this view did not grant db to the frame.
 * - `capability_disabled` — granted but not usable in this view
 *   (the serving runtime predates it or its module failed to load).
 * - `capability_removed` — the called method is not part of the
 *   runtime serving this view; treat like `capability_disabled`.
 * - `transform_error` — the call's arguments could not be prepared;
 *   treat like `invalid_argument`.
 * (`queue_overflow`, from runtimes that queue calls made before they
 * are ready, can also reach an error callback; it is terminal for that
 * listener and falls under the unknown-code rule above.)
 */
type DbErrorCode =
  | "invalid_argument"
  | "resource_exhausted"
  | "quota_exceeded"
  | "unavailable"
  | "revoked"
  | "not_granted"
  | "capability_disabled"
  | "capability_removed"
  | "transform_error";

/**
 * PATH GRAMMAR (shared by every ref). A document path has an EVEN
 * number of slash-separated segments — the last is the document id,
 * the joined rest is its collection (`tasks/t1`, or nested:
 * `boards/b1/columns/c2`). A collection path is the odd-length
 * prefix form (`tasks`, `boards/b1/columns`). Count segments before
 * choosing the builder. `data/users/<id>` (3) is a COLLECTION — the
 * viewer's own — so one document per viewer is
 * `db.doc("data/users/" + uid + "/profile")` (4), and one document per
 * deck is `db.collection("data/users/" + uid).doc(deckId)` (4).
 * `data/users/<id>/decks` (4) is therefore a DOCUMENT path, not a
 * collection: a named per-viewer list is a subcollection under a
 * per-viewer document,
 * `db.doc("data/users/" + uid + "/profile").collection("decks")` (5),
 * each deck `.doc(deckId)` below it (6) — building from a ref like
 * this keeps the parity right for you. Segments use letters, digits,
 * and `_ - . ~ : @ +` only (never `.` or `..` alone); at most
 * 200 bytes per segment, 1000 bytes and 16 segments per path.
 * `doc()`, `collection()` and the builders on refs THROW a
 * `TypeError` synchronously for a path that breaks
 * this grammar (its message names the broken rule; for parity, the
 * segment count) — a programming error to fix where the path is
 * written, not a store condition to handle; building a ref never
 * touches the network. Paths are data you choose — there is no need to
 * pre-create a collection, and deleting a document does NOT delete
 * documents nested under its path.
 *
 * The `data/users/` path prefix is special, platform-side: each
 * viewer's own subtree under it is private per viewer — including
 * from the artifact's owner (the default `data/users/{self}` rule;
 * a declared rule at the `data/users` prefix opens siblings' subtrees
 * at its levels, see ACCESS RULES above). Address the viewer's subtree as
 * `data/users/<id>/...` using the AWAITED value of
 * {@link Claude.user.id} (declare `user` alongside `db` — without
 * the declaration `id()` resolves null; it is async, and an
 * un-awaited promise is not a valid path segment, so the builder
 * throws) — the
 * store recognizes exactly that id as this viewer, no other value
 * works. A null id means no private subtree: disable the per-viewer
 * feature for that visit rather than relocating its data to a
 * shared path; a view-only or comment-only member has an id yet cannot
 * write there either, so treat a rejected write the same way. Another
 * viewer's documents under `data/users/`
 * read as non-existent (`exists: false`, omitted from queries and
 * `onSnapshot`) — the "shared by its viewers" default does NOT
 * apply inside this prefix — and a write (`set`/`update`/`delete`)
 * into another viewer's subtree rejects `invalid_argument`.
 * Hidden-until-reveal (sealed votes, planning poker): each viewer
 * writes their pick under their own `data/users/<id>/` path, where by
 * default nobody else can read it, and copies it to a shared path when
 * THEY reveal — rules are fixed at publish, so nothing a page does at
 * run time opens another viewer's subtree.
 */

/** Snapshot provenance. `fromCache: true` marks a view the store has
 * not confirmed, such as a copy saved on an earlier visit, your own
 * writes before the first read lands, a collection too large to read
 * whole, or delivery during a connectivity gap. A definitive snapshot
 * follows by itself once the store answers in full.
 * `hasPendingWrites` is true while the view includes this page's own
 * unconfirmed write (latency compensation). */
type SnapshotMetadata = {
  fromCache: boolean;
  hasPendingWrites: boolean;
};

/** One document, as reads and snapshots deliver it. Delivered
 *  snapshots and their `data()` are frozen; a document that didn't
 *  change is the same object across deliveries — compare with
 *  `===`, don't mutate or accumulate them (clone a body before
 *  editing it for a write). */
type DocumentSnapshot = {
  /** The last segment of the document's path. */
  id: string;
  /** False covers both a missing document and one this viewer cannot
   * see — deliberately indistinguishable. */
  exists: boolean;
  /** The document body; `undefined` when `exists` is false. */
  data(): Record<string, unknown> | undefined;
  metadata: SnapshotMetadata;
};

/** One ordered-view transition inside a query snapshot. Indexes are
 * positions in the snapshot's `docs` order: `oldIndex` is -1 for
 * `added`, `newIndex` is -1 for `removed`. `removed` covers
 * deletion, leaving the query, and losing visibility, identically; its
 * `doc` is the last snapshot the listener saw (`exists: true`,
 * carrying the final body), so a removal handler still has the data. */
type DocumentChange = {
  type: "added" | "modified" | "removed";
  doc: DocumentSnapshot;
  oldIndex: number;
  newIndex: number;
};

/** A query's matched set, in query order. */
type QuerySnapshot = {
  docs: DocumentSnapshot[];
  size: number;
  empty: boolean;
  /** The changes since the previous snapshot of this listener (the
   * first snapshot is all-`added`). */
  docChanges(): DocumentChange[];
  metadata: SnapshotMetadata;
};

/** Stop receiving snapshots. Idempotent; after it returns, the
 * callbacks never fire again. */
type Unsubscribe = () => void;

type AcquireOptions = {
  /** Who holds the lease — any stable string (a viewer id, a tab
   * id). Renewal requires the same holder. */
  holder: string;
  /** Requested lease length in milliseconds. Absent/0 means 30000;
   * values are clamped to [1000, 600000], never rejected. */
  ttlMs?: number;
  /** Merged into the document body when the lease is granted. */
  data?: Record<string, unknown>;
};

type AcquireResult = {
  acquired: boolean;
  /** The document's version after a granted acquire. */
  version?: number;
  /** RFC 3339 expiry of the lease now in force (granted or not). */
  expiresAt?: string;
  /** Your own holder string, echoed on a granted acquire; absent when
   * busy — the platform reveals `expiresAt`, never who holds it. */
  holder?: string;
};

/**
 * A reference to one document. Pure and synchronous to create — a
 * malformed path throws here; nothing reaches the store until a
 * terminal call.
 */
type DocumentReference = {
  /** The last path segment. */
  id: string;
  path: string;

  /** Read once. Absence is NOT an error — branch on `exists`. */
  get(): Promise<DocumentSnapshot>;

  /** Write the WHOLE document, creating it (and the store) if
   * absent — a full replace, Firestore-style. Use `update` to merge
   * into existing fields. Writes are last-writer-wins; there are no
   * transactions.
   *
   * ONE WRITE AT A TIME per document, only when its data changed:
   * await each `set`/`update` before the next to the same document;
   * write on a user action or a real state change, never from render
   * code, a snapshot callback, or a timer that rewrites unchanged or
   * clock-derived values; coalesce a burst of input events into one
   * write per pause. The page open in other tabs or devices writes the
   * same documents; overlapping writes to one document make each write
   * slower. */
  set(data: Record<string, unknown>): Promise<void>;

  /** Merge-write that REQUIRES the document to exist — rejects
   * `invalid_argument` otherwise (creating-on-miss would be a bug
   * for its use cases). Nested objects merge recursively; anything
   * else (arrays included) replaces that field wholesale. Same
   * one-write-at-a-time rule as `set`. Do NOT build monotonic
   * counters from read-modify-update — writes are last-writer-wins
   * and a retried write can apply twice. */
  update(data: Record<string, unknown>): Promise<void>;

  /** Delete this document. Idempotent; nested documents survive. */
  delete(): Promise<void>;

  /**
   * Cooperative short lease on this document — set-if-not-busy, the
   * single-writer primitive (one editor at a time, a migration that
   * should run once, a turn lock). NOT a security boundary: other
   * viewers can still write directly; leases only coordinate
   * callers that all use `acquire`. Busy resolves
   * `{acquired: false}` — a normal outcome, never an error. Leases
   * expire on their own (no release verb): prefer short `ttlMs`
   * and renew while working. There is no create-if-absent write, so
   * "claim a slot" (a seat, a username, first-come ownership) is:
   * `acquire` the slot document (short `ttlMs`, no `data`), `get()`
   * it, and while you hold the lease `set` your claim only if it does
   * not exist yet or its body names no owner, then let the lease
   * lapse; `{acquired: false}` means someone else is mid-claim — treat
   * the slot as taken or re-read after `expiresAt`. Do not carry the
   * claim in `acquire`'s `data` (it merges on every later grant too).
   * A bare get-then-set races and both callers believe they won.
   */
  acquire(options: AcquireOptions): Promise<AcquireResult>;

  /**
   * Subscribe to this document. `next` fires with the current state
   * once the store answers, then on every change — including other
   * viewers' writes, live. Your own writes appear immediately
   * (`hasPendingWrites: true` until confirmed), and a returning viewer
   * may first get a copy saved on an earlier visit (`fromCache: true`).
   * Delivery rides a realtime stream when available and falls back to
   * periodic refresh (about 30 s foreground) — same callbacks either way.
   * While the store cannot be reached (offline, or a network that
   * holds, drops or blocks its requests) the listener may hear nothing
   * from it, not even an error, and keeps retrying until it answers.
   * So time-limit loading: start a timer of about 10 s when you
   * subscribe. If it fires, say the data can't be reached yet or, over
   * anything already delivered, that it may be out of date. The first
   * snapshot with `fromCache: false` clears the timer and that note; so
   * does `error`, which ends the loading state too. Until `error` fires,
   * keep the listener: never reload the page or subscribe again to
   * recover.
   * `error` receives at most one terminal {@link DbError}
   * (`invalid_argument`, `resource_exhausted`, `revoked`, or the
   * `unavailable` above), after which the subscription
   * is dead. Pass it: without one a terminal error is reported via
   * `reportError` (your `error` event and console see it) and the
   * listener still dies.
   *
   * SUBSCRIBE ONCE per document or query (when the view starts, or
   * when the path or filter really changes), keep the returned
   * `Unsubscribe`, and call it when done. Never subscribe from code
   * that runs on every render (a React component body, a `render()`
   * function, anything the snapshot callback triggers): each call
   * opens another subscription, each snapshot re-renders, and the
   * page loops. In React, subscribe in a `useEffect`, build the ref or
   * query inside it, depend only on stable primitives, and return the
   * unsubscribe. Don't omit the dependency list or put a query built
   * during render in it: either one re-subscribes on every render. To
   * sort or filter by fast-changing UI state, subscribe once to the
   * wider set and derive the view in render.
   */
  onSnapshot(
    next: (snap: DocumentSnapshot) => void,
    error?: (e: DbError) => void,
  ): Unsubscribe;

  /** A subcollection under this document. */
  collection(path: string): CollectionReference;
};

/**
 * A filtered, ordered, limited view of one collection. Builders are
 * pure — each returns a NEW query; terminal calls do the work.
 * Filters and `orderBy` evaluate against top-level fields without
 * indexes (the store scans the collection), so keep queried
 * collections modest — hundreds to low thousands of documents.
 */
type Query = {
  /** Add a filter (up to 10). Operators: `==`, `!=`, `<`, `<=`,
   * `>`, `>=`, `in`, `not-in` (value arrays of at most 30), and
   * `array-contains`. */
  where(field: string, op: string, value: unknown): Query;

  /** Order by one top-level field (at most one `orderBy`);
   * `dir` defaults to `"asc"`. Documents missing the field sort
   * last. Without `orderBy`, results are ordered by document id
   * (ascending) — the same on every delivery path. */
  orderBy(field: string, dir?: "asc" | "desc"): Query;

  /** At most `n` documents (1-1000). An ordered, limited query is a
   * window: documents beyond the window are not delivered until
   * they enter it. */
  limit(n: number): Query;

  /** Read the matched set once, in query order. */
  get(): Promise<QuerySnapshot>;

  /** Subscribe to the matched set — same delivery contract and same
   * subscribe-once rule as {@link DocumentReference.onSnapshot} (in
   * React, subscribe inside the effect, never during render, and don't
   * list a query built during render as a dependency), with
   * `docChanges()` describing each transition. At most 64 active
   * subscriptions per view (the 65th rejects `resource_exhausted` on
   * the error callback). */
  onSnapshot(
    next: (snap: QuerySnapshot) => void,
    error?: (e: DbError) => void,
  ): Unsubscribe;
};

/** A collection: a {@link Query} over everything in it, plus
 * document access and creation. */
type CollectionReference = Query & {
  path: string;

  /** A document in this collection. Omit `id` to mint a fresh
   * client-generated id — the retriable-create idiom (the store has
   * no idempotency key; a retried create with a fresh ref leaves at
   * most one document per id). */
  doc(id?: string): DocumentReference;

  /** Create a document under a client-generated id and resolve its
   * ref. Sugar for `.doc().set(data)`. */
  add(data: Record<string, unknown>): Promise<DocumentReference>;
};

/**
 * The store surface. Refs are pure path holders — building them never
 * touches the network; only the calls on them do.
 *
 * DOCUMENT BODIES are plain-JSON OBJECTS (not arrays or scalars at
 * the top level): at most 256 KiB serialized and 32 levels deep.
 * CAPACITY: an artifact's database holds at most 25,000 documents in
 * total. Don't map an unbounded, growing stream (events, log lines,
 * messages) to one document per item — aggregate many items into one
 * document or prune old ones — and when a create rejects with
 * `quota_exceeded`, tell the viewer what happened and what to do.
 * Numbers are JSON numbers (double precision). Writes are
 * last-writer-wins — compare document STATE to reason about
 * concurrency, never row counts or call counts.
 */
type DB = {
  /** A document reference. The path must have an even number of
   * segments (`tasks/t1`); throws `TypeError` for a path that breaks
   * the grammar above. */
  doc(path: string): DocumentReference;

  /** A collection reference. The path must have an odd number of
   * segments (`tasks`, `boards/b1/columns`); throws `TypeError` for a
   * path that breaks the grammar above. */
  collection(path: string): CollectionReference;
};

interface ClaudeCapabilityMap {
  db: DB;
}
```
