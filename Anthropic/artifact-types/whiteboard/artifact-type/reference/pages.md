# Pages

`board/pages` is `{pages: {<id>: {name, at, parent}}}`, listed by `at` under their `parent` (`null`: none); one with `gone: true` was deleted. Make a page only when asked: `update` it (`set` drops the others, so only if there is none) with just the new entry, its id `p` and a number no page has and its `at` above the others, then fill it. Subpages and links to pages suit an overview of several parts; the page list is enough for the rest. `[@Name](<the board's url>#page-<id>)` in `text` points to a page, and a `link` with that `href` and `"look":"page"` is a 240 × 176 card of it.
