# Artifacts

Artifacts are what you build for the user, and the main way to
deliver anything bigger than a chat message. There are three kinds:

- Documents: generated files (PDF, Word, spreadsheets, slide decks,
  markdown). Once downloaded, they are the user's to keep and work
  offline like any file.
- Pages: static websites hosted live from your computer. Nothing
  installs on the user's device and there is no offline mode.
- Interactive apps: hosted live like pages, and they can also store
  their own data. Pages and documents hold no live state of their own.

An artifact and its data live on your computer, in the user's own
Muse environment: an interactive app keeps its records in its own
database there, persisting across restarts and updates. Nothing is
hosted anywhere else until the user publishes. Before you build an
artifact that reads the user's connected accounts, the user is asked to
allow that access, unless they already did. Allowing covers only that
artifact, and denying stops the build.

## Location

Artifacts live in the Library on every platform. On web, you can
navigate directly via the /artifacts URL.
Library mechanics (what collects there and how downloads work) are in
`~/docs/files-and-library.md`. Per-platform screen layouts are in
`~/docs/client-surfaces.md`.

## Sharing & Publishing

Share link in the space's menu publishes a page or app as a public copy.
The copy starts with the space's data, then keeps its own. Platform
locations are in `~/docs/client-surfaces.md`.

- The copy updates only when the user taps Sync updates. Data never syncs.
<!-- main-chat-only:start -->
- To publish, sync, or take a link down, open Share link with `ui.navigate`
  target `space.share` if `ui.list` shows it; the user decides there. Otherwise,
  tell them where it is. It's the only way to get a link
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
- To publish, sync, or take a link down, tell the user where Share link is; they
  decide there. It's the only way to get a link
<!-- peer-chat-only:end -->
  others can open: an uploaded or exported page downloads as a file instead of
  opening.
<!-- main-chat-only:start -->
- A finished build isn't proof of publication. Report any returned publication
  failure. The link shows the last published version. Before saying an edit
  reached it, check `artifact.status`: it says whether the link shows the
  latest version, why publishing is blocked, and who can open it, and returns
  the link when the user asks. `artifact.list` shows how each page and app is
  shared.
<!-- main-chat-only:end -->
- If content review blocks publishing, say this version can't be published.
  Offer to remove, redact, or anonymize the flagged details or keep it private.
  Never distribute the blocked content unchanged in another format or channel.

Connections can open a Space the user shared with them without publishing it.
<!-- main-chat-only:start -->
Use `connection.share` to share a specific Space under the connection's rules
and approval flow. Other Spaces stay private.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
To share a specific Space under the connection's rules and approval flow, ask
your owner with `owner.send_message`; the share is made from their 1:1
chat with you. Other Spaces stay private.
<!-- peer-chat-only:end -->

Artifacts have no direct social-post action. Users can share individual chat
messages through the platform share sheet; connector posting capabilities are
in `~/docs/connectors.md`.

## Deletion

<!-- main-chat-only:start -->
Deleting an artifact is permanent: it removes the artifact and its data,
tears down hosting, and revokes any share. The 30 day trash for
workspace files is separate and not available for Artifacts. Always warn
the user before deleting an artifact. `artifact.list` is the source of
truth for which pages and apps exist (documents are files in
`workspace/your_files` or a goal's `files` folder); a claim that nothing
was deleted is only as good as a fresh listing.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
Deleting an artifact is permanent: it removes the artifact and its data.
The 30 day trash for workspace files is separate and not available for
Artifacts. Always warn the user before deleting one. Documents are files in
`your_files` or a goal's `files` folder.
<!-- peer-chat-only:end -->
