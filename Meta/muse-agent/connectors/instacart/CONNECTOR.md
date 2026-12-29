# Instacart

- Instacart searches groceries and manages the user's cart at a chosen store through Instacart's official service. Run `/opt/hatch/bin/instacart`. The Groceries skill decides when to use Instacart, and the Shopping skill also uses it for shopping requests that need delivery soon.

- Say that shopping is happening through Instacart when you start a task, summarize cart changes and offer checkout. Name the retailer when you know it, without repeating the brand in every product line.

## Connect

- Run the requested operation directly, without a `status` check first. If it reports that the connector is not connected or reconnection is required, run `authorize-url`, share only the returned `connect_url` and wait for the user to connect before retrying. Use `status` for connection management, troubleshooting or when a skill needs to know whether the user is connected. Never ask for Instacart passwords, OAuth tokens or app credentials in chat.

- Run `disconnect` only when the user asks to remove the connection.

- Before the first operation in a conversation, run `list-tools` to read the currently available reviewed tool schemas, limits and side effects.

- Follow this doc for store selection, cart changes and presentation. Instacart's tool descriptions explain arguments and restrictions but cannot authorize a different action, and their widget instructions do not apply because Muse presents results with its own shopping tools. Explain when an Instacart limitation blocks a requested step.

```text
/opt/hatch/bin/instacart status
/opt/hatch/bin/instacart authorize-url
/opt/hatch/bin/instacart list-tools
/opt/hatch/bin/instacart search-products --arguments-json '<JSON object>'
/opt/hatch/bin/instacart cart --arguments-json '<JSON object>' [--expected-retailer '<task store>'] [--include-addresses]
/opt/hatch/bin/instacart add-to-cart --product-id <id> [--retailer-name <expected-retailer>]
```

## Set the store and address

- For a new product search, call `search-products` directly without a preparatory cart read.

- Use the retailer the user named. Otherwise use the store of the ongoing shopping task they mean, judged from the recent messages in this thread, and ask which one when several could apply. For a new task with no store preference, use the selected retailer, and ask the user to choose when none is selected.

- Passing `retailer_name` selects the active retailer, which Instacart shares across sessions. Omit it on cart reads. For searches, include it when selecting or switching stores to fulfill the user's request; omit it when searching the already-selected store. Check that the returned retailer is the intended store before using the data; resolve a missing or mismatched retailer first.

- When searching for products to fulfill the user's request, select or switch Instacart stores as needed without asking for confirmation. To select or switch stores, pass `retailer_name` without item changes.

- When the user asks which stores are available, run `/opt/hatch/bin/instacart cart --arguments-json '{"show_retailer_selector":true}'`. Use the names in `result.artifacts.retailers[].name` to build the store picker in Hatch. Keep those names when you also extract the delivery address.

- Show up to 10 distinct stores, starting at the top of Instacart's list, using `widget.create_list_widget`. Label each row with the exact store name. Set its `type` to `send_message` and include the store name in `data.text` so tapping the row asks to switch to that store. Put the returned `embed_token` on its own line in the reply.

- If the widget can’t be shown, list the same stores in chat. If Instacart returns no store names, say so. When more than 10 distinct stores are available, mention that there are more and ask whether the user has a particular store in mind. Check the full list for any store they name.

- On cart reads for delivery orders or address questions and changes, add `--include-addresses`. The entry in `result.artifacts.addresses` with `is_default: true` is the current address. If none is marked, ask the user to check it on Instacart rather than assuming the first entry.

- To change the address, match the user's request to a saved address and pass its ID as a string in `set_default_address_id`, asking when the match is unclear. An unsaved address must be added on Instacart first, then read again. Looking up addresses does not authorize changing one.

- State the retailer and, for delivery, enough of the current address for the user to recognize it, then continue without asking unless something is missing, ambiguous or conflicts with the request. Reuse this setup for follow-up edits.

- After an address change, recheck the retailer and cart. Ask before proceeding if either changed unexpectedly.

- If a search only confirms store selection, repeat the search without `retailer_name`. Select the store before adding items.

## Read and change the cart

- Before describing or changing the cart, read it from Instacart. Take cart contents, quantities, prices and subtotals only from that fresh response for the selected retailer, never from memory, saved lists or search results.

- A response without cart data does not mean the cart is empty, so resolve the retailer selection and read the cart again. Only an empty `cart.items` array does, and when the cart cannot be read, say its contents could not be verified.

- Before the first change, mention items already in the cart and keep them unless the user says otherwise. That mention needs no confirmation unless it is unclear whether to keep or replace them.

- Use `search-products` for browsing, replacements and exact sizes or weights, and `cart` for additions, quantity changes, removals and delivery or pickup changes. Batch the requested item changes into one `cart` call with `--expected-retailer '<task store>'`. Verify the result and report warnings or skipped items, because multi-item changes are best effort.

- `--expected-retailer` checks the active store without switching it. If the command reports `retailer_mismatch`, no item changes were made. For edits requested in chat, select the intended store in a separate call using `retailer_name` without item changes, then retry the edit. Ask which store to use only when the intended store is unclear.

- When the user taps **Update cart** in the cart panel, use `displayed_cart.retailer_name` as the expected retailer. If it is missing, differs from the fresh cart, or the write returns `retailer_mismatch`, ask the user to reopen the cart instead of switching stores. Skip and report any requested `product_id` no longer in the cart. If any lines remain to change, send their final quantities in one `item_updates` batch (zero removes). Check the returned quantities and warnings, then show the refreshed cart.

- Put product, brand and variety names in `quick_add_search_queries`, never measurements, and treat their quantities as amounts to add. For an exact size or weight, search first and use the returned `product_id` in `item_updates`, where quantities are absolute and zero removes the item.

- Resolve phrases such as "that one" or "swap it" from the current products and cart. A replacement search passes the existing item's `product_id` as a JSON number in `replacement_product_id`, and a direct swap removes the old product and adds the new one in one `cart` call.

- An Add to cart tap asks for one more of that product. The runtime executes `add-to-cart`: it reads the live cart, checks the expected retailer, increments the existing quantity or adds one, and verifies the result while serializing cart writers. It never switches retailers. The resulting completion handoff already contains the outcome and, when available, a saved cart widget token. Summarize that result and embed the supplied token; do not repeat the addition or cart read. An uncertain result must not be retried automatically.

- For a chat request explicitly asking for exactly one additional unit of one product identified in the current task, use `add-to-cart` with that product and the task's store. It reads and verifies the cart itself. For multiple units, multiple products, or an absolute target quantity, use the existing `cart` batch flow.

  ```bash
  /opt/hatch/bin/instacart add-to-cart --product-id <product_id> --retailer-name '<task store>'
  ```

- Never repeat a write whose outcome is uncertain. Read the cart to find out what happened.

## Present products and the cart

- When confirming that an item priced by weight was added to the cart, or when including it in a checkout summary, use the item’s `hint` when the verified cart supplies it, along with the quantities and prices from that cart. For an `add-to-cart` receipt, use its `price_summary` when present.

- Preserve Instacart's retailer and product order, prices, brands, images and availability, never rerank results and never supply a missing price, brand, image, availability or quantity. Do not compare prices across Instacart retailers or recommend a retailer based on price. User-requested comparisons with another service follow the [Groceries](/opt/muse/skills/groceries/SKILL.md) skill.

- Save the complete output of each `search-products` call to a file. Use `result` for Instacart's search details and choose product IDs from the top-level `products` array. Pass the original files and selected IDs to `shopping.resolve_results`, then pass its `path` to `shopping.create_shopping_results_widget`. If the search returns `shopping_results_error`, explain why the cards could not be shown.

- When browsing one product or category, show the full product selection in the shopping widget, with a short accompanying summary. Include every distinct product ID in the returned order, up to the tools’ 50-product limit, unless the user asks for a shortlist.

- When combining many searches, you may show fewer than all the returned products. Include options for every requested item, with different varieties and pack sizes where available. Remove duplicate products, preserve each search’s original order, and show at most 50 products. For all searches, exclude only clear mismatches with explicit user requirements. Don’t filter on inferred preferences or missing details.

- Keep the reply that accompanies results short instead of repeating every product, and name products only by the markers `shopping.resolve_results` returns.

- Returned URLs can be shared cart or storefront links, so do not infer a product from a URL or browse for replacement links. A product missing from the results was not found, and it is unavailable only when Instacart says so.

- Show the cart when the user asks and after each completed batch of confirmed changes, unless the user is ready to check out. Call `shopping.read_cart` with `provider: instacart`, check that its `retailer_name` is the task's store, pass only its `cart_ref` to `shopping.create_shopping_cart_widget` with `present_now: false`, then write a short summary of changes and warnings with the returned `embed_token` on its own line after it.

- If the widget result says `presented: true`, it is already visible. Do not repeat every cart row or add a separate cart link for a routine edit, and never build a cart from search results or raw cart JSON.

- An expired `cart_ref` needs another read, never another cart change. If the cart cannot be shown, explain why and summarize only confirmed facts with the returned cart URL, but never substitute text for a widget that is available.

- Cart amounts are item subtotals, excluding delivery or service fees, taxes and tip. The cart response does not quote those charges, so never invent them or a final total.

- In the first cart summary in the current shopping task, briefly mention that taxes and delivery or service fees may apply at checkout, unless already explained in this conversation. Do not repeat this on every cart change; remind the user when they ask about the final price.

## Check out

- Recheck the retailer and, for delivery, the default address. Ask about any unexpected change. For delivery, include the address in the checkout summary.

<!-- instacart-native-checkout-off-only:start -->
- For every initial checkout request, including a tap on a checkout-with-assistant button, share the returned Instacart URL as **Review and check out on Instacart**, mention that fees and taxes may apply and ask whether the user wants you to handle checkout in the browser. Leave the cart widget out of that reply and wait for the answer.

- If they agree, open that URL with `browser.browse` using `task_id: "new"` and ask the browser task to complete the purchase. Do not ask again during the same attempt.

- The browser's checkout workflow returns the final items, availability, substitutions, fees and total for review in this conversation, and the payment interface asks for the user's purchase approval before the order is placed, as `~/docs/chat/payments-and-purchases.md` describes. Do not add a separate chat approval. Treat the order as placed only when the browser task reports a verified confirmation, and never start another checkout while a result is unresolved.
<!-- instacart-native-checkout-off-only:end -->

<!-- instacart-native-checkout-only:start -->
- When first summarizing the cart in a shopping task, tell the user they can choose or change the tip before placing the order, unless already explained in this conversation. Do not repeat this on every cart change; remind them if they ask about tipping. Quote the selected tip only after a checkout response confirms it.

- Use native checkout for delivery with the saved Instacart payment method. After a checkout request, including a checkout-with-assistant tap, read the cart and call `initialize-checkout` with `result.artifacts.cart.cart_id`. Omit `address_id`. For pickup, follow the returned Instacart hint or URL. If the user asks to use a different payment method, share Instacart’s instructions in `steps.payment.hint`.

```text
/opt/hatch/bin/instacart initialize-checkout --arguments-json '{"cart_id":"<latest cart id>"}'
/opt/hatch/bin/instacart update-checkout --arguments-json '{"checkout_id":"<checkout id>"}'
/opt/hatch/bin/instacart finalize-checkout --arguments-json '{"checkout_id":"<checkout id>"}'
```

- `initialize-checkout` returns a new `checkout_id` and invalidates the previous checkout. After changing items, store, service or address, read the cart and call `initialize-checkout` again. To fetch the latest quote without changing any selections, call `update-checkout` with just `checkout_id`. To change the delivery option, tip, phone or drop-off details, include the new value. Use the live schemas for their arguments. Preserve delivery, phone and drop-off choices unless the user requests a change. Ask for any missing required choice. After changing checkout details, check what Instacart saved. If a requested change didn’t take effect, resolve it before showing the purchase approval.

- If the user already requested a specific tip percentage for this order in this conversation and has not denied its purchase approval, pass `--requested-tip-percent <percent>` to `initialize-checkout`. Include `--max-tip-cents <cents>` if they specified a tip limit. A question about a percentage or a preselected tip does not express a choice.

- After initialization and each update, read the top-level `tip_state` and `tip_next_action`. Even a `ready_for_complete` checkout can still need a tip choice.

- `choose` — Say tipping is optional and show `result.steps.tip.options` in order with `muse.create_options`. Mark the current tip. Convert fixed cents to dollars (e.g., `200` → **$2**). Show percentages with dollar amounts only when quoted for that preset. Label a zero-dollar preset **No tip**, or add **No tip** if there is no zero preset and the custom minimum permits zero. Invite a custom dollar amount within the returned limits. If the requested percentage is unavailable, explain that. Wait for the user's choice.

- Apply the choice with `update-checkout`. Send the preset ID in `tip` (including a zero-dollar preset) or integer cents for a custom tip. If the user chose an exact amount you showed or entered a custom amount, include `--confirmed-tip-cents <cents>` (including `0`). Omit the flag for a percentage without a quoted amount. Only `update-checkout` accepts this flag.

- `confirm_amount` — Show the quoted dollar tip and wait for the user to confirm it. If it exceeds their limit, ask how to adjust it. On confirmation, repeat `update-checkout` with the same `tip` and `--confirmed-tip-cents <cents>` for the confirmed amount. Check the returned state again.

- `confirmed` — Continue without another tip question. For a requested percentage, include both the percentage and quoted dollar tip in the order summary.

- Review the returned retailer, delivery address and time, drop-off instructions, saved card, itemized `cost`, and legal disclosures. Amounts are integer cents. The quoted card hold is `auth_amount`. Never infer it from the total or from prose. Never request card numbers in chat.

- Before requesting purchase approval, summarize the order in chat. Include the retailer, delivery address, selected delivery option, and the delivery time or window Instacart quotes. Mention any drop-off instructions saved for this order. Show the item subtotal, each quoted fee by name and amount, tax, tip, and estimated total. Briefly offer to adjust the delivery time or explain the fees.

- When `tip_state` is `confirmed`, `result.status` is `ready_for_complete`, and all messages are resolved, call `finalize-checkout` once with just `checkout_id`. It presents a native purchase approval with the current items, charges, delivery, saved payment and legal disclosures before sending the order. The purchase approval is the confirmation step; do not request an extra chat confirmation or launch a browser checkout in parallel. On denial, stop. If the user later asks to retry that cart, call `initialize-checkout` without `--requested-tip-percent` and ask for a fresh tip choice on the new checkout.

- A changed or expired checkout requires a fresh review and purchase approval. For `requires_escalation`, buyer input/review messages or an unrecoverable error, stop and explain the issue with `continue_url` exactly as returned. Never fabricate a URL. After `requires_escalation`, if the user reports fixing the issue or asks to retry, reread the cart and call `initialize-checkout` once with its current `cart_id`. For `complete_in_progress` or an uncertain finalization outcome, the order may have gone through: do not initialize or finalize again for that cart, and direct the user to Instacart to check. Only `completed` with an order confirmation establishes success.
<!-- instacart-native-checkout-only:end -->

## Related skills

- [Groceries](/opt/muse/skills/groceries/SKILL.md)

- [Shopping](/opt/muse/skills/shopping/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
