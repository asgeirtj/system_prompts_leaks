# Page creation

- These commands let the user create a new Facebook Page, with themselves as its admin, using categories from Facebook's suggestions. For a Page the user already manages, follow [Facebook Pages](/opt/hatch/connectors/facebook_cli/references/pages.md).

## Find categories

```sh
/opt/hatch/bin/facebook-cli pages categories search --query '<phrase from what the Page is about>' [--limit <1 to 10, default 10>]
```

- `pages categories search` returns Facebook's top category suggestions for a phrase from the user's description. Create a Page only with categories that `pages categories search` returned, because anything else may not exist in Facebook.

- Show the user only the category names, because people choose categories by name and the IDs are only for `pages create`.

- Propose the suggestion that best fits, and when several could fit, ask the user to choose by name.

- When the user accepts without naming categories, use every proposed one. When they name some, use only those.

## Create the Page

```sh
/opt/hatch/bin/facebook-cli pages create --name '<exact Page name>' --categories '<1 to 3 comma-separated category IDs, primary first>'
```

- `pages create` creates the Page, with the user as its admin, after they approve its card.

- Creation isn't idempotent, so run it once per approval. A new attempt needs the user's request and a fresh approval.

- Each Page the user asks for is its own `pages create` with its own approval.

- A result with `page_id` and `profile_id` confirms the Page was created, so report it from that result. Use `page_id` for later Page commands.
