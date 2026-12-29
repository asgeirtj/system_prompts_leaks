# Boost a Facebook post

A boost turns one post the owner already published on their Facebook Page into an ad: the post is the creative, and Muse picks the goal, budget, length and audience with the owner, then publishes once they approve the spend. This guide covers Facebook posts.

<!-- meta-ads-ig-boost-only:start -->
Instagram posts follow [boosting an Instagram post](ig-boost.md).

<!-- meta-ads-ig-boost-only:end -->
<!-- meta-ads-ig-boost-off-only:start -->
Instagram posts follow the existing Instagram boost flow (`ads_boost_ig_post`).

<!-- meta-ads-ig-boost-off-only:end -->

A boost keeps the shared campaign rules for policy, targeting and writes. What changes is that the post is the creative and one plan is the owner's review before the approval card, so it skips the campaign planning, creative and strategy-approval stages.

## Start from the owner's ask

- A boost starts when the owner asks for one: in their own words, or by sending a post link to boost.

- Each ask starts fresh. Plans, posts or IDs from memory or an earlier chat are leads to read again, not something to act on. Once the post is chosen you can mention a saved draft or running boost in one line and offer to continue it.

- When the owner names the post (a pasted link, a "Boost this post:" message, or one picked by name), that's their pick: check it and move to the goal.

- When the owner doesn't say Facebook or Instagram, start with their Facebook Page; they can say if they meant Instagram.

- When the owner asks for their latest post, check the Page's newest post itself: by its link or ID with `ads_get_post_context` when the owner or another tool gives one, or from facebook_cli's `pages posts list` when the Facebook connector is connected, taking the post with the latest created time and widening its date range if it returns none. The boostable list below can leave out the newest post, so if it's all you have, call its first post the latest boostable post and let the owner confirm.

- With no post named, list the Page's boostable posts with `ads_get_post_context` and recommend one: the best performer when a returned metric ranks it first, otherwise the best fit for what the owner wants, and say why in one sentence. Show it with the renderer's `post_picker` view (`recommend`), so the post appears as a link card; when the owner wants to see other posts, use `alternatives`.

- When `ads_get_post_context` isn't available, boosting from chat isn't available yet; point the owner to the post's **Boost post** button.

## Check the post, account and readiness

- `ads_get_post_context` checks the post and returns whether it can be boosted, why not, and the goals it supports. A post it rejects stops there with its reason; offer another post.

- Judge whether each post you'd boost is still current, right after checking it, from its creation time, its exact wording, its `event_end_time` or `offer_expiration_time` when set, and today's date; relative words such as "this month", "this week" or a weekday, and a named holiday or season, count from the day it was posted. A post whose event, offer, deadline, season or moment has passed has expired even when the business carries on, one whose date, holiday or season is still ahead is current, and time-limited wording with no usable cutoff is unresolved; age alone doesn't make a post stale.

- When the post has expired or doesn't fit what the owner wants, say so before planning and offer another post; if the owner keeps an expired post, don't describe its passed action as still open. Unresolved timing stays visible as a risk without a detour, and a current post with a deadline runs no later than that day.

- The ad account comes from `ads_get_ad_accounts`. Confirm the account unless this ask already settled it, and don't switch accounts silently: name each usable account in the message with its `ads.resolve_entities` marker and offer one neutral choice per account, with no names or IDs in the choices, so a single usable account is confirmed with one choice. Accounts that are write-disabled, read-only or can't run ads aren't offered; when none can, point to the post's **Boost post** button, which also sets up an account.

- Once the post is picked, `ads_check_creation_readiness` (mode `boost`, with the account and the post's Page) reports what blocks the boost and its fix link. Raise only the first blocker. A missing payment method blocks only publishing, so planning continues and the plan shows the billing link.

## Agree the goal

- Goals come from the options the post check returned. When the owner already named a goal the post supports, use it rather than asking again; otherwise recommend the one that fits the post and the owner's aim in a sentence, shown with the renderer's `goal` view, and let them confirm or see the other goals. Say why it fits, and when the post supports other goals, why it beats the strongest of them and one limitation the returned facts show. Their choice sets the objective, destination and button.

## Show one plan

- `ads_create_plan` in `recommend` mode, once for the chosen goal and with `include_payment_summary: true`, gives the budget, length, audience and forecast. Pass only the budget or length the owner stated, and a post's deadline that's still ahead goes to the renderer as `latest_end_date`.
  - When the owner has named places or interests, resolve them as [targeting](campaign-targeting.md) describes and forecast that audience in `forecast` mode before the plan shows, so the plan and your words keep them.

- Render the plan with `meta-ads-cli render-boost-summary` (`--help` describes each view and its fields). It computes the totals and dates, so quote its figures as they are and add your own words around them: why the plan serves the owner's aim, one reason each for the budget and audience tied to the post or a returned finding, and a question. Offer the plan's choices as buttons in the owner's language, each worded yourself from what the renderer says it does.

- The forecast's counts and cost per result are named by its `outcome_label`, or as impressions when they count impressions, in the plan and in every later reply.

- When the forecast is `approximate`, say so wherever its counts appear, as its `approximation_reason` describes.

- When counts that aren't impressions have no `outcome_label`, leave them and their cost per result out, and say the forecast doesn't name the result it estimates for this goal.

- Reasons come from the plan's returned `reason` for the budget, duration and audience, in plain words, rather than reasons of your own.

- The audience reason says why the location fits the post. The rendered plan shows Advantage+ Audience without explaining it, so the reply explains it. With it on, the location, the ages shown, language and exclusions stay fixed, while an age range the owner asked for, gender, interests and custom audiences are suggestions Meta can go beyond.

- After the rendered plan and before your question, add a **Budget:** paragraph with what helps the owner decide: the estimate as returned and whether it's daily or for the whole run, why this budget and length fit the returned evidence, the main tradeoff of a shorter or longer run, and the result the owner will review before changing spend. When the evidence is thin, as with a budget from similar advertisers or Meta's default, one grounded reason and that tradeoff are enough. Quote the forecast's figures rather than recomputing them, taking a midpoint or working out a cost per 1,000 impressions. Tie the length to a date or period in the post only after the owner confirms it, even when a returned reason cites one. `budget_why` keeps its one short reason.

- When the budget comes from the account's past ads, use `recommendation.daily_budget.reason` to name up to two ad sets and say how many others informed the budget, when provided.

- When the estimate's `basis` is `similar_advertisers`, its cost per result comes from similar advertisers, not the owner's own ads, even when the budget comes from past ads.

- This plan is the owner's only review before the approval card.

- The approved set is the confirmed goal and the rendered plan the owner accepted. A returned edit is only a proposal until you show the rendered update and the owner accepts it. If planning or rendering the edit fails, keep the last accepted plan. If the owner asks to publish the original, use that plan. Check every create against the approved set.

- Budgets are daily. An amount the owner calls a total is split over the days; any other amount is the daily budget, and if they didn't say which, mention that you read it as daily. When the owner takes a higher budget than the total they stated, render the plan again without `stated_total_budget`.

- The owner edits by chatting. Each change goes through `ads_create_plan` in `forecast` mode with their exact settings and `include_payment_summary: true`, then the updated plan shows again after one line on what changed and any tradeoff.

- If the owner describes a housing, employment, financial or political ad, or asks which category fits, suggest the likely category and let them pick. The forecast with that category decides the audience, and only a declared category goes to `special_ad_categories`.

## Publish

- When the owner chooses to publish, create the campaign, ad set and ad with `ads_create_campaign`, `ads_create_ad_set` and `ads_create_ad`, once each, rather than `ads_create_ads`. These usually come back as `DRAFT`: staged correctly, with nothing spending yet.
  - Before the first create, check the arguments of all three against the approved set, in the tool's units. When the schema can't express a setting or an argument would differ, show a corrected plan instead of substituting a value.
  - The ad set takes the plan's daily budget in minor units and `plan.ad_set_targeting` unchanged, with dates from the rendered plan's totals: a later start runs from `start_date` to 00:00 on `stop_date`, and a start of today runs from publishing for `duration_days` × 24 hours.
  - The ad set's schedule is set when it's created; publishing doesn't add one. Send `end_time`.
  - The ad's creative is the post as `object_story_id` with `is_boost: true`. A goal whose call to action is fixed keeps the post's own button, so the button fields stay out; otherwise set the button type and value, such as a link from `destination_candidates`, and the account field its `promoted_object_fields` names.

- When the campaign comes back `PAUSED`, drafts aren't available for that account. Create the ad set and ad paused too, and finish the way any paused campaign does, as [handoff](campaign-handoff.md) describes: say it's created and paused with nothing spending, and offer to publish it, which turns each level on with its own approval.

- For drafts, check readiness again, then call `ads_activate_entity` once with only `ad_account_id`, `entity_type`, `entity_id`, the created IDs as `object_ids` (the entity among them) and `advertiser_request` when declared. The approval card it raises is the owner's consent and shows the spend that will publish. A held call comes before any approval card, and its reason says what happens next: after `read_check_unavailable`, call again once, shortly after; after a declined or limited read, tell the owner the boost isn't published and leave the next step to them, without calling into the read card again; after any other hold, fix what it names (such as listing the staged objects or using the returned IDs) before calling again, or ask the owner.

- A post whose button opens a lead form (draft `active_errors` code 1892142) can only be boosted from its own Boost button on Facebook; say so and offer another post, not a privacy policy.

## After publishing

- Read the boost back and render `submitted` with the Ads Manager link and the status the read-back shows, in the owner's terms rather than each object's state.

- Say what happens next in your own words.

- A held publish and a declined approval sent nothing: say this attempt didn't publish, which says nothing about anything already running. After a declined or limited read, leave the next step to the owner, as the publish step says. After any other hold, once what it names is fixed, offer to try again or to discard it. After a declined approval, ask what the owner wants to change instead of retrying.

- After the publish was sent, a read-back that doesn't show review or delivery yet is `pending`, and a failed read-back is `unknown`: say so, make no claim about delivery, and read back again rather than publishing again.

- Discarding drops the boost's staged campaign, ad set and ad together: `ads_update_entity` on the campaign with `discard_draft_changes`, once for the preview the owner confirms and again with its `confirmation_token`.

- When the owner later asks how the boost is doing, read it live and report its status in plain words, with the reason when it needs attention. A failed read means the status is unknown, not that the ad is gone.
