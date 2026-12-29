# Choose a Meta Ads read

- This guide covers reads. Writes, and what each one destroys, are in [write operations](writes.md).

- The names here are an intent map, not a promise of availability. Confirm each in the conversation's discovery result and establish that the object belongs to Meta Ads, both as the [connector doc](../CONNECTOR.md) describes.

- For a named catalog or feed whose owner is unclear, resolve its parent objects, then look for one exact match with the matching list or read tool below.

## Avoid the common failures

- Three mistakes cause most failures:
  - analysis levels are tool-specific, and an unsupported value may be rejected, remapped or return no usable rows, so an empty analysis never proves the account has no data
  - a rejected argument fails the call, so it is never evidence the advertiser has no such thing
  - a guessed ID does not error but returns another object's data under the user's question

- Ads Intelligence (`ads_intelligence`, when live discovery lists it) can help diagnose the advertiser's question. Use it when the extra diagnosis is worth asking for because each call may need the advertiser's approval. Treat its figures and explanations as leads: check them against account data you retrieved yourself, and look into gaps or contradictions.

## Product concepts and how-to questions

- For a Meta Ads concept, setup step, specification or how-to, call `ads_get_help_article` first and ground the answer in it, never in memory, a browser search or an account query. A pure definition such as "what does lifetime budget mean?" needs no account discovery, and policy questions follow [policy retrieval](policy.md).

## Performance and diagnosis

- Pick the tool by intent, leading with the one that most directly answers:
  - a standard delivery readout, or a comparison or ranking of accounts, campaigns, ad sets or ads, uses `ads_get_ad_entities` at the level the question named
  - why a metric moved over time, including a drop or rise called sudden, or a trend of cost per result, CPC, CPM, CTR, conversion rate or ROAS, uses `ads_insights_performance_trend`
  - a request to visualize, chart or graph ad performance, including comparing ads, uses `ads_insights_performance_trend` and its report card, as [charts](charts.md) describes
  - for a named campaign's overall performance over a recent period (for example, “How did the [name] campaign perform over the last month?” or “How is my largest spending campaign performing?”), include the campaign-scoped ad-set trend card alongside the campaign readout, as described below
  - whether the account has detected anomalies, without one named metric's movement, uses `ads_insights_anomaly_signal`
  - auction competitiveness, quality or bid ranking, under-delivery or audience overlap uses `ads_insights_auction_ranking_benchmarks`
  - comparison with similar advertisers or the industry uses `ads_insights_industry_benchmark`
  - which objective or optimization goal fits the business and funnel uses `ads_insights_advertiser_context`
  - what budget a campaign that does not exist yet would need, and its cost per result, uses `meta-ads-cli estimate-budget`, as [campaign budget](campaign-budget.md) describes
  - whether budget or bid settings cap delivery, or where there is room to scale, uses `ads_insights_budget_scaling_analysis`
  - whether the budget structure costs efficiency, such as too many ad sets, uses `ads_insights_budget_liquidity_analysis`
  - what a different budget would produce uses `ads_insights_budget_allocation_simulation`
  - the account's Opportunity Score and its recommendations use `ads_get_opportunity_score`
  - recent changes, edit history or who changed what and when uses `ads_account_get_activity_logs`
  - account or delivery errors, or why an ad is not running, use `ads_get_errors`
  - which fields, breakdowns or filter operators can be queried uses `ads_get_field_context`
  - defining a metric or its formula uses `ads_get_metric_definition`

- `ads_insights_industry_benchmark` compares delivered ad sets with their peers. Omit `entity_ids` for the whole account or pass campaign or ad-set IDs, because ad IDs return nothing, and never use it to size a launch, because peer comparison needs live delivery.

### Make the specialized read the first call

- Follow [Named campaign performance](../CONNECTOR.md#named-campaign-performance) for the campaign readout and its ad-set trend card. The general first-call and stop rules below apply to other requests.

- For other requests, when one intent above matches, call that tool before any general one. An `ad_account_id` or object ID in the user's request can go straight into the call when the schema accepts it, so never make account, entity, field-context, Opportunity Score, anomaly, trend or scaling reads a prerequisite for gathering context.

- A trend for a whole account calls `ads_insights_performance_trend` with `ad_account_id` and without `entity_ids`, as [Account-wide performance trend](../CONNECTOR.md#account-wide-performance-trend) describes. An entity ID filters the analysis to that object, so pass one only when it matches the object the question is about.

- The specialized tools are not interchangeable. "Why did this fall over time" is a trend even when the user says "suddenly", "any anomalies" is the anomaly signal, "what would another budget produce" is allocation simulation, current caps are scaling analysis, and fragmented budgets or consolidation are liquidity analysis.

- When the specialized read fully answers the request and further diagnosis would not help, stop and answer. When an anomaly check succeeds, add a trend read only if the advertiser also asked why a named metric moved.

- A concise or synthetic-looking result is no reason to enrich it with more reads. A failed neighboring tool does not show that the specialized capability is unavailable.

### Analysis levels

- Insights tools take `analysis_level` with upper-case, tool-specific values, while `ads_get_ad_entities` takes lower-case `level`, and some insights tools have no level at all. Never carry a value between the two families, omit an undeclared level, and make one call per level.

- A plain account KPI or delivery readout uses `ads_get_ad_entities` at `level=ad_account` for the requested window. An empty analysis is not an account-wide no-data result, so read the exact window through `ads_get_ad_entities` before calling anything absent, and when a metric is not defined at a level, read one level down and label the narrower scope.

- Budget tools are stage-specific. Estimation prices an uncreated proposal, allocation simulation models an existing campaign, scaling analysis checks delivery caps and liquidity analysis checks fragmentation, and simulations are labeled as forecasts at their assumed budget.

### Read `ads_get_ad_entities`

- Choose `ad_account` for an overall view, `campaign` to compare campaigns, and `adset` or `ad` to drill in, answering at the exact level the user named. Request only the fields the question needs.

- Fetch only the rows the answer will show. When more qualify than a reply can present, about 20, pass `sort` on the metric the question turns on, such as `amount_spent_descending`, with a `limit` near what you will show, say how many you showed and that more exist, and fetch the rest, with `limit` up to 1000, only when asked.

- A plural request still gets more than one object unless you say only one qualifies.

- Keep the user's window shape. Use a matching `date_preset` so the server owns inclusivity and the account timezone, `time_range` for explicit dates or a missing preset, and the schema's native comparison or one query per period for comparisons.

- For all time or lifetime, use `maximum`, never `data_maximum`, which can pair results with spend that is no longer retained and report a spend and cost per result of zero.

- Status words are query scope, not fields to show. For "running", "live", "still on" or "active" in the sense of delivering now, call `ads_get_field_context` for `delivery` and pass its filter on every applicable read, currently `"filtering":[{"field":"delivery","operator":"IN","value":["active"]}]`, because requesting the field alone filters nothing. `effective_status` stays `ACTIVE` after a schedule ends, so use its filter only to exclude paused objects.

- Delivery status being `active` means set to deliver, not spending; out-of-budget ad sets and ads the campaign budget has stopped funding still read `active`. When the user asks what's running, live, active or spending without a period, also request today's `amount_spent`. Call an ad running only if it spent today, not anywhere in the 28-day default, and describe the rest as set to deliver with no spend today. If the account's day has barely started, you may also check yesterday, but report it as yesterday's spend, not as delivery now.

- State which day the spend covers. Follow-ups keep the same ads until the user changes them, but not the day: the trend tool takes no date, so label any trend with the period it actually shows. If the user wants a trend over time for that day, say the trend card can't produce it and give that day's figures, rather than presenting the parent's or a longer trend as that day. To chart that day's figures across ads, such as spend by ad, use `render-chart` as charts.md describes.

- For "how are they doing", give the spending ads' results for a stated recent period, and say only what you read for the others: no spend today if today is all you read, or no spend in that period only if you read that period for them.

- Whenever you read how campaigns or ad sets are doing, for a review, report, improvement or health question, also make a separate read of their spend today, as described above, and don't send budget into or suggest tuning one that didn't spend today, except to restore an unwanted stop, or to relaunch a planned one when the advertiser says they want delivery to continue, as [performance analysis](/opt/muse/skills/advertising-campaigns/references/analysis.md) describes; a campaign you created in this conversation that hasn't launched yet follows [campaign handoff](campaign-handoff.md) instead. Keep the results read unfiltered so campaigns that have stopped still show their results. When one isn't delivering, look for the reason in its own data: an ad set's `end_time` or a campaign's or ad set's `stop_time` in the past, since `effective_status` stays `ACTIVE` after a schedule ends; errors from `ads_get_errors` with `entity_ids` scoped to its own ads; a budget that has run out or a campaign budget that has stopped funding it; or a paused status.

- For a question about how to improve, an audit or health check, or why something performed as it did, including which campaign is doing better and why, make the targeted follow-up read that [performance analysis](/opt/muse/skills/advertising-campaigns/references/analysis.md) describes when the results show a problem but not its cause, choosing it by the bottleneck you suspect: a breakdown such as placement, age, platform or region when a segment may explain it, `ads_insights_industry_benchmark` to judge a cost or rate against peers, `ads_insights_budget_scaling_analysis` or `ads_insights_budget_liquidity_analysis` when budget caps or fragmentation may be the cause, or `ads_insights_advertiser_context` when the objective may not fit the goal. Breakdowns still serve a user who asks why something happened or wants a segment view, and report a finding only if it changes the advice.

- Call `ads_get_field_context`, which takes only `field_names`, when unsure a field exists at the level, or after `additional_info` reports one unsupported. Never invent a name, and in `filtering`, every `value` is an array even for one value.

- Conversion metrics differ by level. `conversions` is not an account-level field, and `cost_per_result` disappears at `ad_account` once the account has several result types, so keep `cost_per_conversion` for an account-scope conversion cost when actions such as contact, schedule or subscribe are the goal, and never swap one for the other silently.

- For an account overview or performance report, as well as an account-wide cost per result, also query at `campaign`, since the account total doesn't give results by type. If the advertiser asked for an account-level figure the account read doesn't return, say in one plain line that the account total isn't available, then give the `campaign` figures labeled as campaign figures, never as the account total; in a general report or overview, leave the missing account-level figure unmentioned. When a campaign's `results` is empty, read the metric for its objective and its cost, such as leads and cost per lead for a leads campaign, purchases for sales or messaging conversations for messaging, and mention a metric that's still missing only when the question depends on it. Group rows by their returned result type, compare only within a group, and when the `campaign` rows don't add up to the account total, say why if the data shows it. `results` is the objective's outcome for an object, never an alias for every conversion metric.

- `ads_get_errors` takes `entity_ids`, not `ad_account_id`, so pass an account ID as a string inside `entity_ids`.

- For a question about how to improve, a health check or an audit, also read the account's errors with `ads_get_errors`, even when the question doesn't mention errors, and say there are none only if that read succeeded. For an account-wide question, errors on every campaign marked active count, not only the campaigns the answer focuses on, and a campaign's name or launch date doesn't make an active campaign old; errors on paused campaigns can get one line or be left out. For a question about one campaign or ad set, count that object's own errors, including its ads'.

- Report every error type the read returned, grouped by type rather than by ad, such as how many ads have a carousel with more images than call-to-action buttons, and give each type its fix, including warnings such as a pending partnership approval and, for an account-wide question, types outside the campaign you're discussing; for a question about one campaign or ad set, other campaigns' errors get at most one line, and only when one blocks delivery. A count without the type and its fix isn't enough. Say which types stop delivery and which are only warnings, and put blocking types ahead of any optimization, presented as [performance analysis](/opt/muse/skills/advertising-campaigns/references/analysis.md) describes for a campaign or ad set that has stopped or is held back.

### Read the Opportunity Score

- The score says how closely the account follows Meta's recommended setup, never how its ads are doing. A 100 or no open recommendations doesn't make an account healthy, so answer a health or improvement question from delivery and results, and check that something is delivering before calling anything healthy. When nothing is delivering, a 100 usually means there's nothing running for Meta to make recommendations on, not that the advertiser adopted them or that the setup is optimized, so don't offer it as good news or as a reason for anything; if the advertiser asks, give the score with that explanation.

- Open a performance answer with what the results show, not the score, and mention the score only when the advertiser asks for it; then give it first, in one clause as the bare number "out of 100" (never `74/100`, `74%` or `74 points`), say what it measures, and keep any recommendations to the rules in the next bullets rather than ranking them by points. The score is account-level only, so never call it a campaign's, ad set's or ad's.

- For a question about how to improve, a health check or an audit, also read Meta's recommendations with `ads_get_opportunity_score`, even when the advertiser doesn't ask about the score. When one fixes a problem the diagnosis found, include it among your ranked fixes rather than as a separate list, say Meta suggests it, and give its benefit and apply link as the bullets below describe, without mentioning the score unless asked; leave out any that don't fit.

- Pass on a recommendation only if it fixes a problem the results show. Match its `object_ids` to the objects you read with `ads_get_ad_entities`, name the campaign, ad set or ad it applies to and the result it should improve, and leave out any recommendation that doesn't connect to the problem or the question.

- Take the benefit from `lift_estimate` and the change from `recommendation_content.body`, using both only as returned and adding no figures of your own, and put the benefit in the advertiser's terms, such as a lower cost per purchase or more leads; when there's no `lift_estimate`, describe the benefit in words. Never offer points as a benefit. Use `opportunity_score_lift` only to order two recommendations that fix the same problem, higher first.

- Offer a recommendation's `url` as the place to apply it, and say that one with a `recommendation_signature` can be applied here under the write rules. When no recommendation fits the problem, answer from the results of the objects that are delivering, as [performance analysis](/opt/muse/skills/advertising-campaigns/references/analysis.md) describes.

## Catalogs and commerce

- Choose the tool by object type and pass whichever ID you hold as `entity_id`, because reading one object returns a one-row page:
  - `ads_catalog_list_catalogs` lists catalogs, with a business ID as `entity_id` or none to list every catalog the viewer can reach, and reads one catalog's settings with its catalog ID
  - `ads_catalog_list_products` lists a catalog's products or a product set's items, or reads one product, by the matching ID
  - `ads_catalog_list_product_sets` lists a catalog's sets, reads one set, or finds the sets containing a product by that product's ID
  - `ads_catalog_list_product_feeds` lists a catalog's feeds or reads one feed's settings and schedule
  - `ads_catalog_get_product_feed_upload_sessions` reads one feed's upload sessions and takes `product_feed_id`, not `entity_id`

<!-- shopify-sma-off-only:start -->
- An ad account can never scope `ads_catalog_list_catalogs`, so never pass it `ad_account_id`, `ad_account_ids` or `business_ids`.
<!-- shopify-sma-off-only:end -->
<!-- shopify-sma-only:start -->
- `ads_catalog_list_catalogs` takes an ad account as its `entity_id`, the same field as a business or catalog ID, and an ad account ID returns the catalogs of that account's business.

- Meta's recommended catalog for an ad account, dataset and website is the `recommended_catalog_id` that `ads_catalog_list_dpa_eligible_catalogs` returns. A product is sold when its `availability` is in stock and its `visibility` is published.
<!-- shopify-sma-only:end -->

- The old readers `ads_catalog_get_catalogs`, `ads_catalog_get_details`, `ads_catalog_get_products`, `ads_catalog_get_product_details`, `ads_catalog_get_product_sets`, `ads_catalog_get_product_set_details`, `ads_catalog_get_product_set_products`, `ads_catalog_get_product_product_sets`, `ads_catalog_get_product_feed_details` and `ads_catalog_search_product` are gone. Calling one returns a successful result saying it was removed, which says nothing about what the product can do, so retry with the matching tool above.

### Product status

- When you list or shortlist catalog products, show the status of each product. If you pass a `fields` list, include `name`, `visibility`, `availability`, `eligibility_status` and `issues`. The tool returns only the fields you request. Pass field names in `fields`, not their values. Show visibility and stock separately.

- A product is not live if `visibility` is `staging` or `hidden`, or if `eligibility_status` is `hidden`. Label the product as hidden. Do not shortlist it for ads.

- An `eligibility_status` value of `hidden_in_shops` applies to Shops. It does not prevent the product from appearing in ads. A `visibility` value of `published` does not by itself confirm stock or ad delivery. Even if the product is in stock, `published` does not tell you which storefront sells it.

- If you request `visibility` and get `null`, the product uses the legacy default. Buyers can see it, and ads can use it, just as with `published`. If you did not request `visibility`, say that visibility is unknown. If `visibility` is `whitelist_only`, label the product as restricted, not live. Ads can use it only if Meta manually approved the item. If `visibility` is `staging` or `hidden`, buyers cannot see the product. If another status has no value and no default applies, say that it is unknown.

- These fields describe only the Meta catalog. Ask the advertiser where customers can buy the product if you need that information. Do not infer which storefronts or retail partners sell it.

### Health, diagnostics and event sources

- Pick among these closely named tools by scope:
  - catalog-wide diagnostics, feed errors or item quality use `ads_catalog_get_diagnostics` for one catalog
  - dynamic ads delivery health or catalog fit for dynamic ads use `ads_catalog_get_dynamic_ads_health` for one catalog
  - a pixel or dataset event source's health uses `ads_catalog_event_source_get_health` for one source under a catalog
  - the event sources attached to a catalog use `ads_catalog_event_source_get` with the catalog ID
  - the catalogs an event source feeds use `ads_catalog_event_source_get_catalogs` with the event source ID

- "Health" alone means `ads_catalog_get_diagnostics`. Use the event-source health tool only for a pixel or dataset question and the dynamic ads tool only when dynamic ads are named.

- The two event-source lookups run in opposite directions, and their names do not say which. Sending a catalog ID as `event_source_id` answers a different question without an error.

- `ads_catalog_event_source_get` labels each connected source with `source_type`, which is `PIXEL`, `APP` or `OFFLINE_CONVERSION_DATA_SET`. The Conversions API enhances a pixel or app source and is never a source type of its own.

### Follow one object to the next

- Reverse lookups take the same `entity_id`, so a product's sets come from `ads_catalog_list_product_sets` with the product ID and a catalog's feeds from `ads_catalog_list_product_feeds` with the catalog ID. Never insert an extra listing between two steps the lookup already joins.

- That never licenses skipping the object the question is about. `entity_id` has no default, so when the advertiser named no catalog and you hold no ID from this conversation, call `ads_catalog_list_catalogs` first and ask which when several come back, because an unresolved ID returns another catalog's data successfully.

- Start from a SKU with `ads_catalog_list_products` using the catalog ID and `filter={"retailer_id":{"eq":"ABC-001"}}`, then use the returned numeric `product_id`. Do both steps rather than handing the user the lookup.

### Products and their variants

- To see what the catalog sells or which options a product has, use `ads_catalog_list_products`. Use the default `items` view. Request `name`, `retailer_product_group_id` and the [product status](#product-status) fields. For options, request only the fields you need from this list: `color`, `size`, `material`, `pattern` and `gender`. The default fields do not include the group ID or the option fields. Without them, variants of one product can look like duplicate rows.

- Items with the same `retailer_product_group_id` are variants of one product. Name the product once. List each variant by the options that differ. Show the [status](#product-status) of each variant.

- To count products, use the `product_groups` view. In this view, `page_info.total_count` counts product groups and items with no group. To count variants, use the `items` view. In this view, `page_info.total_count` counts item variants. On large catalogs, the tool reports an estimate. For an exact catalog count, you can count the rows yourself after you read every page in the correct view. This is an exception to the connector rule on reported figures. If you cannot read every page in full, or a page reports `metadata.status` as `partial` or `unavailable`, label the tool's count as approximate. The `product_groups` view returns one variant per product. Use the `items` view to list variants.

- Each page returns up to `limit` items. The default is 20, and the maximum is 100. While `page_info.has_next_page` is true, pass `page_info.after_cursor` as `cursor` to get the next page. If you stop before the last page, say how many products you read and that more remain.

- If the items have neither a group ID nor option values, say that the catalog lists them separately. Do not say that the product has no variants.

<!-- shopify-sma-only:start -->
### Selected product photo

- To save the main photo for one selected product or variant, call `ads_catalog_list_products` with its numeric `product_id` as `entity_id` and `--output-dir {files_dir}`. If the advertiser selected several products, scope the reads to those items.
- For each selected product, use the `local_path` from the `materialized_images` entry with the matching `product_id`. If there is no saved file for a selected item, say which photo is missing and ask the advertiser for it. Use the files returned by the tool rather than fetching `main_image.url` yourself.
<!-- shopify-sma-only:end -->
### Arguments

- The `ads_catalog_list_*` readers take `entity_id` plus `limit` and `cursor`, never `catalog_id`, `product_set_id`, `after_cursor` or `cursor_after`. Pass back the exact returned cursor as `cursor`, because a hand-built or renamed one is rejected.

- `ads_catalog_get_diagnostics`, `ads_catalog_get_data_sources` and `ads_catalog_get_dynamic_ads_health` take `catalog_id`, never `after_cursor` or `cursor_after`, and page only with a `cursor` their schema declares. `ads_catalog_get_product_feed_upload_sessions` takes `product_feed_id`, never `catalog_id`.

- `ads_catalog_get_feed_rules` takes `product_feed_id`, never `feed_id` or `catalog_id`. `ads_catalog_event_source_get` and `ads_catalog_event_source_get_health` take `catalog_id`, and `ads_catalog_event_source_get_catalogs` takes `event_source_id`.

- `filter` is optional on `ads_catalog_list_products`, so omit it to list everything. Filter and field names are per catalog, so use only names the tool's error or the catalog confirms, never guessing `product_type`, `product_feed_id`, `custom_label_0`, `images_fetch_status` or `description`.

- `product_id` is numeric, never a SKU or product name. Passing `MB-001` as `entity_id` is rejected, so resolve the numeric ID with the `retailer_id` filter first.

## Datasets, pixels and signals

- Use the detail tool for one dataset or pixel, never the listing alone:
  - one dataset's setup uses `ads_get_dataset_details`
  - one dataset's event quality uses `ads_get_dataset_quality`
  - one dataset's event volume uses `ads_get_dataset_stats`
  - one pixel's event configuration uses `ads_pixel_event_read`
  - one pixel's parameter setup uses `ads_pixel_parameter_read`
  - an account's custom conversions use `ads_get_customconversions`

- `ads_get_datasets` lists dataset IDs with no quality or stats, so chain to the matching detail tool. It must be scoped with `ad_account_id` or `business_id`, never neither and never `ad_account_ids`.

- The dataset detail, quality and stats tools take `dataset_id`, never `ad_account_id`, and `ads_get_customconversions` takes `ad_account_id`.

- `ads_pixel_event_read` and `ads_pixel_parameter_read` take `items`, a list in which each entry names an `event_rule_id` or `parameter_id`, or a `pixel_id` to list from. To read one pixel, pass one item carrying its `pixel_id`, never a bare `pixel_id` or `ad_account_id` at the top level.

- Create a dataset with `ads_dataset_create`. It is still rolling out, so when it says it is not available yet, say so and offer creating the dataset in [Events Manager](https://business.facebook.com/events_manager2) instead. Event rules on an existing pixel follow the pixel section of [write operations](writes.md). No tool generates a Conversions API token; Conversions API setup and documentation go through `ads_get_help_article`.

<!-- data-connections-only:start -->
- Setting up, monitoring, fixing or improving a dataset or catalog connection follows [data connections](signals-connections.md).

- The domain a dataset's purchase events come from is in `ads_get_dataset_stats` with `aggregation` set to `host`.
<!-- data-connections-only:end -->

## Audiences and Pages

- One Custom Audience's settings, size or source uses `ads_get_custom_audience`, the ad sets using one audience use `ads_get_custom_audience_adsets`, and an account's audience inventory uses `ads_get_ad_account_custom_audiences`. Resolve an audience named by name through the listing, then chain to the detail tool.

- `ads_get_custom_audience` and `ads_get_custom_audience_adsets` take `custom_audience_id` and never accept `ad_account_id`. `ads_get_ad_account_custom_audiences`, `ads_get_ad_account_pages` and `ads_get_ig_accounts` are keyed on `ad_account_id`.

- Use `ads_get_ad_account_pages` for Pages connected to an ad account, `ads_get_pages_for_business` with `business_id` for a business's Pages, and `ads_get_user_pages`, which takes no ID, for the current user's Pages.

- When distinguishing a standalone Page from a portfolio-owned Page, use `ads_get_pages_for_business` for the relevant portfolio. Follow each `next_cursor` as `cursor` until exhausted before drawing a conclusion from an absent Page. A failed or incomplete read leaves ownership unknown. This lookup is unavailable on confidential VMs.

- To check Ads eligibility, use `ads_get_ad_accounts`. The portfolios it returns are limited to those with ad accounts; their absence does not rule out a portfolio without ads.

- `ads_get_ig_media` needs an `ig_account_id` resolved with `ads_get_ig_accounts`, and the `ad_account_id` it also accepts is no substitute. These tools cover paid and ad-linked Instagram content, while organic posts, engagement and account management belong to the [Instagram connector](/opt/hatch/connectors/instagram/CONNECTOR.md).
<!-- meta-ads-ig-boost-only:start -->

- The post for an [Instagram boost](ig-boost.md) comes from `ads_get_ig_media` for an Instagram account `ads_get_ig_accounts` returned for the chosen ad account. This lookup does not need the user's Instagram connector.
<!-- meta-ads-ig-boost-only:end -->

- Resolve a creation-bound interest, location or language with `ads_targeting_search` before an ad-set write, as [targeting](campaign-targeting.md) describes. Free-form names never go into an ad-set write.

## Experiments

- One A/B test's setup, status or results uses `ads_experiment_abtest_get_test`, one lift test uses `ads_experiment_lift_get_test`, an account's experiment inventory uses `ads_experiment_list_tests`, and whether an account can create experiments uses `ads_experiment_check_eligibility`.

- Resolve a test named by title, status, date or objective through the listing, then continue to its detail tool rather than stopping at the list.

## Creatives and media

- An account's creative inventory uses `ads_get_creatives`, the ads using one creative use `ads_get_creative_ads` with `creative_id`, and uploaded images and videos use `ads_get_ad_images` and `ads_get_ad_videos`.

- To read an ad's copy, take its `creative_id` from `ads_get_ad_entities` at `level=ad`, then call `ads_get_creatives` with `creative_ids` and no `fields`, which returns every supported field, with the copy in `body`, `title`, `description` and `link_url`. The tool takes creative IDs, not ad IDs, and has no `object_story_spec` field.

- `ads_get_ad_preview` previews one existing ad from a resolved `ad_id` or `creative_id`. An account-wide preview is not one call, so name the ad being previewed. Follow **Show ad previews** in the [connector guide](../CONNECTOR.md#show-ad-previews) for placement selection, calling and presentation.

<!-- ads-creative-versions-only:start -->
- Ranking which creative works follows [creative versions](creative-versions.md), which ranks ads with `ads_get_ad_entities` within one optimization goal. Creative health or why creative performance changed are performance questions for the insights tools, but numbers only rank ads. Read the creatives as well, because they are one of the few explanations the data can support.
<!-- ads-creative-versions-only:end -->
<!-- ads-creative-versions-off-only:start -->
- Creative health, the best creative or why creative performance changed are performance questions for the insights tools, but numbers only rank ads. Read the creatives as well, because they are one of the few explanations the data can support.
<!-- ads-creative-versions-off-only:end -->

## Public Ad Library

- `ads_library_search` reads Meta's public transparency data, every active ad and historical ads in regulated categories across Facebook, Instagram, Messenger and the Audience Network, for any advertiser rather than the user's account. Use it for competitive research, brand discovery, resolving a brand to a `page_id`, political and issue ad monitoring and public creative examples, never for the user's own creatives, performance or policy questions.

- An active ad proves only that a pattern is in use, never that it works.

- Provide at least one of `search_terms`, `page_ids` or ISO-2 `countries`, and never `ad_account_id`, `ad_reached_countries` or a singular `country`. It returns `estimated_total_count` and up to `limit` records, at most 50, each with `id`, `page_id`, `page_name`, `ad_creative_link_title`, `ad_creation_time`, `ad_delivery_start_time`, `ad_snapshot_url` and `currency`.

- `ad_creative_body` is not exposed, so point the user to `ad_snapshot_url` for the full creative.
