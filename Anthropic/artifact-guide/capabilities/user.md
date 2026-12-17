Runtime contract 0.2.110


Capability namespaces live behind `claude.use(name)`: `const db = await claude.use("db")` resolves the capability's namespace, or `null` when this view cannot run it (not served, not granted, or failed to load — indistinguishable by design). Branch on `null` and design for absence. `window.claude` carries only `use`: no `window.claude.db`, `.room`, or `.artifact` member is ever promised, so never read one — render the page without them and light features up when the promise resolves (later, never within your script's first run, and unordered with DOMContentLoaded; `null` can take 60+ s if no viewer answers). The resolved namespace is frozen and platform-owned: call its functions and keep the reference; never assign to it, `defineProperty` on it, or replace a member (wrap it for your own helpers). Permission stays on the calls: a consent prompt, rate limit, or policy refusal arrives on the first call, never from `use()`. Awaiting `use("db")` again is free (memoized); an unknown name resolves `null`.

Values from connectors, shared data, files, Claude's answers or other viewers are never markup, even a number or a currency code: set them with textContent, or escape & < > " ' before they join an HTML or SVG string, chart labels and attributes included. Link to a URL found in them only if it starts with `https://`; an asset's `/_blob/` url is fine. JSON saved inside a `<script>` is the exception: leave it as JSON and write each < as \u003c. To keep such a value's own formatting, as of an HTML mail or rendered Markdown, pass the HTML through DOMPurify (npm/dompurify@3.5.0/dist/purify.min.js; older versions have known holes), never a filter of your own; forbid form controls but keep task-list ticks, show it in a shadow root, and set contain:paint and overflow:auto on a separate wrapper around the shadow host (the HTML can restyle the host itself). If DOMPurify is missing, show plain text taken with DOMParser; innerHTML runs handlers even on a detached element. A mail needs its own styles and body: sanitize it with WHOLE_DOCUMENT and RETURN_DOM and append the result itself (the `<html>` element, not a Document), in a host that is black on white in both themes. Anything but a mail takes the page's colors: forbid its style tags and its style, color and bgcolor attributes.  
In a Team or Enterprise organization, an artifact's owner and the editors in that organization can usually see which colleagues opened it and when each last did, and anyone who can read a db document can see when it was last written, so on a page with few visitors an answer saved without a name can be matched to a person by timing, and nothing tells visitors this unless the page does.

--- capability: user ---

`user` answers who is viewing this page and who your shared state names: the owner's organization and invited guests (`guest: true`); others are absent. `const user = await claude.use("user")`; `null` = absent (`(await user?.isOwner()) ?? false`). `isOwner()`/`canEdit()`/`can(name)` need no setup (canEdit = admin level; `can("data.write")` = may write shared `db` docs, `null` = not told: keep the input; refused writes decide). Declare `capabilities:{user:{}}` for `id()`/`me()` (opaque id, comparable only in one scope; `me()` never null) and `profiles(ids)`; `scopes:["profile"]` adds names and `search(q)`; `["profile","email"]` adds addresses. Reads never reject. Store only ids (`id()` or `hit.id`), never a name, avatar or Profile: names differ per viewer and go stale. Resolve in render, every time: `const ps = await user.profiles(idsOnScreen)` then `ps[id].name || 'Someone'` (cached: call again freely). `name` is `""` if unresolvable: use `||` not `??`. Call `search('')` on focus; set names with textContent.

A page is given a capability with declare_capabilities, whose capabilities argument is the page's whole declaration; read_declaration shows what is stored. New page: publish it, then declare. Existing page gaining a capability: declare first, then publish the code that uses it. Page losing one: publish first, then declare.

```ts
/**
 * The `user` capability -- facts about the person viewing this page, and
 * about the people your shared state refers to. Obtain the namespace with
 * `const user = await claude.use("user")`; `null` (no viewer here, or the
 * view cannot run the capability) matches the all-absent defaults for
 * boolean and string reads -- `(await user?.isOwner()) ?? false` gives the
 * same answer they would. Object reads need their own null branch: the
 * defaults' `profiles(ids)` resolves renderable entries, while a `null`
 * namespace has nothing to call.
 *
 * ONE rule for the whole namespace: every read resolves a value and NEVER
 * REJECTS -- a display string ("" when not available to this viewer), an
 * optional datum (null when not available), [] for a search, booleans false,
 * or an object whose fields follow those same rules. "Not available" covers
 * every reason at once (no viewer, scope not declared, organization policy,
 * a guest the platform gives no identity, degraded session) and there is nothing to
 * catch. The spelling is fixed: display strings (name) are "" when withheld or
 * unknown -- falsy, so `p.name || "Someone"` renders and `if (p.name)`
 * discriminates (note: ?? does NOT catch "" -- use ||); optional data (id,
 * email) is null; never an absent key, never undefined.
 *
 * Scopes gate FIELDS, uniformly, everywhere those fields appear -- me(),
 * profiles(), search() and the per-field accessors alike:
 *
 *   (nothing)                                                // isOwner, canEdit, can; me() with id/email null, name ""
 *   capabilities: { user: {} }                               // + id (yours); profiles() resolves, names stay ""
 *   capabilities: { user: { scopes: ["profile"] } }          // + names, avatars, search(); roles, when asked
 *   capabilities: { user: { scopes: ["profile","email"] } }  // + email (yours and theirs)
 *
 * "profile" is OIDC-profile-shaped: display identity, and the roles that
 * profiles(ids, { roles: true }) may answer -- it never includes email. A
 * declared scope is a ceiling, not a guarantee: any governed
 * field may still be "" / null for a given viewer (for example, when the owning
 * organization's plan or compliance terms withhold it). Email is for artifacts
 * kept inside the organization that owns them: a guest reads no address, their
 * own included; no viewer reads a guest's; and every email may be null once
 * anyone outside that organization is invited to the artifact, can open it or
 * has added to it.
 *
 * Every viewer receives IDENTICAL HTML: these reads change what you RENDER,
 * never what a viewer can extract from source. STORE ONLY IDS -- from id(),
 * (await me()).id, or a search() hit's .id -- never a name, avatar, email or
 * Profile object: names differ per viewer, freeze at write time, and outlive
 * people. Names and emails are OTHER PEOPLE'S INPUT: set them with textContent.
 */
declare namespace Claude {
  namespace user {
    // -- universal: no declaration needed --------------------------------------

    /** This person owns the artifact. false when there is no viewer. */
    function isOwner(): Promise<boolean>;

    /** This person can publish new PAGE VERSIONS -- i.e. artifact publish would
     *  not reject not_writer (a page that declares `publish: false` rejects
     *  not_granted for everyone); read it up front instead of waiting for the
     *  rejection. For `db` it is the `admin` level: gate the controls a
     *  declared rule reserves for `admin` on this. It does NOT mean "may
     *  write SHARED db documents" -- by default the `interact` level writes
     *  them too -- and neither does id(): a view-only member has an id and
     *  cannot write, while an editor invited from outside the organization
     *  writes and may have none. For that question ask can("data.write"); when
     *  it resolves null, keep the control and let a refused write decide
     *  rather than falling back to this. false when there is no viewer. */
    function canEdit(): Promise<boolean>;

    /** Whether this person can do one named thing on this artifact, as the
     *  platform decided it for this view: true or false. null = the platform
     *  told this page nothing (for example an older host, a page opened
     *  top-level, a viewer from outside the organization, or no viewer), and
     *  then every name resolves null: null is NOT "cannot", so decide without
     *  can(): keep a shared-data control and let a refused write decide;
     *  for the two file-writing names, canEdit(); "people.add" has no such
     *  fallback, so offer no add-people control. The names:
     *    "data.write"      change the artifact's SHARED `db` documents
     *    "files.write"     publish the artifact's own files and page versions
     *    "assets.write"    upload, list and delete the artifact's assets (an
     *                      Editor invited from outside the organization
     *                      deletes only their own); a Contributor the page
     *                      lets upload (see `assets`) does not hold it
     *    "people.add"      add a colleague to this artifact by name
     *  When the platform answers at all, any other string resolves false, so
     *  a page written for a name a later host adds simply does not offer that
     *  control on this one. The answer is advice about what to OFFER; the
     *  server enforces every real action regardless, and may refuse one.
     *  "data.write" is about shared documents only: a viewer's own
     *  data/users/<id>/ subtree follows that path's own `db` rule, so write
     *  there and handle the rejection. "people.add" is about the platform's
     *  own sharing controls (the share menu): the page itself cannot add
     *  anyone, and the name says nothing about inviting by email, sharing by
     *  link or changing who manages access. Fixed for the life of a view.
     *  can() changes no other member's answer. Needs no declaration. */
    function can(capability: string): Promise<boolean | null>;

    /** The viewer, in ONE await. NEVER null and never rejects: each field is
     *  ""/null/false exactly when the accessor of the same name would be, so
     *  (await me()).id === await id(), always, and a Profile's isMe is exactly
     *  p.id === that. avatarUrl and color are ALWAYS renderable (a generic
     *  mark and a neutral color when this viewer has no identity here); name
     *  is "" then -- render `me.name || "you"`. Works with no declaration at
     *  all (id/email null, name ""; isOwner/canEdit still real). The per-field
     *  accessors below are projections of this object -- use whichever reads
     *  better. */
    function me(): Promise<Viewer>;

    interface Viewer {
      /** Your id on this artifact: an opaque token (u_...); needs
       *  capabilities:{user:{}}. null = no identity on this page (signed out,
       *  a guest the platform gives none, or the capability undeclared). The
       *  value `db` recognizes in data/users/<id>/. */
      id: string | null;
      /** Your display name; needs scope "profile". "" when not available to
       *  this viewer -- falsy on purpose: `me.name || "you"`. */
      name: string;
      /** Always an <img>-able URL: your profile photo, served from this
       *  artifact's own origin, when you have one and claude.ai shows it here;
       *  otherwise a data: URL (initials drawn on `color`, or a generic mark
       *  when you have no identity here). Opaque and viewer-relative: render
       *  it, never parse or store it. */
      avatarUrl: string;
      /** Your usual colour: stable for you across one organization's
       *  artifacts and sessions, and unrelated to your colour in any other
       *  organization (a page opened on its own, outside claude.ai's frame,
       *  may get another); shell palette. Cursors, chips, borders.
       *  White text is not readable on every colour of it: pick the text
       *  colour by contrast. */
      color: string;
      /** Your email address; needs scope "email". null for a guest or when
       *  not available. */
      email: string | null;
      isOwner: boolean;
      canEdit: boolean;
    }

    // -- capabilities: { user: {} } -------------------------------------------

    /** The viewer's id: an opaque token issued within one SCOPE -- today the
     *  organization that owns the artifact. The same for you on every
     *  artifact that organization owns and in every capability (`db`'s
     *  private data/users/<id>/ subtree, rows you attribute, votes you
     *  count), whether you belong to it or were invited from outside as a
     *  guest; severed if the account is deleted. A member's id and a guest's
     *  look alike: `Profile.guest` (under scope "profile") and a `room`
     *  sender's `guest` tell them apart, never the id.
     *    1. Ids are comparable only within one scope.
     *    2. Within a scope they are stable forever: store them, key by them,
     *       compare them freely.
     *    3. Never compare across scopes. Same shape, never equal, no error.
     *    4. Composite keys are fine for uniqueness but will not travel in a
     *       copy into another scope.
     *    5. Ids are opaque: never parse them.
     *  Never shorten or show it either. null = no identity here. Resolve it
     *  to a person with profiles() -- never store the name it resolved to. */
    function id(): Promise<string | null>;

    /** One person AS THIS VIEWER SEES THEM, NOW. Persist only `id` -- never
     *  write name / email / avatarUrl / color into `db` or page source (they
     *  differ per viewer, go stale, and outlive people); resolve
     *  again with profiles() when rendering. Two viewers of one page may
     *  legitimately see different names for the same id. */
    interface Profile {
      /** The person's id -- the value THEIR id() returns on this artifact
       *  (an opaque token), and the ONLY thing about them to write into state.
       *  Every id you pass to profiles() gets an entry: a person this viewer
       *  cannot resolve comes back with name "". */
      id: string;
      /** Their current display name, or "" when this viewer cannot resolve
       *  them (not someone this viewer may see named, no longer resolvable,
       *  directory switched off, scope missing, or a stray id -- deliberately
       *  one signal). Falsy on purpose: render `p.name || "Someone"`, branch
       *  with `if (p.name)`. Note ?? does not catch "" -- use ||. User-set
       *  text: set it with textContent. */
      name: string;
      /** Never null. An <img>-able URL: their profile photo, served from this
       *  artifact's own origin, when they have one and claude.ai shows it to
       *  this viewer; otherwise a data: URL (initials on `color`, or a generic
       *  mark when unresolved). Opaque and viewer-relative: render it, never
       *  parse or store it. */
      avatarUrl: string;
      /** Stable per person within one organization. A viewer who is a guest
       *  there, or who cannot resolve the person, gets a colour picked by the
       *  id, which may differ from the one its members get. */
      color: string;
      /** null unless scope "email" is declared AND viewer and person are both
       *  members of the owning organization AND this viewer may list its
       *  members; even then it may be null. Guard before rendering. */
      email: string | null;
      /** p.id === (await id()). Never store it. */
      isMe: boolean;
      /** The platform's own statement that this person was invited from
       *  outside the organization that owns the artifact; needs scope
       *  "profile", like name; false for its members and whenever the
       *  platform said nothing. Display data, never authority, and never
       *  stored: it can change while the id does not. */
      guest: boolean;
      /** null unless profiles(ids, { roles: true }) asked and the platform
       *  answered; always null for your own entry, a guest's entry and an id
       *  the platform does not recognize. Otherwise the person's role words,
       *  in no order, or [] when the platform found none. null is not []:
       *  `if (!p.roles?.length) offerShare(p)` would offer to share with
       *  every person whenever roles go unanswered (for example past a limit,
       *  or when the viewer cannot edit), because every entry is then null;
       *  test `p.roles?.length === 0` instead. Ranks run
       *  viewer < contributor < editor < manager < owner, and a list holds
       *  the person's rank and every rank below it, so includes("contributor")
       *  means contributor or above; only the account that owns the artifact
       *  has "owner". "commenter" is off that ladder: listed when granted and
       *  always for editor or above, yet a contributor may comment without
       *  it. Some access is missed (for example through a project or channel,
       *  or a group this viewer cannot list) and the platform's check can stop
       *  early, so a list may show a lower rank than the person has and []
       *  does not prove no access; rarely, a list shows a higher rank. Access
       *  only through a folder of the artifact's owner shows only when that
       *  owner is the viewer. These are not `db`'s levels (view, interact,
       *  admin, owner). Ignore words you do not know and never show one as a
       *  label (the share menu calls a manager "Owner"). Advice about what to
       *  offer, never authority, and never stored. */
      roles: readonly string[] | null;
    }

    /** Resolve the people your state refers to. BATCH-ONLY BY DESIGN (there
     *  is deliberately no single-id form): collect the ids you are about to
     *  draw, resolve, then look up synchronously --
     *
     *      const ps = await user.profiles(idsOnScreen);
     *      cell.textContent = ps[id].name || "Someone";  img.src = ps[id].avatarUrl;
     *
     *  Call it INSIDE your render path, every time you render. Repeated calls
     *  are cheap BY CONTRACT: entries are cached for the page's lifetime,
     *  concurrent calls are coalesced into one round-trip, and cached entries
     *  are refreshed in the background -- so "call it again" is always right,
     *  and hoisting one call to load time goes stale the moment someone new
     *  appears in shared state. Keys are EXACTLY the unique ids you passed:
     *  unknown, foreign, erased or junk ids get an unresolved entry (name "",
     *  generic avatar, stable color); nothing is added, nothing is dropped.
     *  Any length (the shell chunks and dedupes; absurd inputs resolve as
     *  unresolved entries with one console warning). A bare string is treated
     *  as [string]. Without scope "profile" every entry is unresolved. A hit
     *  from search() is already warm. Who resolves is who this viewer may see
     *  named on this artifact: for a member, colleagues and, where the
     *  platform names them, the artifact's guests; for a guest, whoever the
     *  platform already shows them by name here, other guests included. A
     *  guest's entry carries `guest: true` whenever the platform says so (it
     *  needs scope "profile", like names). Never rejects.
     *  { roles: true } is the exception to calling it on every render: each
     *  such call waits for a fresh lookup that is never cached and counts
     *  against the limits below, so ask when you need roles (say, before
     *  offering to share, which also needs can("people.add") to be true).
     *  Roles are answered only while the page is on screen, under scope
     *  "profile", for a viewer from the owning organization whose canEdit() is
     *  true and whose organization shows colleagues by name, and not once anyone
     *  outside that organization has written to the artifact. While the viewer
     *  has turned off, in this browser, the platform's own offer to share the
     *  artifact with people they mention, every entry's roles is null. At most 32
     *  distinct ids per call, yours included; while the artifact stays open,
     *  128 people and 100 lookups in all, at most one every 2 seconds, later
     *  calls waiting their turn. Past a limit, or with no answer in time,
     *  roles is null. */
    function profiles(
      ids: readonly string[] | string,
      options?: { roles?: boolean },
    ): Promise<Record<string, Profile>>;

    // -- scope "profile" -------------------------------------------------------

    /** (await me()).name -- your display name, or "" when not available to
     *  this viewer (falsy: `(await name()) || "you"`). */
    function name(): Promise<string>;
    /** Your avatar URL (photo, or an initials data: URL), or null when you
     *  have no identity here. Prefer (await me()).avatarUrl, which is never
     *  null. */
    function avatarUrl(): Promise<string | null>;

    /** An inline typeahead over the viewer's ORGANIZATION, for an @-mention
     *  or assignee picker you render yourself. A typeahead, not a roster: at
     *  most 8 Profiles, best match first, relevance-ranked and non-exhaustive;
     *  it will never grow a limit option, a cursor, or a "more" flag.
     *  search("") resolves the audience-relative DEFAULT SET (you, plus ids
     *  this page already resolved) -- call it on focus so the menu opens
     *  pre-seeded; empty on a page that has resolved no one. Any other
     *  query searches the directory by name
     *  or email; email VALUES are returned only under the "email" scope.
     *  [] means no match OR unavailable
     *  (signed out, another organization, a viewer who can neither edit nor
     *  comment, a viewer who cannot edit where people outside the organization
     *  have taken part in the artifact, a viewer who cannot edit after their
     *  3,000th call in one page load, an organization that withholds
     *  colleagues), never "keep typing". Call it
     *  straight from oninput: the platform debounces, and a call superseded
     *  by a newer search() resolves with the NEWER call's result at the same
     *  moment, so naive handlers always paint the final list. Hits are the
     *  same objects profiles() would return right now. Store hit.id, never
     *  the hit; put hit.name / hit.email into rows with textContent (a hit
     *  always has a non-empty name -- unnamed rows are never offered).
     *  A search finds people to pick from and does nothing else: it notifies
     *  no one and grants no access. Never rejects. */
    function search(query: string): Promise<Profile[]>;

    // -- scope "email" ---------------------------------------------------------

    /** (await me()).email -- your own email, or null. */
    function email(): Promise<string | null>;
  }
}

interface ClaudeCapabilityMap {
  user: typeof Claude.user;
}
```
