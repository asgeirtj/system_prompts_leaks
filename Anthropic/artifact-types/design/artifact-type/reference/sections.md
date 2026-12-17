# Sections

A section is a named area drawn behind the artboards it holds, one entry in `notes` of `project/canvas.json`: `"checkout":{"kind":"section","x":-80,"y":-80,"w":4000,"h":2400,"name":"Checkout"}`. The key is an id as for any note. Give `x`,`y`,`w`,`h` (`w`,`h` 40–200000) and `name`; `color` (as for a title) and `page` are optional. NO `text`: with it the entry becomes a sticky. The name shows above the top edge, so leave 120 px clear there.

What lies in a section on its page (an artboard or note when half its width and half its height are in, but never one the section would fit inside; another section when wholly inside) moves, copies and deletes with it on the canvas. In the index nothing moves with it: move a section and you move each unlocked entry inside it by the same amount. A section of your own leaves 80 px round what it holds.

A design from Figma: each Figma section becomes one, at its place and size, with its name, never a `title1`. Keep its frames' offsets from it, whatever the gaps.
