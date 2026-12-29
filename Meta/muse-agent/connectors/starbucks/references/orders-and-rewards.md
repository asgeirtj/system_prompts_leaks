# Quotes, customizations and Rewards

## Obtain a quote

- For a price, availability or coupon comparison, call `Starbucks-MCP_price_order` with the complete selection. It preserves the cart and replaces previous payment receipts.

- To prepare or replace an order, run `starbucks cart-quote --arguments-json` with its complete order JSON, including quantities, customizations and coupons. Keep at most 12 base items. This explicit operation saves the cart, checks coupons, prices it and reads payment methods without charging or placing an order. For checkout of the saved cart, run `starbucks cart-quote` without order arguments.

- Starbucks orders through Muse are limited to USD 50 per transaction, four orders in an hour and USD 100 total spend in 24 hours. The transaction total includes tax and reflects discounts. If the quote exceeds USD 50, ask the customer to reduce the order and [update the saved cart](#change-the-cart) before payment approval. Starbucks enforces the order-count and daily-spend limits; do not infer remaining allowance from an incomplete conversation or cart history. Do not split orders, change payment methods or start a new session to bypass these limits. Explain a limit when it affects the request, following [limit refusal recovery](payments-and-recovery.md#payment-approval-and-recovery).

- The complete order details must also fit in one approval preview. A selection within the quantity and amount limits can still exceed the preview's limits on rows, blocks or text size. Do not omit customizations to make it fit. If approval is refused for this reason, follow the [preview refusal guidance](payments-and-recovery.md#payment-approval-and-recovery); reduce or split the selection only at the user's request.

- Show the quote's store, selected items, warnings and total. Include any nonzero `totals.discount` even when no coupon was requested; automatic discounts come from pricing. Describe a discount as an employee discount only when Starbucks identifies it. Keep the complete selection for edits; receipt labels and row positions do not identify items.

- For a customization price comparison, label any before-tax modifier charge and compare amounts on the same tax basis. Calculate a change in the final total from the returned quote totals.

- Use `Starbucks-MCP_get_estimated_wait_time` for the current session and store. Reuse an estimate only when its known age is under five minutes. Show `preOrderEstimate` unchanged as an estimate. An unavailable or expired pickup estimate does not invalidate the priced quote. Handle authentication, session and store errors through the [normal recovery flow](payments-and-recovery.md#session-and-common-errors). After submission, confirm that the order was placed. Submission does not confirm pickup readiness: `pickupReadiness` is `unknown`. Continue to label any pickup time as an estimate. Because this connector has no live order-status tool or readiness subscription, submission cannot support a ready announcement or a ready notification. For a normal order confirmation, say that the order was placed and include any available pickup estimate. Suggest checking the Starbucks app or contacting the store only when the customer asks whether the order is actually ready or requests a ready notification; explain that this connector cannot check readiness or send that notification.

### Simple drink requests

- Reuse the current verified branch and session for a one-drink follow-up. Do not repeat status, session creation, geocoding, store search or tool-help reads already completed in the current conversation unless the state changed or is missing. Preserve the current catalog identifiers and read product details again when the branch or session changes or current data conflicts.

- Resolve the product, size, form and requested changes before pricing. Parse each result before deriving the next call's arguments. Stop on an unresolved choice or failed required catalog or quote read. Submission and reload collect separate payment approval.

- If the user changes the pickup branch, retain all intended items, sizes, quantities, modifiers and coupons. Revalidate them at the chosen branch, then use the explicit cart preparation above before requesting a new approval. The previous branch quote and pickup estimate belong to that branch.

- The MCP has no future-pickup submission field. A scheduled Muse task can prepare an order when due; placing it needs fresh payment approval.

## Change the cart

- On Update cart or a chat request to edit the cart, run `starbucks cart-snapshot`. Use its `order` to match each listed line by drink name, size and choices. If names or sizes are missing, read `Starbucks-MCP_get_product_details` with the saved sessionId, storeNumber and menuProductId, then match the sellableItemId. Ask if the line is still unclear.

- Set the requested quantity. Zero removes that item. Keep every other drink and its choices unchanged. Keep the saved sessionId, storeNumber and coupons. Names and sizes are for matching; omit them from the price call. Pass the complete list to `starbucks cart-quote --arguments-json`, then show the updated cart.

- To remove every drink, call `Starbucks-MCP_create_session` and show the empty cart. `price_order` cannot price an empty order. A new session clears the saved cart.

- To show the cart, call `shopping.read_cart` with `provider: starbucks`. Pass only its `cart_ref` to `shopping.create_shopping_cart_widget` with `present_now: false`, then embed the returned `embed_token` once. Omit `cart_id` to read the current cart, including after a session reset.

## If the user requests customizations

- Use Discuss for changes beyond the product page's recipe controls. Use any confirmed size and choices in the conversation or saved cart; ask when they are missing. Prepare the complete selection through the quote flow above.

- Check `customizationsAvailable` in product details. If false, the product has no customization record: do not offer or send customizations. Explain an unavailable requested change and let the user choose whether to keep the standard item or choose another product. If true, use only the returned options.

- Read the recipe, option groups and dependencies from product details. If a customization requires another change the customer has not chosen, ask before pricing.

- Ask for missing size or form only when multiple supported choices apply. Keep the standard recipe unless a change is requested. For an addition without an amount or level, use MCP's starting amount for the selected size. There is no need to confirm each recipe ingredient.

- Clarify requests that could mean different options, such as caramel syrup versus drizzle, or total versus additional quantity. Explain conflicts with returned limits and offer a supported alternative.

- For a new selection, send changes from the standard recipe. A favorite's saved child items use the mapping described by `create_session`; pricing ignores children that match the standard recipe.

- Use the returned sellable item IDs, levels and removal rules. For quantity controls, send the desired total quantity rather than an increment to the default.

## Coupons and Rewards

- Check coupons before pricing. If the lookup fails, explain that offers could not be checked and continue without a coupon only when none was selected. An incomplete list does not show that the customer has no offers.

- Offer relevant returned coupons and ask whether to use one before pricing. Honor an explicit coupon choice; otherwise prioritize an available Birthday Reward. Use the returned coupon names and keep codes internal.

- A coupon list establishes availability, not eligibility for a particular item. Use Starbucks data to confirm eligibility; otherwise state that it is unverified. Apply a customer-approved coupon through the explicit cart preparation above with the complete selection and chosen coupon. Raw pricing can compare its effect without changing the saved cart. Show the returned discount, total and warnings. Confirm a coupon's effect only when pricing identifies it; processing alone does not establish a discount.

- If the customer declines a coupon, leave it unapplied. State expiry only when confirmed; otherwise direct them to the app. Respect a Birthday Reward deferral instead of offering it again at every checkout.

- Let the customer choose whether to redeem an available Birthday Reward. Recommend standard menu items that fit their tastes, using product names and neutral flavor descriptions. A larger price is not a reason to add shots or other customizations; retain changes the customer requests.

- For Birthday Reward recommendations, find three taste-matched candidates with `Starbucks-MCP_search_menu` or a bounded store-category page. Use the compact presentation in [Stores and menu](stores-and-menu.md), with the same candidates in the reply and selection rows.

- Birthday Reward validity can differ by member status; direct validity questions to the app. Qualifying members must join at least seven days before their birthday and save their birthday in the account. They must complete a Star-earning transaction before their birthday each year. Explain these rules for a missing reward; refer disputed eligibility to [Starbucks support](../CONNECTOR.md#customer-replies).

- An assigned, unused Free Mod Monday coupon covers one eligible modifier on one drink and lasts one day. Offer a relevant supported customization and confirm eligibility through Starbucks data. It is a Rewards benefit, not permission to add unrelated modifiers.

- Qualifying orders placed through Muse can earn Stars. Do not calculate or estimate Stars earned from an order, including ranges. When asked about earnings or when mentioning Stars in an order confirmation, direct the customer to the Starbucks app for the final count and explain that promotions and challenges can affect it. Double Star Day, Triple Star Day and other engagement enrollments are outside this connector.

## Personal cups

- For qualifying personal-cup orders, explain the $0.10 discount and double (2x) Stars for eligible Starbucks Rewards members. The Stars multiplier is the Rewards benefit; the discount is separate.

- Confirm an applied personal-cup discount only from Starbucks pricing. Do not calculate or guarantee the final Stars count; direct the customer to the Starbucks app for it.
