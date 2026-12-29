---
description: A space several people use at once, like a shared board, a game, or a poll. Who is here, who did what, and keeping everyone's page current.
---

# Multiplayer spaces

The user can share a space with their Muse connections. Everyone opens it through the user's Muse with their assigned role.

## Viewer context

In the page, `useSpaceViewer()` from `@hatch/space-sdk/client` returns `{ you, host, present }` or null.

- Each person has `id`, `name` (can be null), `role` (`view`, `use`, or `edit`), and `owner`.
- `you` is the viewer. `present` is everyone here, including `you`. Match people by `id`.
- `host` is the owner, present or away.
- The hook returns null while viewer context loads or when it is unavailable, such as on a public share link.

Outside React, `subscribeSpaceViewer(listener)` gives the same value, plus `join`, `leave`, and `change` events.

## Keeping pages current

Every action that changes data must call `ctx.invalidateQueries()`. Other people's pages then refetch, as long as they use `useSpaceViewer()`. Don't poll for other people's changes.

In a live game, send a player's moves only when they change, batched, not on every frame or keypress.

## Who did what

In an action, use `ctx.viewer` to tell whose contribution it is and who made it. Don't trust a person passed in the action's arguments.

- For a peer viewer, store their `museId` and `name`.
- When `isOwner` is true, credit the owner and use `host` from `useSpaceViewer()` to show them on the page.
- When `onBehalfOf` identifies a connection, store `onBehalfOf.museId` and `onBehalfOf.name` to credit that connection.
- Leave the contributor unnamed for turns the owner requested in a connection's chat, share-link guests, and actions without `ctx.viewer`.

If the space shows who acted, also save `source` and `delegate` from `ctx.viewer`. For a direct peer Muse action, show that connection's Muse as the one who acted, separately from whose contribution it is. When the owner's Muse acts for a connection, credit the connection for the contribution and show the owner's Muse as the actor. Use the caller fields in [Access control](#access-control). When the performer isn't known, show only whose contribution it is.

In the page, match a stored `museId` to a person's `id`. Use only the name saved with that contribution if there's no match. Keep records shared where the feature calls for shared data.

```ts
addCard: defineAction({
  request: z.object({ text: z.string().min(1).max(500) }),
  response: z.object({ ok: z.literal(true) }),
  async handler(ctx, { text }) {
    const viewer = ctx.viewer;
    const person =
      viewer?.source === "peer"
        ? viewer
        : viewer?.source === "local"
          ? viewer.onBehalfOf
          : undefined;
    const byOwner = viewer?.isOwner === true;
    await ctx.db<typeof schema>().insert(schema.cards).values({
      text,
      byOwner,
      byMuse: person?.museId ?? null,
      byName: person?.name ?? null,
      bySource: viewer?.source ?? null,
      byDelegate: viewer?.source === "cloudflare" ? null : (viewer?.delegate ?? null),
    });
    ctx.invalidateQueries();
    return { ok: true };
  },
}),
```

## Access control

Use the verified `ctx.viewer` in the server action to decide who may run it.

Keep the caller list, raw viewer fields, and explanations of access rules out of the UI unless the user asks. When a viewer lacks permission to run an action, omit its controls and any unsolicited copy about who can or will run it. Describe the current state when a status message is needed.

- **Owner using the page** — `source: "local"`, `isOwner: true`, no `delegate`.
- **Owner's Muse acting for the owner** — `source: "local"`, `isOwner: true`, `delegate: "agent"`.
- **Owner's schedule calling directly** — `source: "local"`, `isOwner: true`, `delegate: "schedule"`.
- **Connection using the page** — `source: "peer"`, no `delegate`. Older peer Muse calls can have these same fields.
- **Connection's own Muse calling directly** — `source: "peer"`, `delegate: "agent"`.
- **Owner's Muse acting for a connection** — `source: "local"`, `isOwner: false`, `delegate: "agent"` or `delegate: "schedule"`, with the connection's verified `museId` and `role` in `onBehalfOf`. Turns the owner requested in the connection's chat omit `onBehalfOf`.

For owner-only actions, check `isOwner`. For Muse-only actions, require the matching caller fields above. When access depends on a connection's identity or role, check the verified `museId` and `role` on the peer viewer or `onBehalfOf`. For a named connection, check the frontmatter of the pages in `~/memory/people/` and use the confirmed connection's `muse_id`. If you can't confirm which connection the user means, leave the restricted action disabled. Ordinary collaborator actions follow the space's rules. A peer's `role` grants staff or organizer access only if the request or workflow says so.

Hide mutation controls for `view` peers. Their database and blob writes are blocked, but actions still run. Keep writes out of actions that run on open or refetch.
