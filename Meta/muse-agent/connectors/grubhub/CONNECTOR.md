# Grubhub

- Use `grubhub` for food ordering: find restaurants, browse menus, build a cart and place the user's order.

## Connect

- Restaurant search and menu browsing work without linking a Grubhub account. `status` reports whether an account is linked and returns `connect_url` when it is not. Share that exact link as `[Connect Grubhub](<connect_url>)`, never one you composed, and check `status` again after the user connects.

- When the request is to find Grubhub restaurants and Grubhub is not connected, recommend connecting once, briefly explaining that it enables cart building and ordering, and share the link, then keep going with account-free restaurant search and menu browsing without waiting. If the user ignores or declines the offer, do not repeat it on later browsing requests. When the request is only to connect, share the link and wait.

- If `status` cannot be checked, skip the connection offer and continue with account-free browsing.

- Building a cart, paying and checking out require a linked Grubhub account. If a command returns `not_connected`, run `/opt/hatch/bin/grubhub authorize-url`, share only the returned `connect_url` and wait for the user to connect before retrying. Never ask for a Grubhub password or token. Without a linked account, continue with restaurant search and menu browsing.

- Run `disconnect-url` only when the user asks to disconnect Grubhub, and share `[Disconnect Grubhub](<disconnect_url>)`. Grubhub stays connected until the user confirms there, so don't say it's disconnected yet. No `disconnect_url` means Grubhub is not connected.

## CLI help

- Run `/opt/hatch/bin/grubhub --help` to list commands, or `/opt/hatch/bin/grubhub <command> --help` for arguments and JSON examples.

## Search and menus

<!-- grubhub-scheduling-off-only:start -->
- Search, menus, dish details and availability cover only the current time. For requests to browse or check availability for another time, briefly explain the limit without running a lookup. Don't use other tools to work around the limit or show current results as a substitute.
<!-- grubhub-scheduling-off-only:end -->

<!-- grubhub-scheduling-only:start -->
- To find restaurants for a later time, add `--at <RFC 3339 time with UTC offset>` to `search`, using the time zone of the place the food is for. The restaurants returned and each one's `open` are then for that time and include restaurants that are closed now. They need no second check. For restaurants you already have, `availability --at` takes up to 30 IDs: `future_order.delivery_open` and `future_order.pickup_open` say whether each takes orders for that time.

```bash
/opt/hatch/bin/grubhub search --latitude <latitude> --longitude <longitude> --query donuts --at 2026-11-19T08:30:00-05:00 --shopping-results
/opt/hatch/bin/grubhub availability --restaurant-id <id> --restaurant-id <id> --at 2026-11-19T08:30:00-05:00
```

- To show a menu for a later time, add the same `--at` to `menu`, with or without `--shopping-results`. `item_available`, the dish cards and `availability` then describe that time, and `available_then` says it for delivery and for pickup. Dish `details` always describe now, so a dish can read unavailable there and still be orderable for the later time.

- An add checks each dish for the order's own time: the cart's time when it has one, else the next opening of a restaurant that is closed now. A dish that is only unavailable now, such as a lunch special in the morning, is added when it can be ordered for that time.
<!-- grubhub-scheduling-only:end -->

- Use coordinates supplied by the user or an authorized location tool. To find restaurants, search by cuisine, restaurant or dish with `--shopping-results`: `result.restaurants` lists the matches, and `result.cards` is their restaurant cards file. Describe a short list of the returned restaurants, and show their cards whenever you list restaurants for the user (see "Search and dish presentation"). Leave `--query` out when the user wants whatever delivers nearby ("what's around me", "I'm hungry"); the results are then the nearby listings in Grubhub's order.

```bash
/opt/hatch/bin/grubhub search --latitude <latitude> --longitude <longitude> --query thai --limit 10 --page 1 --radius 5 --shopping-results
```

- When Grubhub is connected and a delivery needs an address the user hasn't given, run `addresses` before asking for one. It lists the delivery addresses saved in the user's Grubhub account, most recently used first, each with an `id`, a `label` such as Home and its coordinates. Offer the most recent few by label and street and let the user choose; when the user names one by its label, use that one and say which address it is. Use the chosen address's coordinates to search and to check delivery. When it returns no address or fails, ask for one.

- Without `--shopping-results`, `search` returns the same list as `result.results` and no cards. Use that form only to look up a restaurant's ID without showing restaurants to the user.

- For open-now requests, check each returned restaurant's `open` and `delivery`. Those flags come from Grubhub's search index, which can be a few minutes behind a restaurant's delivery cutoff, so say "listed as open" rather than promising it; the menu read you make before adding carries the live state. Keep delivery and pickup availability separate. A restaurant's `delivers_with` says who brings a delivery: `grubhub` (a courier, with drop-off updates) or `restaurant` (its own drivers, so updates end when the order leaves the kitchen); mention it only when the user asks about tracking or when such an order is placed.

- A restaurant can have several locations with the same name. Pick the listing by its `street`, `locality` and `region`, tell the user which location you chose, and keep using that `restaurant_id`. If more than one listing could be the one they mean, ask before adding.

- `availability` checks whether up to 30 restaurants are open, with their delivery and pickup estimates, delivery fees and order minimums. With the user's coordinates, `delivery.offered_to_location` says whether their address is in each restaurant's delivery range. For one restaurant, `delivery.after_cutoff` and `pickup.after_cutoff` say the restaurant has stopped taking that kind of order for the day even though it is still open. A `null` field means Grubhub did not say; do not fill it in.

- Before a cart is priced, don't quote fees at all: the listing's delivery fee is not what the user will pay once service fees and tax are added. Describe restaurants by distance, availability and estimates, and leave the charges to the bill, which is the only complete picture.

- `grubhub_plus_eligible` on a search result, and on a `menu` read, is whether Grubhub+ members get free delivery from that restaurant. It describes the restaurant, not the user: only the user, or a bill carrying a Grubhub+ credit, establishes their membership. The restaurant card carries the same fact, so the field alone answers questions about it. It matters when the user asks about Grubhub+ or free delivery, or has Grubhub+. A result without the field carries no information either way, and the bill remains the only complete picture of what the user pays.

- `--grubhub-plus-only` on `search` keeps only the eligible restaurants, in `result.restaurants` and in the cards alike, which is the read for a request for Grubhub+ restaurants; `grubhub_plus_filter.removed` is how many of the page it left out. The cards file is complete as returned. An empty result means none of the nearby results give Grubhub+ members free delivery; the same search without the filter, or its next page, has the rest.

```bash
/opt/hatch/bin/grubhub search --latitude <latitude> --longitude <longitude> --query sushi --limit 10 --grubhub-plus-only --shopping-results
```

<!-- grubhub-offers-only:start -->
- `results[].offer` is an offer Grubhub lists for that restaurant, such as "$4 off $20+": its `title` and `description`, the cart subtotal it needs as `minimum`, `first_order_only` when only a first order from that restaurant gets it, and `grubhub_plus_only` when only Grubhub+ members do. A listing carries one offer; `offer_count` says when the restaurant has more. With `--shopping-results` it is on `result.restaurants`, and the restaurant's card shows it.

- When the user asks about a restaurant's deals, run `offers` with its ID: every offer it lists now, and its campaigns, such as a reward after a number of orders, whose `description` says how far the user is from it. Add the delivery coordinates, or `--pickup` for pickup. Give each offer in a few words, its title and what it needs. Quote an offer's or a campaign's `terms` only when the user asks about its conditions.

- To use an offer, build a cart that meets its terms: pricing the cart puts the offer on.

```bash
/opt/hatch/bin/grubhub offers --restaurant-id <id> --latitude <lat> --longitude <lng>
```
<!-- grubhub-offers-only:end -->

- Read a restaurant's menu using its returned ID. Use `next_offset` to read more of the menu. A dish query finds restaurants; check their menus before recommending a specific dish.

- To find a dish the user named, add `--query` to `menu` with a word or exact phrase from the dish's name instead of paging through the menu. It matches dish names and descriptions. If `matched_item_count` is zero, try one distinctive word.

- Read each menu page and each dish's details once while handling a request, and reuse the result instead of reading it again. Read a dish again only after `rediscovery_required`.

- The menu can list dishes even when they cannot be ordered now. Check `item_available` and `category_available` before recommending a dish as orderable, and check `availability` separately for hours and fulfillment. `choices.status: "not_loaded"` means customization choices haven't been fetched yet. `has_required_choices: null` means we don't yet know whether you must choose something, such as a size. Use `details` to get those choices before adding the dish to the cart.

- Add `--hide-unavailable` to `menu` or restaurant-level `details` when you only need dishes that can be ordered now. Omit it to include unavailable dishes. That read marks every dish with `item_available` and `category_available`, so do not also read the same menu with `--hide-unavailable`. Do not combine it with `--item-id`.

```bash
/opt/hatch/bin/grubhub menu --restaurant-id <returned-id> --limit 5 --offset 0
/opt/hatch/bin/grubhub menu --restaurant-id <returned-id> --query "pad thai"
/opt/hatch/bin/grubhub details --restaurant-id <returned-id> --item-id <returned-item-id>
/opt/hatch/bin/grubhub details --restaurant-id <returned-id> --item-id <returned-item-id> --all-choices
```

- `menu` and `search` return at most 20 rows per read; a larger `--limit` reads 20. Page with `--offset` (menu) or `--page` (search).
- A menu's `unreadable_item_count` says how many dishes were left out because Grubhub's record for them could not be read; mention it only when the user asks for something that isn't listed. A dish marked `choices_truncated` has choices the read cannot show (nested too deep or too many), its card offers no Add, and no listing of its options is complete: say that Muse can't show all of its choices and offer the Grubhub app for that dish, rather than presenting the options you have as the full list.
- `--item-id` takes a dish's `id` as `menu` or `details` output shows it (`<restaurant>:<dish>`), or the dish part alone. A citation id or the restaurant id is not a dish id.

- On a dish with many options, `details` lists only the choice groups that require a selection, as the dish card does. Add `--all-choices` to list every group before describing what a dish offers, adding a choice `details` did not list, or saying a choice is not offered.

- When `details` provides `unit_rules` for a choice group, use them for CLI counts and list each chosen option once with its count. Limits such as `max_quantity: 1` apply to the app picker, not the CLI. For an available dish, `checkoutable: false` can mean the picker cannot represent the choices. Check dish and option availability and use `add-to-cart --help` for the argument format.

## Search and dish presentation

- For restaurant cards, save `result.cards` from the `--shopping-results` search unchanged as a JSON file in your workspace. Load the `shopping` namespace with `tool_search.load_tool_namespace` and pass the file as `path` to `shopping.create_shopping_results_widget`. Keep returned IDs and fields unchanged; do not use the retail product resolver. Confirm the tool succeeded before saying the cards are shown; do not substitute HTML or print a file path.

- When you show restaurants, recommend one of them and give the reason in a few words. Base it on what you already know about the user, such as cuisines they like, dietary needs or places they have ordered from. Grubhub's result order is not personal to them. When nothing you know favors one, recommend the best fit for the request by rating and delivery time, and say that is why. Don't read more from Grubhub to choose.

<!-- grubhub-offers-only:start -->
- Give the offer of each restaurant you recommend or name.
<!-- grubhub-offers-only:end -->

- For dish cards from a selected restaurant, use `menu --shopping-results`. It returns only currently available dishes, 20 per read. If `result.cards.count` is nonzero, save `result.cards` unchanged as a JSON file and pass its path to `shopping.create_shopping_results_widget`. Follow `result.next_offset` even if the page has no cards. When you describe one dish or a few ("do they have a build-your-own bowl?"), show their cards with `menu --shopping-results --query <words from the name>` in the same reply, so the user can open them.

- Every menu read carries the restaurant's state at that moment in `result.availability` (`open`, `delivery.available`, `delivery.after_cutoff`, `pickup.available`, estimates), at no extra call. When `delivery.available` is false or `delivery.after_cutoff` is true, say with the menu that the restaurant has stopped taking delivery orders for now and whether pickup is still open; the user can still browse. A `null` availability means the read did not include it.

- The user has no page control, so never say a dish is on another page or offer a "next page". For "show me the menu", show the first read's cards once, then say in one line what else the menu has from `result.remaining` (how many more dishes and which sections) and offer to show more, a section, or a dish by name (`menu --query`). For a section the user names, read `menu --shopping-results --section <section name>`, which pages that section from its start. Show further reads only when the user asks for the whole menu or more; then keep reading at `result.next_offset` and show each read's cards, up to 60 dishes in a turn.

- When `details` returns `choice_groups_in_chat`, the dish card shows only the required groups and its description says the rest aren't shown there and can be asked for in chat. Say the same in your message, naming those groups, and offer to add them. When the user asks what the options or choices are, list every group's options with their prices, the groups the card leaves out included, from `details --all-choices`.

- Add `--dish-query <literal food phrase>` for matches from up to three returned restaurants' menus; `result.cards` then holds dish cards and `result.restaurants` still lists the restaurants. Describe these as menu matches, not exhaustive dish search. When `result.cards.count` is zero, offer the restaurants instead of an empty card. Preserve missing images and fees rather than substituting restaurant photos or claiming free delivery. Without `--shopping-results`, the same matches come back as `result.dish_matches` beside the restaurant list.

- Restaurant cards open the restaurant's menu; dish cards open full details. Do not tell the user to tap or click a card: some app versions show the results as a plain list instead of cards, and the tool result does not say which. Name the restaurants or dishes you recommend in your message and offer to show a menu by name. The client keeps quantity and modifier selections until Add. An Add click already runs the authorized connector command and verifies the cart; do not add again. Show the supplied cart widget once if it is still current. If no widget was supplied or the pricing steps below changed the cart, fetch and show the updated cart instead.

## Read and add to cart

- To show the Grubhub cart built through Hatch, call `shopping.read_cart` with provider `grubhub`. If `line_count` is zero, say the cart is empty in text only. If it is greater than zero, pass the returned `cart_ref` to `shopping.create_shopping_cart_widget`, except when responding to a request to empty the cart. Confirm the tool result; do not build a model-authored cart file or invent a widget token.

- When the user asks for immediate delivery and the address is known, check the exact restaurant and address before the first add in chat or before replacing the cart. Use `availability` with `--restaurant-id`, `--latitude`, and `--longitude`, geocoding with `map.geocode` if needed. Reuse the result for the same restaurant and address within this cart build. A listing marked open or an ETA alone doesn't confirm delivery there.

- For a known delivery address, add or replace only if the check returns `delivery.available` and `delivery.offered_to_location` both true. If either is false, say whether delivery is unavailable now or outside the delivery area, and leave the cart unchanged. If the check fails or a value is missing, say you couldn't confirm delivery to the address. Don't use a cart write to test availability or switch to pickup or another restaurant without the user choosing it.

<!-- grubhub-scheduling-only:start -->
- For a delivery the user wants at a later time, `delivery.available` describes now and doesn't decide it. Still run the check for `delivery.offered_to_location`, and leave the cart unchanged when the address is outside the delivery area.
<!-- grubhub-scheduling-only:end -->

- Before adding dishes, read `details` for each dish's sizes, add-ons and prices, and ask for any missing required choices. Use `add-to-cart --help` to construct each selected configuration from those details. `add-to-cart` and `replace-cart` check each dish with Grubhub themselves, so details you already read need no second read before either command.

- For a build-your-own dish or one with several choice groups, ask the user for the choices they care about before adding it, or confirm the choices you plan to apply. Don't pick a base, protein, dressing or similar on your own.

- When the user wants a dish the way they had it before, read `order-details` for that order and build the same choices from `items[].selected_options`. Confirm the build with the user before adding, and say which choices Grubhub no longer offers.

- For allergy questions, attribute menu claims to the restaurant; neither those claims nor missing allergen information establish that a dish is safe.

- Use `add-to-cart --items-json` to add all dishes for one request in one call, up to 10 dishes from one restaurant. Use `add-to-cart --help` for the JSON format.

- `items` holds each dish's status in the order sent. `status` is `verified` when every dish was added and `partial` when only some were. Report the added dishes with their quantities and choices, and each dish that was not added. On `unavailable`, report the returned message. On `rediscovery_required`, reread that dish's details and ask the user to review the current choices. On `unverified`, report that the addition could not be confirmed and do not retry it automatically.

- On `retailer_mismatch`, ask whether to replace the named restaurant's cart with the requested dishes from the new restaurant. After the user agrees, use `replace-cart --help` with that cart revision, a new mutation ID, and all requested dishes with their quantities and configurations in one call. For a dish-card click, use the receipt's quantity and `selected_configuration`. If the cart changed, show the current cart and confirm again. If the replacement cannot be verified in full, do not say the cart switched or retry it under a new mutation ID.

- A cart expires locally after 24 hours without a successful change. Reads do not extend it. Empty and expired carts need no replacement confirmation: use `add-to-cart` normally. Settle any unresolved checkout first. Adding or replacing a cart does not place an order.

- After verified changes to a nonempty cart or its pricing, follow the delivery and pricing steps below, then show the updated cart card once in the same reply. Keep the confirmation brief; do not repeat the full cart contents. If the card tools fail, say what changed and that the card could not be shown.

- When showing a cart or changing fulfillment, state the method and timing on their own line. If needed, read `bill` for `fulfillment` and `scheduled_local`. Say delivery (with the address) or pickup, and include the restaurant's estimate for an ASAP order if known. If the method isn't set, say so. Do not infer it from the cart card.

## Cart delivery and pricing

- Set the destination already established for the order while building or editing a nonempty cart, before reading it for the updated cart card. Keep complete fulfillment details already on the cart unless the user changes them. Do not change fulfillment on a read-only request or while emptying the cart.

- For delivery, geocode the known address with `map.geocode`. Use a fresh device location only when delivery is intended there. As soon as the address and recipient's name, phone and email are known for this order, use `set-delivery` and tell the user where the cart is set to deliver. For pickup, use `set-pickup` with the known contact details. Do not invent or guess addresses or contact details.

- A saved address from `addresses` already has what `set-delivery` takes for the place. Pass its street, unit, city, state, postal code and coordinates unchanged instead of geocoding it, and its `instructions` unless the user gives others. Geocode it only when its coordinates are `null`. Its `phone` is a contact detail to suggest, like one from `last-contact`.

- Use contact details already established for this order. When something is missing, consider the conversation first; `last-contact` can also find a complete contact from a Grubhub order placed in the past 30 days. If relevant details are available but not confirmed for this order, suggest them and let the user confirm or correct them before applying them. If the lookup finds nothing or the user declines the suggestion, keep any details already established and ask only about what is still unresolved.

- If the intended delivery coordinates are known but full details are not, use `estimate-delivery` to ask Grubhub for fees and tax before showing the cart card. For pickup without full details, use `estimate-pickup`. Report only the amounts Grubhub returns; say when an amount is not available yet. These commands replace existing fulfillment details, so do not run them over a complete setup. Checkout still needs `set-delivery` or `set-pickup`. If the delivery destination is unknown, show the cart and ask for the address so Grubhub can price it.

## Edit existing lines

- Cart edits through `clicked_update_cart` with `execution_mode: "direct"` run on the server and return their outcome to the client. Do not repeat these mutations through an agent turn.

- Clients that omit `execution_mode` hand quantity edits to the agent instead. A cart-update handoff is a request to apply the changes, not a completed-action receipt. Follow the workflow below to set the requested final quantities, verify the outcome, and present the updated cart.

- Before applying an edit, run `/opt/hatch/bin/grubhub cart-snapshot` for the current lines and revision. Target the returned line `id`; two lines for the same dish can have different choices. Clarify ambiguous requests and let Grubhub group identical configurations.

- Generate a UUID for `mutation_id` and use the fresh cart `revision` as `expected_revision`. Send desired final quantities, not increments. In `cart_quantities`, `product_id` identifies the existing cart line.

```bash
/opt/hatch/bin/grubhub update-cart --request-json '<request>'
```

- Omit `configuration` for quantity-only changes. To change modifiers, read current dish details with `--all-choices` and send the complete selected configuration while preserving choices the user did not change. Quantity zero removes the exact line and must omit configuration.

- `update-cart` rejects a configuration that drops a saved choice the dish card does not show, with `configuration_invalid`. To change or remove such a choice, add the dish again with the same quantity and the complete new selection, then remove the old line.

- For a request to empty the cart, do not show a cart card before or after the edit. If the cart is already empty, say so without making a change. After an edit, confirm the cart is empty in text only if readback verifies it. If items remain or you cannot verify the result, explain that in text instead.

- `applied` means provider readback verified the result: follow the cart display rules above. `conflict` means reread the cart before proposing another edit. `rejected` means this attempt applied no change. `reconciling` means the outcome may be partial or unconfirmed: report that uncertainty and inspect the cart. Recover a lost response only with the exact original request and mutation ID; do not retry uncertain writes under a new ID.

- `checkout_pending` means an earlier order submission is unresolved. Run `checkout` to reconcile that attempt before changing or replacing the cart.

<!-- grubhub-scheduling-only:start -->
## Order time

- An order is for as soon as possible unless its cart has a time. Bring the time up yourself: before any order is placed, say when it will arrive or be ready, as the restaurant's estimate for an order placed now or as the scheduled time.

- When the user gives an exact time before dishes are added, set it first with `set-time --at <restaurant-local time> --restaurant-id <id>`. It starts the cart for that time, so each dish is checked against it. While the cart has no dishes, `set-time` and `order-times` need `--restaurant-id`; `order-times --pickup` lists pickup times, since an empty cart doesn't say how it is fulfilled. If an add returns `unavailable` for a dish the user wants at a later time and the cart has no time yet, set the time this way and add the dish once more.

- When a restaurant is closed now, dishes can still be added. The add holds the cart for the restaurant's next opening and returns `order_time` with `status: held` and `scheduled_local`; an Add click on a dish card holds it the same way without saying so. A hold is not the user's choice: `bill` shows it as `time_chosen: false`. Tell the user the restaurant is closed now and when it opens.

- A cart on hold (`time_chosen: false`, or `checkout` returns `time_not_chosen`) needs the user's time before checkout. Run `order-times`, adding `--from <restaurant-local time>` when the user hinted at a time. The restaurant may have opened since the hold: when `open_now` is true it takes the cart's delivery or pickup order right now, so say so and ask whether the user wants the order as soon as possible or at a later time; otherwise say it is not taking that kind of order right now and ask when they want it. Offer the returned `times` as reply choices with `muse.create_options`, using each `label`, without also listing them in your message. `earliest` is the first time the restaurant can do. The user can also type another time. Offer only returned times; if `times` is empty, ask for a time and let `set-time` check it.

```bash
/opt/hatch/bin/grubhub order-times
/opt/hatch/bin/grubhub order-times --from 2026-11-19T12:00
/opt/hatch/bin/grubhub order-times --restaurant-id <returned-id> --pickup
/opt/hatch/bin/grubhub set-time --at 2026-11-19T12:30
/opt/hatch/bin/grubhub set-time --at 2026-11-19T12:30 --restaurant-id <returned-id>
/opt/hatch/bin/grubhub set-time --asap
```

- Set the time the user picked with `set-time --at`, passing that time's `at`, or the time they typed as the restaurant's local `YYYY-MM-DDTHH:MM`. `time_set` returns `scheduled_local`; say that time back and name the time zone when it differs from the user's. `refused` with `when_for/invalid-notopen` means the restaurant takes no orders for that time: offer other times from `order-times --from`.

- `set-time --asap` returns the cart to as soon as possible, which also ends a hold. Use it when the user wants the order now and the restaurant is open.

- Never move an order between now and a later time, or change its time, unless the user asks or agrees. Don't use a Muse task to place an order later.

- Say once, before the purchase approval, that Grubhub charges the card when a scheduled order is placed, not when it arrives. Say it in the message that asks for the time, or when you confirm a time the user gave: after the time is set, `checkout` can follow in the same turn. The approval card shows the scheduled time. After `placed`, confirm the time from `scheduled_local`, and say until when the order can still be changed or cancelled, from its `cancel_until_local` in `scheduled-orders`.

- Set up order updates for a scheduled order when `checkout` returns `placed`, with the `order_id` and `scheduled_for` it returned, as [the order monitor](references/order-monitoring.md) describes. Don't wait for `order-status` to list the order. Updates then start about an hour before the scheduled time, and a cancellation is told sooner. Say when the updates will start.

- `scheduled-orders` lists the orders placed for a later time that are still to come, each with its `cart_id`, `order_id`, restaurant, `scheduled_local`, total and `cancel_until_local`, the time until which Grubhub takes a change or a cancellation. After that the order is with the restaurant and leaves this list. Use it when the user asks what is scheduled, and to find the order they mean before changing or cancelling it.

- Cancel a scheduled order only at the user's request. Before `cancel-scheduled --cart-id <cart-id>`, name the order's restaurant and time and get the user's yes, unless their message already named that exact order: the cancellation takes effect at once. `cancelled` means Grubhub accepted it: say so, and that any refund is Grubhub's to make, without promising or predicting one or an amount. Then stop that order's updates, so the cancellation the user asked for is not reported again as news: disable the hook `grubhub-order-<order_id>`, with the `order_id` of the returned `order`, as [the order monitor](references/order-monitoring.md) describes. With no `order_id` or no such hook, leave the hooks alone. `not_approved` means the user declined and the order stands. `refused` means the order was not cancelled: say that and point the user to the Grubhub app. After any other error, run `scheduled-orders` and say whether the order is still listed, pointing the user to the Grubhub app if it is; don't run the cancel again.

- Change a scheduled order's dishes or time only at the user's request, with `edit-scheduled --cart-id <cart-id>`. It reopens the order as the cart: change it with the cart commands and `set-time`, read the bill, then run `checkout`, which saves the changed order. `placed` with `changes_saved` means Grubhub took the changes: confirm the new dishes or time from it. Any difference in the charge is Grubhub's to settle, so don't predict a refund or an extra charge. When the user drops the changes, run `revert-scheduled`, which closes the order as it was.

- A reopened order's bill has `saves_without_purchase_approval`. When it is `true`, `checkout` saves the change with no purchase approval, so first tell the user what changes and the new total and get their yes, unless their message already asked for exactly that change. When it is `false`, the user approves the change on a purchase approval that shows the total before it beside the new one.

- Grubhub does not say what happens to an order left open for changes, so settle every change with `checkout` or `revert-scheduled` in the same conversation; if the user pauses, ask which. An order that `scheduled-orders` marks `open_for_changes` is still waiting for one of the two: settle it before other Grubhub cart work. `cart_in_progress` from `edit-scheduled` means the current cart still has dishes: finish it or remove them first.

- If `edit-scheduled` returns `refused` or an error, treat the order as unchanged: say Muse couldn't open it for changes, and offer to cancel it and place a new one, or point the user to the Grubhub app.

- After a change moved the order's time, set its updates up again with the new `scheduled_for`, as [the order monitor](references/order-monitoring.md) describes: that moves them to the new time.

- For a scheduled order's status, run `order-status --order-id <order_id>` with the `order_id` from `checkout` or `scheduled-orders`; `order-status` alone also finds it when it is the latest order placed. Order history lists the order only once it goes to the restaurant, about when its `cancel_until_local` passes, so `orders` does not show it before that. Until then its tracking reads `UNCONFIRMED`, which is normal for an order waiting for its time: say it is placed and scheduled for `scheduled_local`, not that it is unconfirmed or delayed.

```bash
/opt/hatch/bin/grubhub scheduled-orders
/opt/hatch/bin/grubhub edit-scheduled --cart-id <cart-id>
/opt/hatch/bin/grubhub revert-scheduled
/opt/hatch/bin/grubhub cancel-scheduled --cart-id <cart-id>
```

- `unknown_scheduled_order` means Grubhub lists no such order still to come. It may already be with the restaurant, where Muse can no longer change or cancel it: say so and point the user to the Grubhub app.
<!-- grubhub-scheduling-only:end -->

## Checkout

- Check out only when the user asks to order.

- Before checkout, complete any missing fulfillment details using the cart delivery and pricing steps above.

<!-- grubhub-scheduling-off-only:start -->
- If the user asks to schedule a Grubhub pickup or delivery, or a command returns `scheduling_unavailable`, reply with one sentence: “Muse doesn't support scheduling Grubhub orders yet.” Offer alternatives only if asked. Don't use a Muse task to place the order later.
<!-- grubhub-scheduling-off-only:end -->

- Don't switch a scheduled request to an immediate order or change pickup to delivery (or vice versa) unless the user asks.

- Use the tip the user selected for this order; ask if none was specified. Never choose one or reuse a previous order's tip automatically.

- `saved-cards` lists the cards saved in the user's Grubhub account. With one saved card, pass it to `use-card` without asking; the order approval shows the card before anything is charged. With several, ask which one to use. Only saved cards can pay through Muse; the user adds cards in the Grubhub app. Never ask for a card number.

<!-- grubhub-credit-line-only:start -->
- When the bill's `allowed_payment_types` include `CORPORATE_LINE_OF_CREDIT`, the user's employer gives them meal credit on Grubhub. `credit-lines` lists the ones the cart can use: each has a `name`, what is `available`, the `order_types` it is limited to, and whether it needs an `expense_code`. Offer the one marked `default`, or ask which one when there are several, and ask for the expense code when it is `required`.

- `use-credit-line --id <id>` puts the credit line on the cart for what the order costs now, up to what it has available. Add `--expense-code` when the company asks for one, and `--amount` when the user wants it to pay less. The bill then shows what it pays as `charges.credit_line`, and `charges.total` is what the card pays. A credit line that pays the whole order leaves `charges.total` at $0.00, and the bill's `payment.balances_pay_all` is `true`: such an order needs no card. Pricing the cart again keeps it paying what the order costs, up to what it has available and any `--amount` the user set, with the same expense code; the bill's `credit_line_update` says when that changed what it pays. `remove-credit-line` takes it off.

- A `refused` change lists Grubhub's reasons, such as an order outside the credit line's days, hours, places or order types: say why in plain words and continue with a card. `credit_line_not_attached` means the credit line that was on the cart came off and the new one did not go on, so the card pays everything: say so.

```bash
/opt/hatch/bin/grubhub credit-lines
/opt/hatch/bin/grubhub use-credit-line --id <id> --expense-code <code>
/opt/hatch/bin/grubhub remove-credit-line
```
<!-- grubhub-credit-line-only:end -->

<!-- grubhub-balances-only:start -->
- `account-credit` lists the user's own Grubhub balances: `grubhub_credit` (such as Grubhub+ cashback, the Grubhub+ delivery credit, or credit from Grubhub's customer care) and `gift_cards`. Each has an `id`, a `name`, its `balance`, and any `expires` date or `only_for` (`delivery` or `pickup`) limit. With a cart it also has `usable` for that cart and `on_cart`, what it pays now. It is the read for a user who asks about their Grubhub credit, Grubhub+ cashback or gift cards, or wants to pay with them.

- `use-account-credit --id <id>` puts one balance on the cart when the user wants it. Several can pay for the same order. Grubhub decides what each pays, using gift cards one after another, and the bill shows it as `charges.grubhub_credit` and `charges.gift_card`. `charges.total` is what the card pays; when the balances pay it all it is $0.00, and `payment.balances_pay_all` is `true`: such an order needs no card. `account_credit_not_for_this_order` means its kind or its `only_for` limit doesn't fit this order. `remove-account-credit --id <id>` takes one off.

- `add-gift-card --code-stdin` adds a gift card the user gives you to their Grubhub account, which spends the code. Pass the code only in the `stdin` field of `muse.exec`, never on the command line, and don't repeat it in replies. `gift_card_added` lists the account's gift cards, each with its `id` for `use-account-credit`. A `refused` result carries Grubhub's reasons, such as a code it doesn't know or one already used. A gift card is named by its balance and the last characters of its code.

```bash
/opt/hatch/bin/grubhub account-credit
/opt/hatch/bin/grubhub use-account-credit --id <id>
/opt/hatch/bin/grubhub remove-account-credit --id <id>
```

```json
{
  "command": "/opt/hatch/bin/grubhub add-gift-card --code-stdin",
  "stdin": "<the gift card code the user gave>"
}
```
<!-- grubhub-balances-only:end -->

<!-- grubhub-credit-line-only:start -->
- Ask for what checkout still needs one question per message: the delivery or pickup details first, then the tip, then the company credit line when the bill allows one (run `credit-lines` for it), then the card when several are saved and the order needs one. Wait for each answer before asking the next. Reply options you offer answer only that question.
<!-- grubhub-credit-line-only:end -->

<!-- grubhub-credit-line-off-only:start -->
- Ask for what checkout still needs one question per message: the delivery or pickup details first, then the tip, then the card when several are saved. Wait for each answer before asking the next. Reply options you offer answer only that question.
<!-- grubhub-credit-line-off-only:end -->

<!-- grubhub-balances-off-only:start -->
- `checkout` returns `not_ready` with reason `balances_unavailable` when company credit, Grubhub credit or a gift card is on the cart: this account pays by card. `remove-credit-line` and `remove-account-credit` take them off the cart, and the next `checkout` asks the user to approve the whole total on the card.
<!-- grubhub-balances-off-only:end -->

<!-- grubhub-scheduling-only:start -->
- When the cart is on hold, the order time is one of those questions: ask it after the delivery or pickup details, which decide the times the restaurant can do, and before the tip.
<!-- grubhub-scheduling-only:end -->

<!-- grubhub-balances-only:start -->
- When a bill with no payment shows `saved_card_count` 0, and the user has no company credit, Grubhub credit or gift card that pays the whole order, say now that placing the order will need a card saved in the Grubhub app, so the user can add one while the cart is built. Don't repeat this at every step.
<!-- grubhub-balances-only:end -->

<!-- grubhub-balances-off-only:start -->
- When a bill with no payment shows `saved_card_count` 0, say now that placing the order will need a card saved in the Grubhub app, so the user can add one while the cart is built. Don't repeat this at every step.
<!-- grubhub-balances-off-only:end -->

- Whenever you show a bill, lead with the total on its own line, even for a read-only or incomplete bill. Use `charges.total`, or say the total is not available yet. Give a short itemized breakdown below it. Name the restaurant with its `restaurant_address` when the bill gives one, so a wrong location is caught before checkout.
  - List the available subtotal, fees, tax and tip separately. Use `charges.fees` as the full fee amount when available. Show any known delivery fee (`charges.delivery_fee`) or service fee (`charges.service_fee`) as components of that amount, not additional charges. If there is no combined amount, list the available fee lines without estimating their total.
  - Call each fee what `charges.fee_items` calls it. Don't rename a fee or explain one Grubhub doesn't name.
  - Omit missing amounts; don't calculate or guess them. Include fulfillment and any selected payment method. Explain any remaining requirements from Grubhub in plain words.

<!-- grubhub-offers-only:start -->
- Pricing the cart, for the bill, an estimate or checkout, puts on the offers Grubhub recommends for the cart as it is then and takes off the ones it no longer allows. The bill's `offers.applied` are on the cart: the discount is `charges.offer_credit` and `charges.total` already has it taken off, so list it as its own line.

- Bring up offers without being asked. Whenever you show the cart or its price, name the applied offer and the amount it takes off in one line. When the cart is close to the `minimum` of one of `offers.available`, say in one line how much more it needs for that offer. Skip offers marked `taken_off`: the user turned them down, and they won't go on by themselves. Don't list offers the cart is far from.

- `offers.status` `not_approved` means the user's cart permission stopped the offer change: say so and leave the offers as they are. `pending` means Grubhub is still working out the offers for the cart's latest change: read the bill again before you quote the total. `blocked` means an earlier checkout is not settled, so the offers could not change: run `checkout` to settle it. `unavailable` means Grubhub's offers could not be read: don't mention offers. `offers.issues` are Grubhub's reasons for refusing an offer: say why in plain words, such as an order that is too small or not the user's first from the restaurant, and continue without it.

- Run `remove-offer` when the user wants the offers taken off. No offer goes back on this cart until the user asks; the bill marks them `taken_off`. `apply-offer` puts Grubhub's recommended offers back on. Both return the new bill.

```bash
/opt/hatch/bin/grubhub remove-offer
/opt/hatch/bin/grubhub apply-offer
```
<!-- grubhub-offers-only:end -->

- When the bill's `issues` say the order minimum isn't met, tell the user the restaurant's delivery minimum. It is `delivery.order_minimum` in `availability` for that restaurant with the delivery coordinates.

- `checkout` asks the user to approve the exact order, rechecks the bill and submits once. The user's request to order is not that approval. Never replace native approval with chat confirmation buttons or treat a chat reply as payment approval. `placed` returns the order number.

- `not_placed` returns Grubhub's reason codes in `issues` (`payment_type/invalid-notaccepted` means the card was not accepted for this order) and `refused_attempts_for_this_cart`; the bill then carries `last_checkout_refusal` with the same codes. Tell the user the reason in plain words, and do not send the same order again with the same card unless they ask.
- `not_approved`, `not_ready`, `terms_changed` and `not_placed` mean nothing was ordered. For other `not_ready` reasons, explain the returned message and bill requirements. On `terms_changed`, show the returned bill as described above and ask again.

- `unconfirmed` means the order may have been placed: tell the user. Running `checkout` again only rechecks that attempt and never submits it twice. Once the cart has stayed open for 10 minutes, it reports `not_placed`. After `not_placed`, the next `checkout` is a new order that needs the user's approval again.

- `refused` means Grubhub didn't accept that change, and nothing changed. Tell the user why, and don't send the same change again. Never tell the user that Grubhub "refused" or "rejected" something; say what didn't go through and what it needs ("the order didn't go through because there's no card on the account").

## Orders

- For any question about an order's status, run `order-status`, not `orders` or the cart commands. Without `--order-id` it checks the latest order. For a specific earlier order, pass its order ID or order number; use `orders` to find it if needed. Use `order-status --help` for syntax.

- Share the latest tracking update (`latest_tracking_event`) and the estimated delivery or pickup window Grubhub provides (`estimate.from_local` to `estimate.until_local`). If only UTC times are available, label them as UTC. Don't guess at details missing from the result. `delivers_with` says who brings a delivery: `grubhub` (a Grubhub courier; the feed reports the drop-off) or `restaurant` (the restaurant's own driver; the feed ends when the restaurant hands it off, so there is no drop-off update). When it is `restaurant`, say so once when the order is placed or first asked about, so the user knows the last update will be "on its way".

- Read the tracking stage, not the history state, and put it in plain words: `ORDER_PLACED`, `STARTED`, `CALLING` and `UNCONFIRMED` mean the order is waiting for the restaurant; `CONFIRMED`, the restaurant accepted it; `READY_FOR_PICKUP`, `PICKUP_READY` and `MANAGED_FOOD_IS_READY`, the food is ready; `DRIVER_ASSIGNED`, a courier is assigned; `OUT_FOR_DELIVERY` and `READY_FOR_DELIVERY`, it is on its way; `COMPLETE`, the restaurant has finished it and handed it off, so a delivery is on its way (restaurants that deliver themselves post nothing after this) and a pickup is ready; only `DELIVERY`, `PICKUP` or `FULFILLED` means the user has it. Never call a `COMPLETE` order delivered or complete.

- `orders` lists recent orders. `no_orders` means the account has no Grubhub orders yet, and `unknown_order` means Grubhub has no such order for this account. `diner_unknown` means Muse has not built a Grubhub cart for this account yet, so it cannot read orders.

- After `checkout` returns `placed`, or `orders` shows the order went through after `checkout` was unconfirmed, set up order updates as [the order monitor](references/order-monitoring.md) describes before your final confirmation; Grubhub doesn't push order updates to Muse. Follow it when the user asks to stop or resume updates. Never place the order again to fix updates.

- `order-details` shows a past order's dishes with the choices the diner picked, as labels and as `selected_options` for `add-to-cart`. Use it for "my usual" or "like last time" when the user wants only some of that order, or wants it changed.

- `reorder` rebuilds a past order as the cart with the dishes Grubhub still offers and the old delivery or pickup details, but no card. Review the returned cart with the user, then continue with payment. `cart_in_progress` means the current cart still has dishes: finish it or remove its dishes first.

<!-- grubhub-address-changes-only:start -->
## Saved addresses

- `add-address`, `update-address --id <id>` and `remove-address --id <id>` change the delivery addresses saved in the user's Grubhub account, for a user who asks to keep, correct or remove one there. The `id` is the one `addresses` gives each address. An address for a single order goes to `set-delivery` alone.

- `add-address` takes a `--label` such as Home or Work, the street, city, state and postal code with the coordinates from `map.geocode`, and the phone number for deliveries there. Grubhub saves no address without a label and a phone number. Ask what to call the address when the user hasn't said. For the phone, use the one the user gives, or suggest one from `last-contact` or another saved address and let the user confirm it. `update-address` changes only the details it is given and keeps the rest of the address; a new street, city, state or postal code comes with its new coordinates, and an empty `--street-address2` or `--instructions` clears the unit or the instructions.

- `address_added` and `address_updated` return the address as Grubhub saved it, with its `id` and the coordinates Grubhub placed it at, and `address_removed` returns its `id`. `refused` means Grubhub didn't take the address as given and nothing changed; `issues` names what it didn't take when Grubhub says, such as `phone/invalid` for the phone number. `unknown_address` means no saved address has that `id`, so read `addresses` again. `diner_unknown` applies here as it does for orders.
<!-- grubhub-address-changes-only:end -->

## Favorites

- `favorites` lists the user's favorite restaurants with their availability. `add-favorite` and `remove-favorite` change the list after the user approves. `diner_unknown` applies here as it does for orders.

## Related skills

- [Food Ordering](/opt/muse/skills/food-ordering/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
