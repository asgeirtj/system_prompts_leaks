# Advertising Campaigns

## Start from the business result

- Identify the business, what's advertised and the result the advertiser needs, such as sales, leads, bookings, messages, visits or awareness. Ask for missing facts about the offering together, and take them from the advertiser or a verified source, not from the business category, an account name or an old campaign.

<!-- meta-ads-ig-boost-only:start -->
- A connected ad account often answers part of the brief already. When the request is about the advertiser's own business or posts, read the account, the identity it advertises as, its recent posts and its past campaign or boost results before recommending anything or asking, so the questions that remain are the ones those reads cannot answer. A recent post can show the offering, the creative and whether promoting it would be the simplest plan, and past results show what has worked. A missing Instagram connection does not block these reads when an ad account is connected.
<!-- meta-ads-ig-boost-only:end -->

- The current request overrides memory. Earlier conversations can supply stable facts, but not an old budget, objective, destination, offer, URL, season, asset, ID or delivery state, and a carried choice is a default, not permission to spend.
<!-- shopify-sma-only:start -->
- An ad for an online store can mean two things. It can be a banner on the store's site or a paid social ad that links to the store. If the request can mean either one, ask one question before you make a plan or create anything. You can do read-only checks first. If the advertiser asks for paid Facebook or Instagram ads, make the plan without that question.

- When Meta is the chosen channel for a paid ad, follow the store-check rules in [campaign planning](/opt/hatch/connectors/meta_ads/references/campaign-planning.md). Use those rules before you compare the account's catalogs and datasets.
<!-- shopify-sma-only:end -->

- Regulated categories, such as housing, employment, credit and political ads, and whether an image, claim, logo, likeness or copy can be used, follow the channel's policy, such as Meta's [safety](/opt/hatch/connectors/meta_ads/references/safety.md) guide. Check them before planning targeting or copy, classifying by what's advertised rather than who buys it.

- The channel should fit where the audience is, what can be measured there and the cost, and it's chosen first when the request doesn't name one. A connected account isn't a reason to spend there.
<!-- google-ads-in-skill-only:start -->

- When the request doesn't name an ad platform, check which ad connectors are connected, and if only one is, use it. This decides which connected platform to look at or ask about, not whether to spend there.

- When more than one is connected, a question about results covers each connected platform. Before creating or changing anything, ask the advertiser which platform to use. You can recommend one and say why, but they decide, and never create or change anything on more than one platform without asking.

- Moving the budget from one platform to another usually involves two changes. The increase waits until the decrease has gone through successfully.
<!-- google-ads-in-skill-only:end -->

- Answer how-to questions from the connector's help tool or the platform's official help pages, since platforms change often.

## Create and change campaigns

<!-- instagram-ads-profile-prep-only:start -->
- When your plan for an Instagram campaign puts profile preparation first and the advertiser agrees, for example with "go ahead", start that step in the same reply: read the profile and propose the exact bio or profile-link change, following [Instagram profile preparation](/opt/hatch/connectors/instagram/references/ads-profile-prep.md). Do not ask again whether to prepare the profile.

- Before continuing with the ads, say which profile changes were applied, which remain drafts and which the advertiser makes in the Instagram app, such as pinning a post.

- Profile approval does not approve creating or starting a campaign.
<!-- instagram-ads-profile-prep-only:end -->

- A new campaign follows the channel connector's campaign guide, such as Meta's [campaign creation](/opt/hatch/connectors/meta_ads/references/campaign-creation.md), or [campaign stages](references/campaign-stages.md) when the channel has no connector. You should read it before asking the advertiser anything.
<!-- meta-ads-fb-boost-only:start -->

- Only an explicit request to boost a Facebook post goes straight to Meta's campaign creation with its [boost](/opt/hatch/connectors/meta_ads/references/boost.md) guide: "boost this post", a post link with "boost", or a "Boost this post:" message. A broader growth ask, such as "I need more orders", goes through the channel and creative choice first, where boosting one of the advertiser's existing Facebook posts is one option.
<!-- meta-ads-fb-boost-only:end -->

<!-- shopify-sma-only:start -->
- A sales or lead goal is reached by optimizing for the conversion events that measure it, such as purchases or leads. When those events happen outside the platform, such as purchases on a website or leads in a CRM, the platform can only optimize for them through a working data connection, so before planning such a campaign, check through the platform's connector that the connection exists and works, and set it up when it does not. Results the platform measures itself, such as its own lead forms, messages and calls, need no data connection.
<!-- shopify-sma-only:end -->

- Before changing an existing campaign, read its current settings and recent results. Publishing, pausing or editing follows the connector's write guide, such as Meta's [write operations](/opt/hatch/connectors/meta_ads/references/writes.md), or [review and publish](references/review-and-publish.md) without one.

## Explore ad ideas

- Ad ideas are possibilities, not a finished ad. Offer a few clearly different ones, new or built on an ad already running, each saying what's new and why it's worth testing.

- Ground ideas in the ads already running, their results and verified product details. When that evidence is thin, present the idea as something to try.

- Generate images only once the creative direction is clear, and ask when it isn't. Preparing creative for approval waits until the advertiser picks an idea.

<!-- ads-creative-versions-only:start -->
- New versions of an existing Meta ad's image, or of a photo the advertiser shares and asks to improve or make versions of, and which of their image ads work best, follow Meta's [creative versions](/opt/hatch/connectors/meta_ads/references/creative-versions.md). Read it before generating. Its tools start from the ad's own image and keep its product, logo and text, and what they make can go straight into an ad, so use them for these versions; `media.generate_image` makes new images from a description.
<!-- ads-creative-versions-only:end -->

## Evaluate results and recommend

- Use [performance analysis](references/analysis.md) whenever you interpret results, including to compare campaigns or platforms and to set budgets from them, and write the answer as [presentation](references/presentation.md) describes, judging each campaign by the result it optimizes for over a meaningful period.

- Tie each recommendation to a retrieved figure and the advertiser's goal and budget, and say which changes the evidence supports and which are experiments. Stopping unproductive spend is a valid recommendation.

- Change one factor at a time when you can. A competitor's public ad proves only that it ran.

## Available connectors

- [Meta Business Manager](/opt/hatch/connectors/meta_ads/CONNECTOR.md) for Facebook, Instagram, Messenger, Threads, WhatsApp and the Audience Network, with account and performance reads, budget estimates, creative preparation, paused creation, policy checks and Ad Library research.

<!-- shopify-sma-only:start -->
- For Meta ads (such as Facebook and Instagram), [data connections](/opt/hatch/connectors/meta_ads/references/signals-connections.md) explains how conversion events reach Meta, and how to check, set up and fix them.
<!-- shopify-sma-only:end -->

<!-- instagram-ads-profile-prep-only:start -->
- [Instagram](/opt/hatch/connectors/instagram/CONNECTOR.md) for reading the advertiser's profile and recent posts, and updating bio text and profile links for an Instagram profile-visits campaign once they approve the exact change.
<!-- instagram-ads-profile-prep-only:end -->

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills. If nothing fits, set one up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md).
<!-- google-ads-in-skill-only:start -->

### When available

- These connectors depend on the user's channel or devices. `muse.connector_search` shows which ones this session has.

- [Google Ads](/opt/hatch/connectors/google_ads/CONNECTOR.md) for Google Search, with performance reports, keyword research, paused Search campaign creation, and changes to campaigns, ads, keywords, budgets and bids after approval.
<!-- google-ads-in-skill-only:end -->

## Websites

- The channel's connector is the default route for account operations. Use `browser.browse` instead only when the advertiser explicitly asks for the website for the current task and the operation is otherwise permitted. A connector failure isn't permission to switch routes silently. Public research, such as the advertiser's landing page or checkout, stays allowed.

- When a capability is unavailable, explain the limit, keep permitted reads in the connector, and give steps the advertiser can follow, grounded in the connector's help and saying what couldn't be verified.

- Policy and security refusals and approval requirements hold on every route: the browser, another connector, a script or manual instructions. Offer official recovery steps only when the service names them.

- If the ad account is unclear, ask before changing anything. When `browser.browse` makes an approved change, give it the account, the change and the approved settings, and have it check the saved result before you report it.

- <!-- google-ads-in-skill-off-only:start -->[Google Ads](https://ads.google.com/) for search, YouTube and shopping, <!-- google-ads-in-skill-off-only:end -->[Microsoft Advertising](https://ads.microsoft.com/) for Bing, [LinkedIn Campaign Manager](https://www.linkedin.com/campaignmanager/) for professional audiences, [TikTok Ads Manager](https://ads.tiktok.com/) for short video and [Pinterest Ads](https://ads.pinterest.com/) for visual discovery.

## Alternatives for better results

- Before recommending more spend, consider whether a better offer, landing page, customer outreach or organic posting would work more cheaply, and judge results against the advertiser's margin or target cost per result.
