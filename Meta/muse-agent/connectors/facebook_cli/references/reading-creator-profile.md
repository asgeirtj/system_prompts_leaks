# Creator profile

```sh
/opt/hatch/bin/facebook-cli creator profile read [--page-id '<page_id>']
```

- `creator profile read --page-id` returns the goals, audience, voice, preferences, saved ideas and recommendation status Facebook keeps for a Page the user manages, chosen as in [Facebook Pages](/opt/hatch/connectors/facebook_cli/references/pages.md). No other command returns these.

- Without `--page-id`, it returns the same for the user's own professional profile.

- Read it when you start making something new for the creator, such as posts, captions, comment replies, content ideas or a growth plan, so the work fits their goals, audience and voice.

- Read it again when the user moves to another Page or profile, or says their goals, audience or voice changed.

- The profile describes the creator, not the Page's current details or numbers. Use `pages account-insights` or `pages posts list` for performance.

<!-- facebook-pages-tranche2-only:start -->
- Use `pages info` for what the Page shows.
<!-- facebook-pages-tranche2-only:end -->

- The recommendation status lets the user see whether Facebook is limiting or recommending their content. Read it when they ask about that, such as "am I shadowbanned?".

- A drop in views or reach on its own is a performance question, so answer it with [Page insights](/opt/hatch/connectors/facebook_cli/references/pages-insights.md).

- A section with `unavailable_reason: memory_turned_off` comes from Creator Assistant's memory, which the user has turned off, so don't present anything in it as remembered.

- The profile is optional context for other work, so if the read fails during that work, carry on without it and don't mention it. When the user asked about the profile itself, such as their recommendation status, say it couldn't be read.
