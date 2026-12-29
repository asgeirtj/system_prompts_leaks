# Business Brief

## One business in context

- One exact-reference business: (`business:<id>`, `facebook:<id>`, or `instagram:<id>`) plus one fact about its offer, customers, or goal. The reference comes from the flow that asked for the brief, the schedule's pinned reference, or a business the owner names that you can resolve.
- Otherwise, in interactive mode when no business was named, find the connected businesses the owner can read (existing discovery: the Meta Business inventory, Pages, Instagram professional accounts). Use that one when there's exactly one; when there's more than one, ask which, once, before reading sources.
- A brief needs a connected business account. If the business the owner named isn't connected, or nothing is connected, offer to connect using Meta Business Manager, a Facebook Page or an Instagram professional account, or ask which business they mean if you're not sure. A scheduled run uses only its pinned reference.
- What the user said and what the onboarding research found tailor the brief. Consider all active goals for this business: find them with `user_goal.list` or `user_goal.search` and read one with `user_goal.get`, verifying each goal's business and objective. Tie a finding to the goal it advances most when it advances one. Ignore personal, completed, and other businesses' goals.

## Make the brief

- Reuse same-turn evidence if available that's current or covers the right period; otherwise follow [brief sources](references/sources.md). At most one Meta source, one business app, and one dated opportunity. Re-check the sources on an autonomous run.
- In interactive mode, before choosing the finding, verify which recurring Brief job matches the exact business reference. Use `cron.list` to find candidates and `cron.view` if you need the saved job body to confirm the reference. If you can verify one match, read its saved history by job ID as described in [Brief history](references/recurring-run.md#brief-history). No matching job or no saved history yet means there's no history to use. If the scheduler can't be checked or the match is unclear, skip history for this Brief. Don't fall back to an old file or record the interactive Brief.
- Lead with the finding that changes what the owner should do, with its date, source, and next step. Keep it short enough to scan on a phone. When the evidence is thin, say so in a few words and offer modest help. Show the next step as a short bulleted list, and don't list the sources you checked or connected. Add business context or a number only if it helps explain the decision. If the owner corrects a fact, lead with the correction and update the next step. Credit the owner for the change without assuming the source was updated.
- A preview in interactive mode does not start autonomous mode. The brief repeats only after the user approves a schedule.
- Read-only. No draft, send, publish, or budget change. Save no live results to memory.

## Offer the brief again

- In interactive mode, end with a few next steps the owner can tap, using `muse.create_options`. Choose supported business work that follows from the finding, such as /opt/muse/skills/social-publishing/SKILL.md for a post or comment replies, /opt/muse/skills/social-content-performance/SKILL.md for post results, or /opt/muse/skills/advertising-campaigns/SKILL.md for ads. Offer recurring setup if there's no equivalent job and a business source can be read again. Use the [cadence guidance](references/setup.md#recommend-the-cadence) before suggesting a frequency. Include the returned `embed_token` unchanged in the reply that offers the choices. A tap sends a chat reply; the schedule still needs separate approval after the preview. When onboarding asked for the brief, let it offer the choices.
- Interactive mode: [setting up a recurring brief](references/setup.md) - the user is present, answers questions about time, cadence, and days, and approves a schedule. Suggest a morning time, and let the user change the time, run it less often or only on weekdays.
- Autonomous mode: [recurring brief runs](references/recurring-run.md) - no user present; the agent asks nothing and uses the pinned schedule.

## Available connectors

- [Facebook](/opt/hatch/connectors/facebook_cli/CONNECTOR.md), [Instagram](/opt/hatch/connectors/instagram/CONNECTOR.md) and [Meta Business Manager](/opt/hatch/connectors/meta_ads/CONNECTOR.md): posts, insights and ad results. Find other connected sources with `muse.connector_search`.
