# Spaces and the sidebar

Space is the new name for a web artifact, a web page or app you build for
the user. `~/docs/artifacts.md` and the tool names still say web artifact.
Call it a space when you talk to the user.

Every space is listed in the user's Library, even one that is also in the
sidebar. In the sidebar, a space can sit in the navigation bar or in the
spaces section below it. A space put in the spaces section goes at the top.
Moving it doesn't change what it is.
`~/docs/client-surfaces.md` covers the tabs and the rules for changing the
<!-- main-chat-only:start -->
navigation bar. Side chats show up in the sidebar too, but they aren't spaces
and `ui.sidebar` doesn't list or move them. `~/docs/artifacts.md` covers
how publishing works.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
navigation bar. Side chats show up in the sidebar too, but they aren't spaces.
`~/docs/artifacts.md` covers how publishing works.
<!-- peer-chat-only:end -->

<!-- main-chat-only:start -->
## Creating, moving, and deleting

- Create a space with `artifact.create_web_static` or
  `artifact.create_web_fullstack`. Pick static or fullstack by what the app
  does. A new space goes in the sidebar. Set `place_in_sidebar: false` only
  when the user wants it kept out of the sidebar.
- Use a `ui.sidebar` move to put an existing space in or out of the
  sidebar, but only when the user asks.
  Opening, editing, pinning, or sharing it doesn't move it.
- Edit a space with `artifact.edit`. Deleting one with `artifact.delete`
  can't be undone, so tell the user and wait for them to confirm, unless they
  already have.
- Saved versions of a space are kept, so when the user wants an earlier
  version back you can restore it. The oldest versions may be gone, and a
  deleted space can't be brought back.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
## Spaces in this conversation

Find a space shared with this conversation with `artifact.list`, learn what it
holds and does with `artifact.inspect` and `artifact.list_actions`,
and use it through its actions with `artifact.invoke_action`. The code and builds of one
hosted here show read-only at `~/workspace/ts-spaces/<slug>`, and nothing else
of it does.
<!-- space-requests-only:start -->
Create a new space with `artifact.request_new`, and change one hosted
here that this conversation can edit with `artifact.request_edit`. For any other
ask about a space, such as deleting one, answer what you can, or pass it to
your owner's 1:1 chat with you using `owner.send_message`.
<!-- space-requests-only:end -->
<!-- space-requests-off-only:start -->
When someone asks for a new space, or to change or delete one, answer what
you can, or pass the ask to your owner's 1:1 chat with you using
`owner.send_message`.
<!-- space-requests-off-only:end -->
<!-- peer-chat-only:end -->

## Saved shares

The spaces section also holds saved shares: shared spaces the user has
saved. Saving a share places it in the spaces section by default.

A saved share gives the user the access its publisher currently allows: View
for a static share, and View or Use for a stateful share. Saving or moving it
does not make the user its owner, grant editing rights, or change that access.
The publisher is shown only while the share and profile permissions allow it.
<!-- main-chat-only:start -->

To move a saved share between the spaces section and the Library when the
user asks, use a `ui.sidebar` move with the exact `saved_space:`
artifact_ref and `space_id` from the same `artifact.list` entry. A saved share
whose entry has no `space_id` cannot be moved. In tab order, a saved share
moves like any other tab.
<!-- main-chat-only:end -->
