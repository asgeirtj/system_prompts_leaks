# Uber Eats

- Use the user’s linked Uber Eats account to find nearby restaurants and dishes for delivery or pickup, browse menus, and build a cart. The user reviews and approves each order placed through Muse on the checkout card.

## Connect

- Run `status`. If it reports `not_connected`, use the returned `connect_url`. If a command requires connection and gives no link, run `authorize-url` and use its `connect_url`.
- Put `[Connect Uber Eats](<connect_url>)` on its own line in the chat reply, replacing `<connect_url>` with the exact returned link. Put any explanation on a separate line so Muse renders the Connect card. After the user finishes linking, check `status` again before continuing.
- If Uber returns `identity_required` for a connected account, explain that Uber could not use this account and offer to reconnect. Use the confirmation link from `disconnect` when the user requests disconnection.

## Use tools

Run `/opt/hatch/bin/uber-eats <tool> --arguments-json '<json>'`. Use `<tool> --help` for the reviewed inputs. For catalog reads, add `--json-output-file <file>` and save each response to its own file.

## Choose a location

- Ask whether the user wants delivery or pickup when they haven't said. Keep `fulfillment_type` and the location consistent across `search`, `get_store_menu` and `search_store_menu`. For pickup, pass the chosen search location as `address` and omit `address_id`.
- Before the first delivery search, call `get_user_addresses`. Ask which destination to use when it's unclear. For a saved destination, pass only its `address_id` as the location for all three commands. If the user explicitly asks to browse at an unsaved location, pass the address they confirmed as `address`. Never infer a destination from their device, profile or IP.

- Use an existing saved destination when it matches. When the user wants delivery to an unsaved address, show the full address and ask whether to save it as their current Uber Eats delivery address and continue the requested search. Keep the reply focused on that confirmation. If you include a suggested action, show just the affirmative save-and-search action. Once they confirm, call `add_address` and continue with the returned `address_id`. For a standalone request to save an address, confirm the address and the change in chat before calling `add_address`. Include apartment, delivery instructions and a label only as supplied. For a Home or Work label, confirm that it will replace their existing address with that label.

- When the user confirms saving the delivery address they were browsing for an item they tried to add, call `uber-eats add_address` with `for_product_id` in `--arguments-json`. Copy its value from `selected_product_id` in the original Add receipt. If the user also asked to add the item, wait for the save to succeed, then run `add-to-cart` once with the receipt’s product ID, quantity, and configuration. If the user chooses a different delivery location, refresh the dish’s availability there.

- If Uber returns `address_not_saveable`, ask the user to add the address in the Uber Eats app, then refresh `get_user_addresses`. If a save times out or its result is unclear, check the saved list before offering to try again.

## Search and inspect menus

- For nearby restaurants or dishes, call `search` with the user's query. The saved file contains restaurant rows and matching dish rows under `shopping_results.products`. Use those matches to choose restaurants or recommend individual dishes. For either menu command, copy the restaurant's `store_id` from `result.merchants`. The card's `merchant_id` also includes the search context. Use filters such as `has_offers` only when requested.
- For items at a known restaurant, read `get_store_menu`. Select matching dishes from the returned menu, using descriptions, availability, and the user's preferences. Read a truncated subsection with its `subsection_id` when needed.
- For a large menu or a search across several menus, use `search_store_menu`. Select dishes from the saved search results, which include prices and photos when available. Page with the next offset when Uber reports more matches.

- When delivery cost matters, mention any relevant Uber One benefit returned for the linked account. The delivery fee in search is before Uber One. For the exact benefit and spending minimum, read the store’s menu with the same destination and fulfillment type. Use Uber’s wording for the conditions. For pickup, use the benefits returned for pickup.

- When calling `search` or `search_store_menu`, include the user’s dietary preferences and ingredient exclusions in the tool’s `intent` field. Use restaurant categories and dish names to find candidates, then check the menu descriptions.
- When preparation or customizations affect whether a dish fits, call `get_items_details` with `store_id`, the same `fulfillment_type` and an array of `item_ids` even for one dish. Omit `address` and `address_id`. To keep dishes selectable, pass the menu's `shopping_results.merchant_id` as `native_merchant_id`.
- If a dish’s suitability is unclear, name the ingredient or preparation detail the restaurant would need to confirm. For an allergy, advise the user to confirm ingredients and cross-contact even when the menu offers an ingredient removal.

## Present restaurants and dishes

- For a broad meal or cuisine request, lead with one ranked list of restaurants in the shopping results widget so the user can browse their menus. For a specific dish or drink, lead with matching items across restaurants. Follow the user’s stated preference when they ask for places, individual items, or separate lists.

- When a promotion helps explain a recommendation, mention it alongside the restaurant or dish. Use Uber’s offer title and keep any conditions it includes. Describe a deal as applying to a specific dish when Uber lists it on that item. If the user asks about deals, include other relevant offers from the results even when the card shows just one.

- Rank the closest matches to the user's request and preferences first. Pass the saved CLI files as `result_paths` and the ordered entry IDs as `selected_ids` to `shopping.resolve_results`. For a dish use its `product_id`; for a restaurant use its `result_id`. If a dish appears in both files, list the details file before the menu-search file in `result_paths`. Keep `selected_ids` in the order you want the dishes displayed.

- For each restaurant you present, pick up to 10 available dishes that fit the request, best matches first. Use matching dishes from `search` when they’re sufficient. Read the restaurant’s menu when you need more choices or details. Give the picks a short heading explaining why they fit and keep dishes with the same heading together. If there are no good matches, show the restaurant with its regular menu.
- Write the picks to one file shaped like `{"kind":"connector_featured_items","featured":[{"merchant":"<restaurant result_id>","items":[{"id":"<dish product_id>","heading":"<heading>"}]}]}`. Include it and the source files for the restaurants and dishes in `result_paths`. Pass the ranked restaurant `result_id`s as `selected_ids`. Each restaurant’s menu opens with its featured dishes first.

- Pass the resolver's returned `path` to `shopping.create_shopping_results_widget` and present its widget once. The chat preview and **View all** share that selection. A restaurant opens its menu; a dish opens at the selected restaurant. Search again if the user reconnects and an earlier card can no longer be opened.

## Dietary needs and required choices

- When the user mentions a food allergy or dietary restriction, first help them assess their options using what the restaurant’s menu discloses. Point out dishes or customizations that appear to fit, and explain any uncertainty that matters for their choice. In the same reply, advise them to confirm directly with the restaurant before ordering.
- When you choose a required option for the user, including when you apply a menu default, tell them in that reply which option you chose on their behalf and that they can change it.

## Create or change a cart

- Use a single draft per restaurant. Call `add_to_cart` with the selected store, item, section, subsection, quantity and explicit fulfillment type. For delivery, pass the `address_id` the user chose from `get_user_addresses` or just saved with `add_address`.
- When confirming an Add, briefly mention any items you can verify were already in that restaurant’s cart before the Add and that you haven’t already added or reviewed with the user in this conversation. Name them if there are only a few.
- For a dish picked from a menu, check the current details first. Ask about required groups, show preselected options, and send the full selected modifier tree, including defaults to keep. For nested options, send `child_customizations`. Use the provider's IDs.

- Apply the offered customization that matches the user’s stated dietary request, even if Uber marks it optional or free. If several options fit and the user hasn’t chosen among them, ask which they prefer.

- The first successful Add returns `draft_order_id`. Keep it for later calls at this restaurant. Read the cart with `get_cart` after an external change. If a write times out or reports an unverified result, read the known draft before taking another action. If the first Add returned no draft ID, ask the user to check their Uber cart before trying again.
- Use `update_cart` to set an existing line's positive quantity or replace its complete selection. Use `remove_from_cart` for zero quantity. Both use `shopping_cart_item_id` from the current cart. A native Add or edit that already returned a receipt has already sent the change.
- On a verified change or a request to view the cart, use `shopping.read_cart` with `provider: uber_eats` and the returned `cart_id` (the draft order ID). Pass its `cart_ref` to `shopping.create_shopping_cart_widget`. If a native action already returned a widget, use that widget once. Each line's price is its total after item promotions. Show Uber's subtotal and savings separately.
- To change pickup, delivery or the delivery destination, read `get_checkout` for the same draft. Use `update_checkout` with one entry in `checkout.fulfillment.methods`. Set `type` to `pickup`, or to `delivery` with the chosen `address_id` as `selected_destination_id`. Read back the same checkout to confirm the destination and revised total.

## Past orders and reorder

- Use `get_past_orders` for completed orders, newest first. Match store and item names and clarify ambiguous matches. Use `limit: 1` for the last order. Increase the default limit of 10 up to 50 to look further back. Filter dates only for a timeframe in the current request. For a local period, use the inclusive UTC days it overlaps and check each placement time in the user’s time zone. Ask if the time zone is unknown.

- Confirm the items and pickup or delivery, using the previous order as the starting point. For delivery, show the matching saved address from `get_user_addresses`. If it’s gone, ask where to deliver and follow the address-saving instructions above.

- Read any `active_draft_order_id` with `get_cart` and use that draft for the Add. Tell the user which items were already there and offer to remove them. Ask before changing the cart’s fulfillment or destination. Pass the selected history items directly to `add_to_cart` in one call, preserving quantities, repeated options and nested choices.

- Verify the additions with `get_cart` using the returned `draft_order_id`. Quote today’s total for the whole cart from `get_checkout`. Offer a menu search for an unavailable item. For changed options, read `get_items_details` and ask the user to choose again. Check a known draft for partial additions before retrying a batch.

## Before you submit

- When the user taps **Start checkout**, use that cart’s `draft_order_id`. For checkout in chat, use the cart for the restaurant the user named or the cart you just reviewed together. If more than one cart could match, ask which one they want to check out. Read `get_cart` and `get_checkout` for that cart. Before opening the approval card, state Uber’s current total in chat and briefly break it down into the item subtotal, discounts, tax, delivery fee, other fees, and tip, as applicable.
- When `get_checkout` returns `payment.use_balance: true`, briefly mention in the checkout summary that Uber uses any available balance first and charges the remainder to the saved payment method.

- When explaining an applied discount, use its title and `formatted_amount` from `discounts.applied` when available.

- Offer the options reported by Uber. Use `update_checkout` to switch the same cart between pickup and delivery. When switching to delivery, pass the saved address ID as `selected_destination_id`. For delivery, you can also change the destination, Standard/Priority option, or tip. Use Uber’s tip option ID, or `custom_amount` in minor units. Change `payment.use_balance` only when the user chooses it. Pickup takes no destination, delivery option or tip. Read `get_checkout` again after changes.
- For `incomplete` or recoverable messages, resolve the missing choices and refresh `get_checkout` before requesting approval.
- If `get_checkout` returns messages with severity `confirm_with_buyer`, share their text together in chat before opening the approval card.

## Submit

- When the user taps **Start checkout** or asks to check out in chat, call `complete_checkout` to open the approval card. Pass the cart’s `draft_order_id` and the `quote_id` from the `ready_for_complete` response to `get_checkout`.
- Report an order as placed when Uber returns `completed`. Share its `order_url` or use `get_order_status` with the same draft to obtain the receipt link. Tracking continues in Uber Eats.

## Hand off or recover

- When the user asks for help with an Uber Eats order, including refunds, missing items, or unexpected charges, lead with a link to [Uber Help](https://help.uber.com/) and mention the **Help** section in the Uber Eats app. Offer any troubleshooting or follow-up questions after that referral. For tracking requests, also share the order link when available.

- For `requires_escalation` or `review_unavailable`, share the verified `continue_url` as **Continue in Uber Eats**.
- For `total_changed`, read the new quote and request fresh approval. For an uncertain submission, read the same checkout to reconcile before retrying. If it is already completed, share its receipt. Reuse the same reviewed attempt only for the identical order.

## Related skills

- [Food Ordering](/opt/muse/skills/food-ordering/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
