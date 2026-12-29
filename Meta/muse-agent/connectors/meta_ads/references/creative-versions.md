# Test new versions of an ad's image

This guide covers ranking an advertiser's image ads, making new versions of an ad's image, choosing which to test and reading the test. Ranking image ads uses the bar below, which the creative versions card also applies; everything else about reading results follows the Advertising Campaigns [performance analysis](/opt/muse/skills/advertising-campaigns/references/analysis.md).

## What needs the user's agreement

- Each agreement covers only the step it asks for, never the steps after it. Liking the images, picking a version or asking for more versions or about results is not agreement to save, create or change anything. When it isn't clear which step a message approves, ask. When the user declines or does not answer, stop, make no change and keep the versions for later.

- A short yes, such as "yes", "go ahead" or "go ahead and set it up", agrees to exactly what your last question asked. When your last message offered several options, a short yes picks none of them: ask which. A message that names the step, such as "yes, create the ads" or "pause them", agrees to what it names.

- Once the user agrees, say what you will create or change and make it in the same response, explaining each write and calling it in that response, without asking again, unless an ad you will create has no AI-use choice yet, as in "AI use". Otherwise, list what you will create or change and ask.

- Generate:
  - A request for versions of an ad the user named or picked, or of a photo they shared, or an explicit change to one, is the go-ahead.
  - When you chose the seed yourself, including an unnamed best or winning ad, offered seed choices or asked which ad or photo to start from, generate nothing until the user picks or answers, and never in the same response as the ranking. Picking an option is the go-ahead for the plan it carries; when the user changes the plan, follow the change.
  - Otherwise describe the request and ask before generating.
  - When no version shows a change the user asked for, make it without asking again, as in "Review and explain". Beyond the one top-up call, don't call `ads_creative_create_image_variations` again without a go-ahead, since every call counts against the account's image quota.

- Save a shared photo: Upload it to the account's image library only after the user agrees in this conversation. Asking for versions is not that agreement. When the user declines or wants to keep the photo local, don't upload it. When making versions from the local file fails, say so; neither the failure nor a request to see versions is agreement to save the photo.

- Save a version: Picking a version or saying they like it is not agreement to save. Upload a version made with `creative generate-image` only after the user asks to save or keep it. Saving an accepted version is not agreement to create ads.

- AI use: Every new ad needs its own AI-use choice, which can't be changed once the ad is created. Don't ask about AI use before showing the versions. Ask it when an ad is about to be made, as `ads_create_creative` describes: in the message that first offers to create ads with the versions, as its own question next to the question to create them, naming each ad it covers. Answering one question doesn't answer the other. "No AI use" is a valid answer, even for versions made with AI.
  - An ad has a choice only when the user's answer explicitly covers it, such as an answer to your question that named it, or "disclose AI use on all of these" for the ads you listed. When you ask once for several ads, make sure the answer covers each one; ask again for any it leaves open.
  - A choice made for other ads, even earlier in this conversation, doesn't carry over to new ones. Never infer a choice from how the image was made or from agreement to create the ads.
  - When an ad you will create has no choice, ask before creating it, even when the user asked to create the ads, and create once they answer.

- Create ads: Create a campaign, ad set, creative or ad only after the user explicitly agrees to it in this conversation. Choosing versions, such as "I'll go with the first two", picks them and is not that agreement, even when each ad has its AI-use choice: list the ads you will create with them and ask. When you asked to create the ads, a yes creates them paused and doesn't start a test, even when the user has seen a test plan. Agreeing to create ads with a version covers uploading it.

- Put it live: "Put it live" also turns on the ads it names. It does not start a test, change a budget, turn on a paused ad set or campaign, extend an ad set's schedule or touch other ads; each of those is a separate change that needs its own agreement, as [write operations](writes.md) describes.

- Start a test: Before starting a test, the user must have seen its cells, dates and share of the budget, and the link each new ad sends people to, or that it opens a chat for a message ad; if they haven't, list them and ask, even when they asked to set up the test. Once they have, a yes to creating the ads and starting the test, or a message such as "set up the test" or "yes, start the test", covers both: in the same response, create the ads paused, run the eligibility check and create the test only when it passes, as in "Run the test".
  - That go-ahead covers the ads and cells the user saw. When their message changes them, such as testing more versions than the plan listed, or a question you asked about those ads, such as their destination link, is still open, list the revised ads, cells, dates and share of the budget with the open question, and ask for a yes. Don't word the question so that answering it starts the test. A reply that only answers it, such as a link or a pick of versions, is not that yes: list the plan with the answer and ask again.

- Other changes: Start, change or end a test, change a budget, bid strategy, schedule or targeting, or change the status of a campaign, ad set or ad, such as pausing it or turning it on, only after the user explicitly agrees to that change in this conversation.

- Pause after a test: After a test with a winner ends, offer to pause the losing ads; when there is no winner, don't offer to pause any. Never pause or change ads while the test runs.

## Start from the request

- When the user shares or uploads an image and asks for new versions, answer anything else they asked first, then plan the versions from that image, as in "Photo first". A question about what kind of images work, such as which get people to message them, is about performance: read the account's results as in "Read and rank image ads" before any web or memory search or generating.

- When the user asks for a new ad image without sharing one, ask for a product photo and, in the same question, offer to start from the image of one of their past ads that performed well. When the user picks a past ad, choose the seed from the strongest performer, as in "Choose the seed". When the user asks for versions of an ad they named, that ad's image is the seed; don't ask for a photo unless they said to use only their own photos.

- When the user asks in one request to analyze their ads and make new versions, without naming the ad or sharing a photo, rank first and let the user choose:
  - Say what you will read: the account, the last 30 days unless the user named a period, and single-image ads only. Rank as in "Read and rank image ads" and show the ranking.
  - Recommend a seed as in "Choose the seed", with the plan: how many versions, three unless the user said, and their kind, open-ended styles or the change the user asked for.
  - Offer the choices with `muse.create_options`, each carrying its plan: new versions of the top ad with how many, improving the weakest ad, or starting from the user's own photo.

<!-- ads-creative-versions-card-only:start -->
- Read the [creative versions card](creative-versions-card.md) before you rank or show versions, and show rankings and versions as its page, also when this conversation never ranked ads or the images come back in a later turn. Rank in the chat only when the card says to: a group with more single-image ads than the page shows, or a page the renderer could not make.

- When the user asks for versions of their best or winning ad without naming it or an audience group, find it by ranking and recommend the `top_ad` the card returns as the seed. When rendering the group's ranking returns no `top_ad`, say no image ad has enough delivery to call one the best, ask which ad to start from or for a product photo.

- With the card's page, name the ads in the choices above exactly as the card returns them: offer new versions of `top_ad` only when it is set and improving `weakest_ad` only when it is set, along with the own-photo choice. When both are null, don't name a best ad: ask which ad to start from.

- When you rank a group in the chat instead, because it has more single-image ads than the page shows or the page could not be made, no `top_ad` or `weakest_ad` comes back. Recommend the seed and name the choices from that chat ranking, as in "Read and rank image ads": the same goal group, ranking measure and delivery limits, calling an ad the best or the weakest only when at least two ads in the group have enough delivery. A page that could not be made doesn't mean no ad has enough delivery. Still generate nothing until the user picks.
<!-- ads-creative-versions-card-only:end -->

- When the user wants to refresh an ad in a running campaign without sharing its image, rank its image ads to choose the seed.

- When the user asks how a campaign or ad is performing, or which did best or worst, read its results as in "Read and rank image ads".

<!-- ads-creative-versions-card-off-only:start -->
- Then offer: for a strong performer, more versions of it to test; for a weak one, say how its CTR and cost per result compare with the rest of its group, and offer to try new creative.
<!-- ads-creative-versions-card-off-only:end -->

<!-- ads-creative-versions-card-only:start -->
- When that answer shows the ranking as the card's page, end it as the card describes, with no options, without offering versions or new creative. Still name in the chat a video or carousel ad that best answers the question, as "Read and rank image ads" describes.
<!-- ads-creative-versions-card-only:end -->

<!-- ads-creative-versions-card-off-only:start -->
- When the user asks which ads to improve without naming an audience group, improve the weakest image ad that has enough delivery. List the others with their counts. When no image ad qualifies, say so and generate nothing; offer versions of a product photo or of the best image ad instead.
<!-- ads-creative-versions-card-off-only:end -->

<!-- ads-creative-versions-card-only:start -->
- When the user asks which ads to improve without naming an audience group, rank as in "Read and rank image ads", show the ranking as the card's page, and recommend improving its `weakest_ad`, offered as a choice. When rendering the group's ranking returns no `weakest_ad`, say there are too few image ads with enough delivery to call one weak, and ask which ad to start from or for a product photo.
<!-- ads-creative-versions-card-only:end -->

- Offer versions unprompted when an active ad has run on one image for weeks, except in a reply that only answers how ads perform with the card's page. Drop it if the user declines.

- When the user has been looking at Ad Library or competitor ads, use those ads only as ideas, and say they are running elsewhere but not proven for this advertiser. The seed is still the advertiser's own image.

## Read and rank image ads

- Read results at the level the user asks about: amount spent, impressions, CTR, results and cost per result, or purchase ROAS for purchase results, as in "Tool steps".

- Read `optimization_goal` and `attribution_setting` from the ad sets, since only ad sets carry them. A campaign carries only its `objective`, which can cover ad sets with different goals.

- Use one date range for everything you compare, the last 30 days unless the user names a period. When the user asks about past performance, include paused and completed campaigns, and say which ones ran for only part of the period.

- When the request is about how ads do with one audience group, such as an age range or a gender, also read the eligible ads' results with that breakdown and compare each ad's results in the group with its overall results, by the same measure you rank by, and say what you compared. When the user only asks how ads do with that group, that comparison is the answer: end the reply as for any question about how ads perform, above. When they ask for new versions or to improve ads, choose the seed, and the ads the choices name, from these group results rather than the overall ranking:
  - To improve how ads do with that group, recommend the ad that does clearly worse with that group than overall.
  - For versions of the ad that does best with that group, recommend the ad with the best results in the group among those with enough delivery in it.
  - When they asked for versions without saying which ad, offer both as the two routes in "Choose the seed". When the group's results don't show a clear choice, such as when too few ads have enough delivery in it, say so instead of naming one, and ask which ad to start from or for a product photo.

- When the user asks about image ads, rank only single-image ads; leave out video and carousel ads and say so, and never name one as the answer or as the ad to scale, improve or use as the seed. When no image ad has enough delivery to judge, say so.

- When the user asks about their ads without limiting it to image ads, and the ad that best answers the question is a video or carousel ad, name it as the answer, say it has no image to make versions from, and ask for a product photo. Offer the best image ad as a separate choice.

- Group before ranking: compare only entities whose ad sets share an `optimization_goal`, so their results count the same action, such as conversions, leads, link clicks, ThruPlays or conversations. Name each group by its performance goal. When the ad sets of one campaign optimize for different results, compare at the ad set or ad level instead.

- Within a group, rank by cost per result, lower is better, or by purchase ROAS, higher is better. Only when the group's results aren't tracked at all, such as when no conversion event is set up, rank that group by CTR, judge enough delivery by impressions alone, and say that cost per result was not available. Too few results, including zero, is a measured result, not an untracked one: leave those ads out as below, and never rank them by CTR or call one weak.

- Leave out entities with under 1,000 impressions or fewer than 10 results. List them separately with their counts, never call one of them the best or the worst, and never recommend acting on one, to scale, to improve or as the seed.

- Show spend next to each ranked entity. When the best cost per result comes from a small share of the group's spend, say so.

- When only one entity in a group is left to judge, give its numbers without calling it the best or the worst, and don't draw a conclusion about what kind of image works; say there is too little data to say.

- Rank within each group only. When the user asks for one overall best, explain that the groups count different actions and give the worst and best of each group.

- Compare amounts only within one currency, and keep ad accounts with different currencies apart. When ad sets in a group use different `attribution_setting` values, say that their results are counted differently.

- When you rank in the chat, keep the same scope: say the period, the goal group, what you ranked by, the attribution, how many single-image ads you compared and how many were not ranked. Never leave out an eligible ad to fit. When the group is too long to list, give the top five and bottom five ranked ads with their numbers, say how many more were ranked, and offer to narrow the ranking to a campaign or ad set.

## Choose the seed

- Never generate an image whose subject is a weapon, drugs, tobacco or vapes, alcohol, gambling or violence, even when the user asks for it, and don't change it into a milder version on your own. Say that ads with that content can't be made here and offer a different change to the same seed.

- Before generating, check whether generation is available for what the ad promotes, as "When generation isn't available" in [creative generation](campaign-creative-generation.md) explains. When it isn't, generate nothing. Say generated creative isn't available for this ad, and that this isn't Meta banning the ad. Offer to test the advertiser's own images or wording instead.

- Photo first: the user's own photos come before past ads. When the user has shared an image in this conversation, it is the seed for every version, even when they say it is from a running campaign, call it "this ad", or it looks like one of their past ads. An image the user picked, such as a past ad or an earlier version, is also the seed for every version. When they share several without saying which to use, recommend one, grounded in the ranking when they asked what works, and ask.

- An explicit change to a shared photo is made with `creative generate-image` from the local file, as in "Generate", without saving the photo to Ads. Open-ended versions from `ads_creative_create_image_variations` need the photo saved to the account's image library: end the plan by asking to save it there, and use the saved image as the seed.

- When the user declines or wants to keep the photo local, make the versions with `creative generate-image` from the local file: one distinct direction per version, such as light, setting or composition, keeping the product and its text. Name each by its direction.

- When the user says to use only their photos and hasn't shared one, ask for it, don't offer a past ad instead, and generate nothing until they share one. Never replace the user's photo with a past ad's image or hash, and read the account's results only to answer what the user asked, not to pick another seed.

- Otherwise rank the account's ads as in "Read and rank image ads", at the ad level. Pick a past ad whose image clearly shows the same product or product category the new images are for, and look at its preview to confirm the product is clearly visible, as in "Tool steps".

- When the user gave no direction, offer both routes, scale the strongest performer or improve an ad that underperforms, as options. When the user gave a direction, pick the seed that fits it.

- Name the seed ad and why you chose it, with its numbers, the time window and that they come from the advertiser's own ads. Say when the seed ad or its campaign is paused or has ended.

- The seed is the image of the ad you named. When that ad has no image of its own, such as a video ad, or no past ad fits, say so and ask for a product photo, and do not generate. Never substitute another image from the image library or a video thumbnail, never describe versions as based on an ad whose image they do not come from, and never generate the product from scratch.

## Plan the versions

- The image tool picks each version's direction itself, so plan the request rather than the angles. Three images usually give one refinement of the seed ("Refined original look"), one recently popular style ("Popular image styles") and one style with high click rates across ads ("High CTR styles"), or, for ads whose goal is sales, conversions or app installs, one with high return on ad spend ("High return on ad spend"). Describe the versions from the groups that come back, not from this plan, and name their kinds only after the images return.

- Make as many versions as the user asks for, up to four, one when they ask for an ad image. When the user asks for more than four, make four and say that four is the most per round. Otherwise make three.

- Keep the product, its packaging and logo, the brand colors and the seed's on-image text in every version, except what the user explicitly asks to change. Never add a claim the owner hasn't confirmed, such as reply times, delivery or limited availability, to an image, caption or ad text.

## Generate

- Choose the tool from the user's current image request as a whole: the message that started it and every message since, including a change they asked for before you asked about the account, the seed or their photo. A tap such as `Use my own photo`, a seed pick or a shared photo keeps that change; don't ask them to repeat it. A later explicit change still overrides earlier variation rounds.

- Pick the tool by the request, also when earlier rounds used the variations tool or the seed is a past ad:
  - `creative generate-image` for an explicit instruction, which is anything the user says the image should show or change, such as a scene or setting, a season or occasion such as holiday decor, people, objects, colors, background or wording, and whenever the variations tool isn't available for this account or the user wants their photo kept local
  - `ads_creative_create_image_variations` only for an open-ended request, such as "make me versions" or "try different styles", or a mood word with nothing to show

- For an open-ended request, call `ads_creative_create_image_variations` once per round, plus the one top-up call below, as in "Tool steps".

- The tool's own direction for each image takes priority over `prompt_text`. After generating, say which images show the user's direction and which do not, without explaining why.

- `ads_creative_create_image_variations` keeps the seed's on-image text, and some of its directions add short text, such as callouts or chat bubbles, which can say things the ad never said; check it in review. It is not built to place wording the user dictates. When the user wants specific new on-image text, treat it as an explicit change, or offer to put the wording in the ad's headline or primary text.

- Open and show the saved image files rather than the preview URLs. When a version's file couldn't be saved, don't show or link it: treat it as a version that didn't come back.

- Each image carries its group heading in `collection_metadata`, a `recipe_key`, and an explanation title and bullets in English. Name each version by its explanation title and restate the explanation in the user's language. Call each version by its name, and leave image hashes, job IDs, creative IDs and the `recipe_key` out of the reply.

- Until `ads_get_async_result` returns the images, say they are being made; don't say they are ready or saved. When you start the job, tell the user the images usually take about a minute and at most about two and a half minutes. If they aren't back after two and a half minutes, say they are taking longer than usual and keep checking.

- Show exactly as many images as you requested in `num_images`, and say that same number in your reply.
  - When fewer pass, because screening withheld one, a draw failed or you dropped one in review, make the one top-up call for the shortfall and review the new images the same way. When it returns nothing, say you tried once more and no extra version came back.
  - If the count is still short, show what passed, say how many of the versions made passed review, counting every version you show, and offer another round.
  - When the job fails or doesn't complete, say so, and never show other images as its result.

- When the variations call rejects the seed image, do not try other IDs as the seed. Say why, and ask for a product photo. When it says the tool isn't available for this account, don't call it again in this conversation.

- For an explicit change, make the image with `creative generate-image` from the seed: a shared image, an earlier version or a past ad's image. When a past ad's image can't be downloaded, say so and ask the user to share the image file. Make one image per instruction unless the user names a number, up to four. When that call fails, say so and ask how to go on; don't try another seed or switch to `ads_creative_create_image_variations`. Use these tools rather than `media.generate_image` for ad images, since they start from the seed and keep its product, logo and text.

## Review and explain

- Open every image and compare it with the seed before showing it. Beyond the change the user asked for, drop an image that has, as [creative generation](campaign-creative-generation.md) also requires:
  - a changed product, packaging, logo or brand colors
  - changed, misspelled, incomplete or garbled text
  - a price, offer or claim not in the owner's photo or in the ad's text, or objects or scenes that state a fact the owner didn't give, such as evidence, awards, certifications or results
  - a warped product, distorted face, hands or body, or other visible artifacts
  - a recognizable public figure or celebrity, or another brand's logo or character
  - weapons, drugs or violence the seed didn't show, even when the user asked for it

- People carried over from the owner's seed image are fine, as long as the version doesn't put them in a new situation. Never show a dropped image with a caveat. When every image fails, regenerate once, and say so if the new images fail too. When an image can't be opened, say plainly that you couldn't check it, and don't call it ready to use.

- Write each version's reason after seeing the image: its group, what changed, and what it rests on. Describe only what you can see changed, without saying which elements stayed the same. A refinement rests on the seed, and a version from `creative generate-image` rests on the user's instruction. "Popular image styles", "High CTR styles" and "High return on ad spend" rest on recent results across ads on Meta, not on this account; say so, and describe them as patterns from other ads rather than this account's results or a promised lift.

- End each reason with what the test would show: the version's idea as a question the test answers, such as whether a real-life moment lowers cost per result against the current ad, rather than a promised lift.

- When the explanation disagrees with the image, describe what the image actually shows and do not repeat the conflicting claim.

- Cite the account's numbers only for the seed choice, the one analysis that went into the generation request. Keep the reasons consistent with each other and with what you said earlier in the conversation. Never say a version targets a goal, audience or finding unless `prompt_text` or the user's instruction carried it.

<!-- ads-creative-versions-card-off-only:start -->
- Show each version as its name, group heading and reason, followed by its image. A version from `creative generate-image` has no group heading; name it by the change the user asked for.
<!-- ads-creative-versions-card-off-only:end -->

<!-- ads-creative-versions-card-only:start -->
- Show the versions that passed review as the [creative versions card](creative-versions-card.md) describes, then offer with `muse.create_options` to download them, make more with this round's number, try a different style, or stay closer to the original ad.
<!-- ads-creative-versions-card-only:end -->

- When the user asked for a change and no version shows it, including versions from the variations tool, don't present them as the requested versions. Make it right away with `creative generate-image` from the same seed and show those. Say if they still don't show it.

- When at least one version shows the user's direction, end by recommending which versions to test, against the current ad when you have read it, otherwise against each other: the "Popular image styles" version and the "High CTR styles" or "High return on ad spend" version, told apart by their `collection_metadata` headings, not their names, and why, without calling any version better.

- When the user names versions to keep, that is accepting them. When the user picks a version or says they like it, offer to save it to the account's image library.
  - After saving a version made with `creative generate-image`, say it is saved to the image library and not added to any ad.
  - A version from `ads_creative_create_image_variations` is already saved for use in ads: say it is saved and ready to use in an ad but won't show in Media Library, show its preview, and don't upload it again.

## Build the test ads

- For a new campaign, follow [Advertising Campaigns](/opt/muse/skills/advertising-campaigns/SKILL.md) for the structure, budget and approval, and put all test versions in the same ad set.

- Create one creative and one ad per version from its saved image, with the AI-use choice that covers that ad, as in "Tool steps".

- Each new creative keeps the seed ad's destination. When the seed's ad set has a Messenger, WhatsApp or Instagram Direct destination, use that channel's button and link from [message ads](campaign-execution.md#message-ads) and don't ask for a website link. Otherwise use the seed creative's website link; when it has none, ask for the link in the message that lists the ads. A link the user sends answers that question and is not agreement to create the ads: create them only once the user agrees, as in "Create ads".

- "Put it live" means create the ad in the seed ad's ad set and turn it on, since ads are created paused. Before turning it on, check the seed ad set's status and end time:
  - running and not past its end time: state the daily budget the ad will spend from, as [write operations](writes.md) describes
  - the ad set or its campaign paused: say the new ad won't deliver until that ad set or campaign is turned on
  - past its end time: say the new ad won't deliver until the ad set's schedule is extended

- Once the ad is live, offer a test against the current ad and ask.

## Run the test

- Before creating the test, check that the current ad is not already in a test that overlaps the dates. When it is, say so and offer to start after that test ends. A running test doesn't block putting a new ad live outside a test: say the new ad may affect the running test's results, and go ahead.

- Check that the ads are eligible for an A/B test, as in "Tool steps". Keep to an A/B test of the creative, and offer a Lift study only when the user asks whether the ads cause sales.

- Test the "Popular image styles" version and the "High CTR styles" or "High return on ad spend" version against the current ad, telling each version's group by its `collection_metadata` heading, not its name. Also test any version made from the user's instruction. Add refinements only when the user wants them, and say that small changes need more budget or time to show a difference.

- Set up the test with the current ad as the control and each tested version in the same ad set. Leave the primary metric as cost per result. The earliest start is tomorrow, and the test runs two weeks unless the user names dates.

- When every ad in the test already exists, run the eligibility check before you list the test for the user's agreement. When the test needs new ads, list it as depending on that check: once the user agrees, create the new ads paused, then run the check before creating the test. Never call a test ready or create it before the check passes. When it fails, leave the new ads paused, say plainly that the test can't run with them and why, and ask before changing anything else.

- When you list the test's cells, dates and share of the budget, include that the test uses a share of the budget, 20% of a lifetime budget by default, so the rest keeps running on the current ads, and that a small budget may end without a clear winner.

- A test cannot use a cost cap bid strategy. Say so and offer the closest option instead of retrying.

## Read the result and learn

- Find the test the user names by title, date or ad, and read it, as in "Tool steps".

- While the test is running, say when it ends and do not call a winner. When the user wants to stop early, end it in a way that keeps the results.

- Give each version's numbers over the test's own measurement window.

- Name the winning version only when `has_winner` is true, with its confidence against the test's threshold. When there is no winner, say so and give each version's numbers, but never call one the better ad or a high performer; suggest a next step such as a longer or bigger test or a new round.

- Read the result against the question each version was made to answer, such as whether a real-life moment lowered cost per result.

- Offer the winning version as the seed for the next round of versions.

## Tool steps

### Ranking reads

- Read results with `ads_get_ad_entities`, building the fields from the tool's schema, with `date_preset` `last_30d` for the last 30 days and `level=adset` for `optimization_goal` and `attribution_setting`. Read every page of results, keeping the query inputs identical across pages. Do not use `ads_insights_performance_trend` for this ranking.

- Find single-image ads by reading each ad's creative with `ads_get_creatives` and keeping the ones with an `image_hash`.

### Seed reads and uploads

- For a past ad, read at `level=ad`, take its `creative_id` from that read, read its creative with `ads_get_creatives`, and render it with `ads_get_ad_preview`.

- Save a shared photo with `ads_creative_upload_media`; the returned image hash is the seed.

- To use a past ad's image with `creative generate-image`, download it with `curl -fsSL` into a working folder, never `{files_dir}`, which holds only files the user should see, such as `mkdir -p {writable_workspace}/.ads-seeds && curl -fsSL -o {writable_workspace}/.ads-seeds/<ad_id>.jpg '<url>'`, from the `image_url` that `ads_get_creatives` returned for the seed, or from the `url` that `ads_get_ad_images` returns for the seed's `image_hash` when the creative has none, and use that file.

### Image tool calls

- Give `ads_creative_create_image_variations` the seed's image hash, the seed's `ad_id` when the seed is a past ad so its ad text shapes the images, the number of versions as `num_images`, and `--output-dir {files_dir}`.

- Put in `prompt_text` only a direction the user gave for every version, such as a style, mood or audience feel, under 300 characters, never an object, scene, color or wording to add or change. Leave out the product, logo, brand colors and on-image text, which the tool already keeps. Never describe separate versions in it, because every image gets the same text.

- Make the top-up call with the same seed, `ad_id` and `prompt_text`, and `num_images` set to the shortfall.

- Collect the images with `ads_get_async_result` and `--output-dir {files_dir}`. That saves each image and returns its `local_path` in `materialized_images`, matched by `variation_id`. When an entry has no `local_path`, download that variation's `image_url` with `curl -fsSL -o {files_dir}/<version-name>-<variation_id>.jpg '<image_url>'`, so a later round never overwrites it, and use that file. When that download fails, the version's file couldn't be saved.

- Give `creative generate-image` the placement, the user's instruction verbatim as one `--prompt`, and the elements to keep as separate `--prompt` values. Add `--source-image` with the local path of the seed image: the shared image, an earlier version or the past ad's downloaded image.

### Ad creation calls

- Save a version made with `creative generate-image` with `ads_creative_upload_media`, before creating its ad if it isn't saved yet. Use a saved image hash for every version: the hash returned when it was saved, or the version's own hash from `ads_creative_create_image_variations`.

- Create one creative per version with `ads_create_creative`, setting `self_ai_disclosure` from the choice that covers that ad, `OPT_IN` for "Yes, disclose AI use" and `OPT_OUT` for "No AI use", then one ad per creative with `ads_create_ad`.

- Turn a created ad on with `ads_activate_entity`. Before activating, read the seed ad set's `effective_status` and `end_time`: it is running when the status is `ACTIVE` and the end time hasn't passed, and paused when the status is `PAUSED` or `CAMPAIGN_PAUSED`.

### Test calls

- Check for an overlapping test with `ads_experiment_list_tests`, passing the current ad as `ad_entity_id`.

- Check eligibility with `ads_experiment_check_eligibility`, passing the IDs of the current ad and the new ads; without IDs the tool skips the A/B check. For new ads, call it only after they are created, never with missing or placeholder IDs.

- Create the test with `ads_experiment_abtest_create_test`: one cell per tested version plus the current ad as the control, each with one ad ID from the same ad set, up to seven cells. Send start and end dates as YYYY-MM-DD, never Unix timestamps.

- Find a test the user names with `ads_experiment_list_tests`, then read it with `ads_experiment_abtest_get_test`.

- Stop a test early with `ads_experiment_abtest_update_test` and `end_test_now`, which keeps the results, never `cancel`.

- Read each version's numbers with `ads_get_ad_entities` at `level=ad` for the cells' ad IDs over the test's `metrics_window_start` to `metrics_window_end`.

- Pause ads with `ads_update_entity`.
