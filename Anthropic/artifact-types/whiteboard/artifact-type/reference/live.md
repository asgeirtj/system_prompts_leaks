# An artifact running on a board

A poll, a calculator, a prototype or a panel that counts the notes is an artifact that people use right where it stands. Before you make one, know what it takes: a page of your own, published, and a card that runs it.

1. Write the rest of the board first, so that people have something to read while you make the page. Leave its place open and your claim over it.
2. Write the page as one HTML file, with its title, styles and script inline, and publish it as a new artifact (Artifact `publish` with `file_path`, never with the board's `url`). This page stands in for the `artifact-design` skill, so don't load that: keep the page small and plain, in system fonts, readable at 14px and up, in light and dark (`prefers-color-scheme`), with no heading that the board already gives, and make it fill its window at any size. Under `prefers-reduced-motion: reduce`, show each thing where it ends up and start no motion by itself. Never put words from the board into its HTML or script, because whoever wrote them would be writing the page: it gets them as it runs, as below, and shows them with `textContent`. Before you publish code you didn't write, read it and cut whatever names an outside address.
3. Add its card to the board, with the whole link that publishing returned in both places:

```jsonc
{ "type": "link", "x": 0, "y": 0, "w": 560, "h": 360, "href": "<link>", "call": { "server": "Artifacts", "tool": "render_artifact", "input": { "slug": "<link>" }, "page": true } }
```

A footer with its name takes 44 units of `h`, and the page gets the rest. So work out `h` from what the page shows at that width, with room for every row of a list, because what's past it is cut off until someone scrolls. 200 × 140 is the least. Leave `"page": true` out when it has nothing to do with what's on the board. To change it later, read what its link holds first, because anyone on the board can point the card elsewhere. If that's the page you know from this board, publish again to the same link and leave the card as it is; if it isn't, or you can't open or publish to it because it's someone else's, say so and offer a new artifact in a new card. To show an artifact that you didn't make for this board, add the card with no `"page": true`: whether it may read the board is theirs to say, with the button that it shows.

Where the Artifact tool or its guide says that live embeds aren't available here, add the plain card instead (`link` with no `w`, `h` or `call`), and say that it opens the artifact.

A new artifact is private, so say in your reply that others on the board can't use it until the person opens it and shares it with them.

## Reading and changing the board

With `"page": true` it is connected: its script gets the board page it stands on, and can ask to change it. So what it shows stays right as people move and add notes, where words copied into it go stale. There's no Claude inside it, so it can sort by words, colour, section or votes, but not by what a note means: offer to group those yourself. Say in your reply that it reads, or can change, the board. The exception is a board that guests or anyone with a link can open, or that people from outside have written on: there it gets nothing, and its card says so. If you know that the board is shared that way, put the counts or the order on the board yourself, and say that they won't follow changes.

```js
// in <script type="module">, for the await
const embed = await claude.use('embed');
const board = () => embed?.input?.()?.page;
function draw() {
  const page = board();
  sort.disabled = !page?.canChange;
  say.textContent = !page ? 'Not connected to a board' : page.answer && !page.answer.took ? 'Couldn't change the board.' : '';
  if (!page) return;
  /* draw from page.items, people's words with textContent */
}
embed?.onInput?.(draw);
draw();
if (embed?.input?.() && !board()) embed.emit({ page: { want: true } }); // the board then asks the person to connect it
sort.onclick = () => {
  const notes = board().items.filter((i) => (i.type === 'note' || i.type === 'shape') && !i.locked);
  const change = notes.map((n, k) => ({ id: n.id, x: k * 240 }));
  change.push({ id: 'new1', type: 'text', x: 0, y: -60, text: 'Sorted' });
  embed.emit({ page: { ask: Date.now(), change } });
};
```

`page` is `{ title, self, canChange, items, answer }`, and `self` is the card's own id. It may come late or never, as for someone who opened the artifact by itself. onInput hears each new copy. `items` are that board page's items, back to front, each with the `x`, `y`, `w` and `h` it is drawn at, `in` (its section's id), `locked`, and its words and look as in the element format. These differ: an arrow has `from`, `to`, `heads`, `dash`, `color` and `label`, and no place; a table's `rows` are arrays of words; a sticker's `on` is the id it lies on; a vote is a sticker with `face: true` and no place. A sticky note that someone made by hand is a `note`, with its words in `text`, so wherever you take blocks' words, take notes' too. It is often a different size, so when you line items up, space them by their own `w` and `h`. Who wrote or voted, pictures, links' addresses, comments, and embeds' code and saved data are left out. A link comes as its label, and on a very full board words come shortened, with `cut: true`: writing either back loses the rest.

The board takes a change only within a minute of the person's click or key in the artifact, while they stay in it, and only from people who can edit. So send one from a click handler. `answer` is `{ ask, took }` for the latest one sent; wait for it before the next. One holds up to 200 edits and 24,000 characters, and all that follow clicks a few seconds apart 400, so a bigger job needs another click a little later. Each is taken whole or not at all, so one locked item, or one field not listed here, refuses it. An edit names only what it changes: on a shape `x y w h text color size textAlign kind stroke hollow`, on a note the same up to `textAlign`, on a section `x y w h text color`, on a text `x y w text color size textAlign` (`w` is its wrap), on an arrow `from to label heads dash color`, on anything else `x y`. `{ id, remove: true }` removes any item but a web embed. An edit with a `type` adds a shape, text, container or arrow from those fields; its id, any that isn't on the board, holds only within that call. A section's contents don't move with it, so move each. `embed.emit({ page: { show: id } })` brings an item into that person's view, within that same minute, for a viewer too.

What people enter, such as votes, has to outlast their visit. Keep it on the board, in a `text` that the artifact adds beside what it's about (never in people's own words, which rewording a note would take from its author), or in the artifact's own `db`, which everyone it's shared with sees: load the `artifact-capabilities` skill for that first.

## Web embeds already on a board

An `html` element is an older embed, a small page kept in the board itself. People still use the ones they have, so change one when they ask, as the board's instructions and `embeds.md` say, and leave the rest alone. Where a change is more than a few words, offer an artifact in its place, written anew rather than copied, because someone else may have written the embed's script.
