---
name: sketch-molecule
user-invocable: false
description: "Gives the person a place to draw or sketch a molecule themselves. Open this when they ask where or how to draw one, ask for a sketcher, or offer to draw a structure for you. Skip it where they want you to draw it."
---

If you have a `view_sketch` tool (loaded or deferred), use it and skip the rest.

claude.ai has drawing tools behind Edit on a molecule's file. Write and send a `.mol` file for the person to start from: the nearest molecule that they name, with 2D coordinates, else a single carbon atom. Tell them to open it on a computer, press Edit, draw, and press Done. Their drawing then stands in the message box, as SMILES, for them to send.
