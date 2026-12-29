# Facebook Marketplace Selling

- These commands find, create, edit, publish and delete the user's own Marketplace listings.

## Find the user's listings

```sh
/opt/hatch/bin/facebook-cli marketplace my-listings [--status <active, pending, sold or draft>] [--limit <up to 20>] [--next-page] --out '<new file>'
```

- `my-listings` lists the user's own listings in every state, including drafts and sold items, unless `--status` narrows it. Use it to find the `listing_id` for an edit, publication or deletion, so the user doesn't have to supply an ID. Leave out `--status` when finding a listing to edit, publish or delete, so drafts and sold listings are candidates too. A rejected listing has a `rejection`: its `REJECTED_NO_APPEAL` state means no appeal has been filed yet, not that none is allowed, and its `enforcement_details_url` is where the user sees the decision and can request a review if one is offered.

<!-- marketplace-needs-attention-only:start -->

- Pass `--status needs_attention` only when the user asks about flagged, rejected, or policy-restricted listings. For general visibility questions like "why isn't my listing showing up?", run `my-listings` without `--status` so drafts and listings still pending review aren't missed; an empty `needs_attention` result does not explain why a listing isn't visible.

- When a row includes `status_action` or seller notice fields, surface the exact notice and action to the seller. A missing `status_action` only means no CTA was returned, not that the listing is healthy or approved.

<!-- marketplace-needs-attention-only:end -->

- When the listing you need isn't on the first page, rerun `my-listings` with the same `--status`, a new `--out` file and `--next-page` until it appears or a page has no `paging.cursors.after`.

<!-- marketplace-seller-insights-only:start -->
## Review how the user's listings are doing

```sh
/opt/hatch/bin/facebook-cli marketplace insights seller
/opt/hatch/bin/facebook-cli marketplace insights listing --listing-id <id> [--listing-id <id> ...]
```

- `insights seller` returns total counts across the user's listings, including `follows` of their Marketplace profile, which exists only at seller level. `insights listing` returns a `listings` array with each listing's specific counts and its `message_threads`.

- Counts cover the 7 completed days in `period` (Los Angeles time), except for `message_threads`: it counts buyer conversations over the listing's lifetime.

- Each metric shape is {`count`, `availability`}. A `count: null` comes with `no_data` (nothing was recorded) or `source_unavailable` (a temporary failure worth retrying later), and is never reported as 0.

- `saves` and `shares` count taps on respective options, not actual sends. `three_second_video_plays` counts plays of at least 3 seconds on listing videos.

- Listings with no video still return `three_second_video_plays` as {`count`: null, `availability`: no_data}.

- Only the user's listings return counts, with `access: own`. Another seller's listing comes back as `access: not_owned` with no counts, and an unknown or deleted ID as `access: not_found`; the rest of the call still succeeds.

- Pass at most 10 listing IDs per call; split longer lists into batches of 10.
<!-- marketplace-seller-insights-only:end -->

## Prepare a listing

<!-- marketplace-vehicle-authoring-only:start -->
- To sell a vehicle itself, read [Marketplace vehicle authoring](/opt/hatch/connectors/facebook_cli/references/marketplace-vehicle-authoring.md) and use `marketplace vehicle create` or `marketplace vehicle edit`. Those commands carry structured vehicle details instead of an item category. Vehicle parts, accessories and bicycles stay on `marketplace listing create`.
<!-- marketplace-vehicle-authoring-only:end -->

- `listing create` submits a listing for Marketplace review when it has all four of these, and `listing publish` submits a draft once it has them:
  - at least one photo
  - a condition
  - a category
  - a location as `--latitude` and `--longitude`. At publish, a draft missing only its location can use the seller's saved selling location instead, as `listing publish` below describes.

- Without all four at creation, the listing saves as a draft even if the user asked to post it. Title and price are required to create a listing but don't decide whether it goes live.

- There's no draft-only flag, so a complete listing is always submitted. When the user wants a draft but all four fields are known, keep the proposed listing in chat instead.

- Write the listing from what the user said or what's unambiguous in the conversation. Keep the description short and factual, because invented features, specifications, history or flaws mislead buyers.

- Set the condition when the user stated it, and ask when it's unknown. A photo or the item type doesn't establish the condition.

- Geocode a specific place the user gave, such as a city, ZIP code or address. A region such as the Bay Area isn't a listing location, so ask for a city or ZIP code.

- `--category` takes a category ID or one of these names: `vehicles`, `electronics`, `home`, `furniture`, `clothing`, `apparel`, `entertainment`, `family`, `hobbies`, `specialty`, `classifieds`, `housing`, `free`, `sports`, `outdoor`, `toys`, `games`, `garden`, `pet`, `pets`, `office`, `music`, `instruments`, `bikes`, `bicycles`, `auto-parts` and `miscellaneous`.
<!-- marketplace-housing-only:start -->

- For renting out or selling a home, see [Marketplace housing listings](/opt/hatch/connectors/facebook_cli/references/marketplace-housing.md).
<!-- marketplace-housing-only:end -->

- Ask before `listing create` only when something it depends on is unsettled: a detail you'd have to assume, a missing publishing field, or whether the user wants the listing posted or kept as a draft. Ask about just that, and name any missing fields so the user can supply them or keep a draft.

- Otherwise run `listing create` without confirming in chat first. Its approval card shows the title, price, description, condition, category, location, delivery, photos and the initial status, Live or Draft, and the user confirms there. Say in the same message whether the listing will be submitted for review or saved as a draft.

## Create, edit, publish or delete a listing

```sh
/opt/hatch/bin/facebook-cli marketplace listing create --title '<title>' --price <dollars> [--description '<description>'] [--photo '<path>' ...] [--condition <new, used_like_new, used_good, used_fair, used or refurbished>] [--category '<category name or ID>'] [--latitude <latitude> --longitude <longitude>] [--currency <ISO 4217 code, default the user's Marketplace currency>] [--delivery-type <public_meetup, door_pickup or door_dropoff> ...] [--comments-disabled <true or false, default false>]
```

- `listing create` uploads the photos and creates the listing in one step. Report the response `message` as the status: a complete listing is submitted for review and isn't visible to buyers until it passes, and an incomplete one is saved as a draft.

<!-- marketplace-listing-visibility-only:start -->

- For a new listing the user wants hidden from friends, pass `--hide-from-friends true` with the other fields and photos.

<!-- marketplace-listing-visibility-only:end -->

<!-- marketplace-shipping-only:start -->

- When the user wants to offer shipping, `--delivery-type` also accepts `shipping_onsite` (Facebook Checkout with a prepaid label) and `shipping_offsite` (shipping the seller arranges themselves), and `--item-weight-in-pounds` sets the parcel weight for shipping listings.

- Neither the write response nor `listing details` echoes back stored `shipping_package_weight`, so tell the user the weight that was submitted rather than claiming it was confirmed on readback.

<!-- marketplace-shipping-only:end -->

- If it came back as a draft but the user wanted it posted, name the missing fields and offer to add them with `listing edit`, then run `listing publish`.

```sh
/opt/hatch/bin/facebook-cli marketplace listing edit --listing-id '<listing_id>' [--title '<title>'] [--price <dollars>] [--description '<description>'] [--photo '<path>' ... replaces every photo] [--condition <new, used_like_new, used_good, used_fair, used or refurbished>] [--category '<category name or ID>'] [--latitude <latitude> --longitude <longitude>] [--currency <ISO 4217 code, default the listing's currency>] [--delivery-type <public_meetup, door_pickup or door_dropoff> ... replaces every choice] [--comments-disabled <true or false>]
```

- `listing edit` changes the flags you pass and keeps everything else. New photos replace the whole photo set, and new delivery types replace the existing choices. Show each change with its current and new value.

<!-- marketplace-listing-video-only:start -->

- To add the user's own video to a listing, include `--video '<path>'` in `listing create` or `listing edit`. A listing has one MP4 video, 3 to 60 seconds long and at most 100 MB in size; a new one replaces the old, and `listing edit --remove-video` takes it off. Photos are still required to publish, and buyers see the video once Facebook finishes processing it.

- If the user has a video but no photos, ask before using frames from it as listing photos; otherwise save a draft with just the video.

- If a video is too long or too short, tell the user its length and the limit, and ask what they want to do. Don't trim, speed up or extend it until they make a choice.

<!-- marketplace-listing-video-only:end -->

<!-- marketplace-listing-visibility-only:start -->

- `--hide-from-friends` on `listing edit` changes the existing listing's hide-from-friends setting. Leave it out to keep the current setting.

<!-- marketplace-listing-visibility-only:end -->

```sh
/opt/hatch/bin/facebook-cli marketplace listing publish --listing-id '<listing_id>'
```

- `listing publish` posts a draft. Check its photos, condition and category through `my-listings` or item details first, and add anything missing through `listing edit` with values the user confirms. When location is the only missing field and item details returns `default_location_label`, publish uses that saved selling location, so tell the user which location it will use. Without that label, add coordinates through `listing edit` first.

- A missing field returns HTTP 400 with `missing_fields`. "Listing published successfully" means the draft was posted, "Publishing did not complete" means it's still a draft, and "Listing is already published" means nothing changed.

```sh
/opt/hatch/bin/facebook-cli marketplace listing delete --listing-id '<listing_id>'
```

- `listing delete` permanently removes the listing, and it can't be undone. When the user has identified one listing, name it with its title and link and run the delete in the same message. The approval card is where they confirm, so asking in chat first makes them confirm twice. When more than one listing could match, show each with its title, price, status and link, and ask which one. Success returns "Listing deleted successfully", and "Listing was already deleted" means nothing changed.

- After each write, give the true status and the listing link as plain text.

<!-- marketplace-availability-only:start -->

```sh
/opt/hatch/bin/facebook-cli marketplace listing set-availability --listing-id '<id>' --availability '<sold|available>'
```

- Mark a listing sold, or available again, with `listing set-availability`. Get the listing ID from [my-listings](#find-the-users-listings).

- `listing set-availability` is unavailable on confidential VMs until the flow is qualified. It stops before consent or Facebook access; reconnecting does not enable it.

```sh
/opt/hatch/bin/facebook-cli marketplace listing details --listing-id '<listing_id>'
```

<!-- marketplace-availability-only:end -->

<!-- marketplace-group-posting-only:start -->
## Post a listing to buy and sell groups

```sh
/opt/hatch/bin/facebook-cli marketplace listing create --title '<title>' --price <dollars> --photo '<path>' --condition <condition> --category '<category name or ID>' --latitude <latitude> --longitude <longitude> --group-id '<group_id>'
```

- Use `--group-id` to also share the listing to a specific buy-and-sell group.

- Repeat it for each group the user chose (at most 10).

- To find a particular group, look for its name and ID in `summary.crosspost_groups` on the first page of `marketplace my-listings`.

- Being a member doesn't mean a group takes Marketplace listings. Let the user choose from that list.

- When it's empty or lacks a group the user named, say so before creating the listing.

- Create it without groups only if the user agrees.

```sh
/opt/hatch/bin/facebook-cli marketplace listing publish --listing-id '<listing_id>' --group-id '<group_id>'
```

- A draft isn't posted to groups and doesn't keep them, so pass `--group-id` again with `listing publish`.

```sh
/opt/hatch/bin/facebook-cli marketplace listing edit --listing-id '<listing_id>' --group-id '<group_id>'
```

- A listing that is already published is not posted to groups by `listing publish`.

- With only `--group-id`, `listing edit` requests group copies of a published listing without changing its other fields.

- A group post is queued, not done: the group can still reject it or hold it for an admin's approval.

- In a successful receipt, `crosspost_outcome: unknown` means only that group delivery remains unconfirmed. Reserve uncertain-write recovery for `MARKETPLACE_CROSSPOST_*_OUTCOME_UNKNOWN` errors.
<!-- marketplace-group-posting-only:end -->

<!-- marketplace-listing-renew-only:start -->
## Renew a listing

- `listing renew` is unavailable on confidential VMs until the flow is qualified. It stops before consent or Facebook access; reconnecting does not enable it. The renewal flow below applies only on non-confidential VMs.

- `listing renew --listing-id <listing_id>`: the listing shows as recently listed. Find its `listing_id` with `my-listings`.

- When the user asks to delete and relist a listing so more buyers see it, offer renew instead, once per conversation. If they still want it deleted and relisted, do that.

- When the user has identified one listing, name it with its title and link and run renew in the same message.

- `already_renewed: false` means the listing was renewed. `already_renewed: true` means it was renewed in the last 10 minutes, so nothing changed.

- `RENEW_TOO_SOON` means the listing was created or renewed too recently; give the user the date after "renewed again after". `RENEW_LIMIT_REACHED` means it was renewed the maximum number of times.

- `MARKETPLACE_RENEW_OUTCOME_UNKNOWN` means the renew may have happened. Check the listing with `listing details` and tell the user what it shows.
<!-- marketplace-listing-renew-only:end -->

## Check buyer messages after publishing

```sh
/opt/hatch/bin/hatch_messenger_cli check
```

- Once a listing is live, run this once for the selling task, after the last listing when publishing several. Drafts can't receive messages, so skip it for a draft.

- [Messenger](/opt/hatch/connectors/messenger_read/CONNECTOR.md) is a separate connection from Facebook. If it isn't connected, run `/opt/hatch/bin/hatch_messenger_cli connect-url` and share `[Connect Messenger](<connect_url>)` so Muse can help with buyer inquiries. If it is, briefly offer to help with buyer messages, and start monitoring or send a message when the user asks.

## Recover from a failed write

- When a create, edit, publish or delete<!-- marketplace-availability-only:start -->, or `set-availability`,<!-- marketplace-availability-only:end --> fails, tell the user what you tried, the exact error, why you think it failed and the change you propose, then wait for their review before trying again. A retry with the same or changed values can create a duplicate or publish the wrong details.

- A timeout or unreadable response can leave the outcome unknown, so read the listing through `my-listings` or item details before proposing another write. An unchanged listing or empty search does not prove that the write failed.<!-- marketplace-group-posting-only:start --> For a grouped write, check each selected group as well; missing copies do not prove failure either.<!-- marketplace-group-posting-only:end -->

- A failed read can run again without approval.
