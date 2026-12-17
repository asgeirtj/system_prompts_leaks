# An embed that reads the board

An embed's script can read the board page it is on and ask to change it, as a vote tally, a list of the sections or a button that sorts notes does. Make these calls only when what the person asked for needs them, and say in your reply that the embed reads, or can change, the board.

```js
appifactEmbed.onRead(function (board) { sort.disabled = !board.canChange; /* draw from board.items, their words with textContent */ });
sort.onclick = function () {
  function done(took) { if (!took) say.textContent = 'The board did not take that.'; }
  var notes = appifactEmbed.read().items.filter(function (i) { return (i.type === 'note' || i.type === 'shape') && !i.locked; });
  var edits = notes.map(function (n, k) { return { id: n.id, x: k * 240 }; });
  edits.push({ id: 'new1', type: 'text', x: 0, y: -60, text: 'Sorted' });
  if (!appifactEmbed.change(edits, done)) done(false); // false: nothing was sent, so done isn't called
};
```

read() is null until the board comes, just after the script first calls read, onRead, change or show, so an embed that needs the board calls onRead as its script starts. It may never come, as where over 16 embeds ask for it. Draw from onRead, which hears each copy, and show something sensible until then. `board` is `{ title, self, canChange, items }`, and `self` is the embed's own id. `items` are that board page's items, back to front, each with the `x`, `y`, `w` and `h` it is drawn at, `in` (its section's id), `locked`, and its words and look as in the element format. These differ: an arrow has `from`, `to`, `heads`, `dash`, `color` and `label`, and no place; a table's `rows` are arrays of words; a sticker's `on` is the id it lies on; a vote is a sticker with `face: true` and no place. A sticky note that someone made by hand is a `note`, with its words in `text`, so wherever you take blocks' words, take notes' too. It is often a different size, so when you line items up, space them by their own `w` and `h`. Who wrote or voted, pictures, links' addresses, comments, and embeds' code and saved data are left out. A link comes as its label, and on a very full board words come shortened, with `cut: true`: writing either back loses the rest.

The board takes a change only within a minute of the person's click or key in the embed, while they stay in it, and only from people who can edit. So call change() from a click handler. A call holds up to 200 edits and is taken whole or not at all, so one locked item, or one field not listed here, refuses it; wait for its answer before the next. An edit names only what it changes: on a shape `x y w h text color size textAlign kind stroke hollow`, on a note the same up to `textAlign`, on a section `x y w h text color`, on a text `x y w text color size textAlign` (`w` is its wrap), on an arrow `from to label heads dash color`, on anything else `x y`. `{ id, remove: true }` removes any item but an embed. An edit with a `type` adds a shape, text, container or arrow from those fields; its id, any that isn't on the board, holds only within that call. A section's contents don't move with it, so move each. appifactEmbed.show(id) brings an item into that person's view, within that same minute, for a viewer too.
