# This repo synced its design system to claude.ai/design. Where does it sync now?

The repo's design-sync config names the claude.ai/design project this repo synced to, and the repo names no Design System artifact yet. claude.ai/design has closed, and Claude Design now lives in Claude. This session can publish a design system to a **Design System artifact** on claude.ai, which is what a design system that moves to Claude becomes.

This text settles where this run syncs to, before anything is installed, built or sent. One design system has one home: a team that ends up with two in Claude no longer knows which one its designs are built from. The text ends in one of two ways:

- **On to the artifact**: `Read` `<skill-base-dir>/artifact/SKILL.md` and follow it from its start, for the rest of this run. How this session makes its four calls (LIST, READ, MAKE, PUBLISH) is in `<skill-base-dir>/artifact/calls-mcp.md`: `Read` that too.
- **Stop**: end the run here.

A long run gets compacted, and the conversation then keeps this text and nothing that you `Read`. So `Read` again the artifact's text, the file of the four calls and the sub-skill you were following, and carry on from where you were.

**Work in the folder this session is in**: the config is there. It stays the root of the sync in the text you go on to.

## Ask where it syncs

Tell the user that claude.ai/design has closed, that Claude Code can't look up whether this design system has moved to Claude, and that https://claude.ai/artifacts/design?standalone_project=985dca20-ef78-4b75-938b-c23e98107a79 may show them. Then ask (`AskUserQuestion`) which it is to be:

- **It has moved**: they give the link of its artifact. On to the artifact, where it counts as **Named by the user**.
- **It has not moved**: Claude Code can't start the move. Tell them that its owner, or an owner of their organization, may be able to move it in Claude, and that they can run /design-sync again once it has moved. Stop.
- **A new Design System artifact for this repo**: first tell them what that costs. It starts private to them, and if the old design system has moved, or moves later, there are two. If they still want it: on to the artifact, which makes one.
- **Stop**.

With no user to ask, stop.


## Hint

```
$ARGUMENTS
```
