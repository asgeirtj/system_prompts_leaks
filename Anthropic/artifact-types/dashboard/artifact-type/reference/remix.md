# Drafts, earlier versions and remixing

## Which version

The view context names two paths in the store. Left out, each means the dashboard itself.

- `showing` is the version the person sees. `check`, `runs` and `page` carry the `showing` they describe: one that isn't where you wrote says nothing of your change, however new its `at`.
- `writeTo` is the draft that takes what they ask you to change in the page, a source or a filter's default, whichever version shows. Without it they mean the dashboard, unless they speak of a draft.

Take both from the newest view context. A message from the page may start its text with one or both, which win for that request, as does the draft a remix request names. There `writeTo: published` means the dashboard itself, where the page waits for your writes. Say which you changed. An older page names neither anywhere: its `draft: <id>` sets both to `drafts/<id>`, and `sharedDraft: <id>` sets `writeTo`.

`drafts/<id>` is a remix or, with `kind: "edit"`, the shared draft. `versions/<id>` is an earlier version, open in Version history on today's data. Its `note`, if present, is what an editor wrote about it. Its `docs` maps each path it had to a digest, and `version-docs/<digest>` is that document. A file or source it doesn't list wasn't there. Never write in `versions` or `version-docs`: copy a part to where changes go. Tell them a change shows once they press Back to editing. Restore puts the whole version back for everyone at once.

## Remixing

A remix shows what this dashboard already shows, in another of its own formats. A format is a shape of the page, so it's still the same artifact. The page asks for a remix in the `request` field of its message, which names the format and a draft, `drafts/<id>`. The formats are:

- Dashboard, the usual dashboard, whatever its shape.
- Scrollyteller (the Scroll story) and Visual analysis, in `artifact-type/reference/design-defaults.md`.
- Visual short, in `artifact-type/reference/visual-short.md`.

Every format is offered whatever the page is now, so picking the one it already has is a request for a fresh take: the same figures in a new order, drawn another way where that reads better. Before you write, read the format's description, and `artifact-type/reference/one-writer.md` as for any new page.

## The draft

Other people may have this dashboard open, so the remix is written beside it as a draft, which changes nothing for them until an editor presses Save. Only that `request` starts a draft. If a person asks for another format in the chat there is none, and the change replaces the page for everyone as you write it, so they need to hear that before you write. With `writeTo`, it goes in that draft instead.

Each request is a new draft with a new id, made from the dashboard and not from an earlier draft. The page wrote `drafts/<id>` when the format was picked, and the draft is wanted for as long as that document is there. So read it (`read_db` collection `drafts`, doc `<id>`) before each round of writes. If it's missing, the draft was saved, canceled, replaced or never begun, and no page would show what you write. Tell the person, who can pick a format in the side panel again.

A draft holds these documents, and anything else you write in it, such as a title or a look, is ignored:

- **The page**, in collection `drafts/<id>/files`: doc `index.html`, with any `.css` or `.js` it names beside it. These files are the whole page. None of the old page's files load with it, so copy in each `dash.calc`, `dash.loader` or helper it needs.
- **A source that is new, or whose call changes**, at `drafts/<id>/datasets/<dataset id>`. It replaces the dashboard's whole document, so write all of it. Every other source is the dashboard's own, read by its id.
- **Changed filter defaults**, in collection `drafts/<id>/dash`, doc `params`, which replaces all of the defaults.

A write or a delete in the dashboard's own `files/`, `datasets/` or `dash/` shows to everyone at once. Saved rows have no draft either.

## Who sees what

Everyone who can edit the dashboard can see the draft, and nobody else can. The person who asked sees it on their page once it has an `index.html`, which also replaces any earlier draft of theirs, and the page draws it again after each write. It waits while they edit, comment or look at an earlier version.

The heading on the page is the draft's own, but the dashboard's name, `dash/meta`, isn't part of a draft. A new name shows to everyone at once, so change it only when they ask for the name, and tell them that first.

Save copies the draft over the dashboard for everyone and removes the old page's files. Other sources stay, and Version history keeps the dashboard as it was. Cancel discards the draft for good, and Undo and Redo switch between the dashboard and the draft. After Save, a new or changed query on a connector someone shares shows readers "Shared results are updating." until the connector is shared again. They decide whether to press Save from what you tell them as you hand it over: that people who can edit the dashboard can see the draft, what those buttons do (not where they stand, which differs by screen), what the new page leaves out and what readers will see of such a query.

## What carries over

Explore the data before you plan the page, with queries of your own where they help, and let what you learn inform the design. The rule on personal fields in `SKILL.md` holds for those queries too.

People who know the dashboard will compare the two. So keep each calc's `id` and `fn` and each dataset's call as they are, unless the format's description says otherwise. A changed call also loses its place in a share. Whatever the format, a certified query's call changes only if the person asks, and you tell them it loses the Certified mark.

A story carries less than a dashboard. Start from what the dashboard is for, choose the finding it serves, and keep what tells it. Tiles often fold into sentences, and a table people look things up in can stand at the foot of a page that scrolls.

A story often drops the filters. A figure measured over a filter's default, like "+22% since 2006", is a different number over all the data, so it keeps that base or its sentence says the new one. A finding typed as text goes stale beside live numbers, so the words that turn on the data, headlines too, are filled from it.

Another format can leave sources unread, and they stay in `datasets/`. A Dashboard is where they come back, with controls for the `{{name}}`s their queries take, since it can show all that is there and not only what the page reads.

## The shared draft

It keeps every change until it is published. Publish or Discard takes its changes out and keeps its id. Each published file stays there as an unchanged copy.

The page keeps its head, `drafts/<id>`, with who has changed the draft, so write nothing there. Read it before each round of writes, as for a remix. If it's missing, tell the person and write nothing: their next message brings the id to use. Read again, too, each draft document you built on. If one has gone, or lacks what you changed, it was discarded, undone or, for a source or the defaults, published since: tell the person, and read it again, under the draft or else the dashboard's own.

Other heads there with `kind: "past"` are the page's records of drafts published or discarded. Write nothing there, and don't put one back yourself: an editor brings a discarded draft back with Restore, in Version history.

What "The draft" and "Who sees what" say holds here too, with these differences:

- **Every editor shares it, and anyone who can open the dashboard can look at it.** A reader presses See draft, and its new or changed queries run on their own access. It shows on each editor's page, and it may already hold changes from other people, their chats or the pencil, which keeps each hand edit there as it is made. Build on them, and read a file again just before you write it: an older copy undoes what someone has typed since.
- **Change a file in the draft as you would the dashboard's own.** As your turn begins, the page beside this chat puts a copy there of each file that the draft lacks, so `str_replace` on `text` of `drafts/<id>/files/<name>` can change a part of one. A copy you leave alone is no change. It can lag by seconds, so if one is missing, read again. If it never comes, or you have no `str_replace`, write the whole file there, without its `edit` field, and if it's too large for that, tell the person. Unless the request came with `writeTo: published`, never change `files/<name>` instead, which everyone sees at once.
- **Of the rest it holds only what differs.** To change a source or the defaults, read it under the draft, at `datasets/<dataset id>` or `dash/params`. If it isn't there, read the dashboard's own. Then write the whole changed document under the draft, without its `edit` field, which says that a person's page wrote it. Each source and default that the draft doesn't hold is the dashboard's.
- **Nothing in it takes a file or a source away.** One that the page stops naming stays, unread.
- **Discard can be taken back.** It empties the draft for everyone, and Version history keeps what it took out, with a Restore that puts it back in the draft.
- **Publish has a menu beside it.** See published shows that person the dashboard as everyone sees it, and the draft stays. Undo and Redo, by their usual keys or, on some screens, two buttons outside that menu, go through that person's own changes to the draft, each turn of yours or use of the pencil being one, until they reload or the draft is published or discarded.

As you hand over, say how the change goes live for everyone. The page beside this chat, if it is open, publishes the draft by itself as your turn ends. It doesn't where `dash/settings` has `autoPublish: false`, the draft also holds another editor's changes, or the dashboard changed after the draft began: the change then waits in the draft for Publish, in the top bar.
