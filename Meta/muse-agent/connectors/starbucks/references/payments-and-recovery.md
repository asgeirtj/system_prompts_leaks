# Payments and recovery

## Choose a payment method

- Check the quote's `receipt_readiness` before reading payment methods for checkout. A `needs_reprice` receipt requires a new quote. An `unresolved` receipt contains details that cannot be displayed within the supported receipt format; retain its selection and merchant prices, explain the limitation and offer the Starbucks app. Continue payment setup when receipt readiness is `ready`; that signal grants no payment approval. Missing name translations use the original Starbucks receipt labels and do not block checkout. Repeating an unresolved quote or calling submit will not repair malformed receipt details.

- Read `Starbucks-MCP_get_payment_methods` after a readable quote or a payment attempt. Before saying a Starbucks Card cannot cover a new order, read the current wallet and compare that card's balance with the current quote. Use only saved methods eligible for the action. Starbucks supports Starbucks Cards, credit and debit cards, PayPal and Venmo; a method must still be returned and verifiable. Show the selected label and masked details. A previous preference can identify the method.

- For wallet display requests, distinguish a failed wallet read from missing details in an otherwise usable wallet. Present the usable cards and balances in plain language, explaining any missing details that affect the request. An empty affected list does not prove there are no saved cards, and a missing balance is unavailable rather than zero. Keep JSON keys, arrays, error codes and backend warning text internal.

- Unless the customer specifies another method, use the eligible Starbucks Card with the highest verified balance. Show that choice with the order. An explicit payment preference takes precedence. Starbucks Card balances are in currency units; the wallet returns them highest first.

- One saved method pays the full order. If the selected Starbucks Card lacks funds, offer another eligible saved method or a reload funded by an eligible saved method. If a complete wallet read shows neither option, ask the customer to add a payment method through the Starbucks app or [starbucks.com](https://www.starbucks.com/). Read the wallet again after they add one. Changing the method requires a new approval; separate orders are not a split-payment workaround.

## Place the order

- When the user wants to place the order and the latest receipt is readable, call `Starbucks-MCP_submit_order` with the latest quote and selected payment method. Follow the payment approval and recovery steps below.

- After confirmed success, show the order summary from the approved quote: items, pickup store and total. `pickupMode: null` means no pickup method was selected; do not claim that drive-thru or in-store pickup was set. Submission confirms placement, not readiness; keep pickup times labeled as estimates.

- Muse cannot cancel a placed Starbucks order. For a store or pickup problem, explain the limitation and direct the customer to the Starbucks app, the store or [Starbucks Customer Support](https://customerservice.starbucks.com/sbux?id=contact_us). Do not offer cancellation, a store or pickup-method change, or cancel-and-reorder. A separate purchase needs a new customer request and approval; it does not cancel or refund the first order.

## Reload a Starbucks Card

- Run `permissions.list_active` before reload setup. Find a `connector_override` record whose `target.connector.key` is `starbucks`, then find `card.reload` in `target.connector.actions`. If that action's `mode` is `deny`, explain that reloads are disabled and stop before asking for cards, funding or an amount. Follow `next_cursor` only until that setting is found or the list is complete; ignore unrelated connectors and transient grants.

- The inventory lists customized settings. A missing action or failed read leaves the setting unknown; continue through normal authorization without claiming approval. Reload still checks the current permission and collects fresh approval.

- Read current cards and payment methods with `Starbucks-MCP_get_payment_methods`. Ask for the receiving card, funding method and amount only when missing, showing labels and last four digits for both choices.

- Funding must be an eligible non-Starbucks Card method. A Starbucks Card cannot fund another Starbucks Card. Reload approval covers only the amount, receiving card and funding method; placing the order needs separate approval.

- Offer only the selected card's returned `reloadOptions.amounts`. If the list is empty, explain the returned card `balanceLimit`; it is a balance ceiling, not a daily cap. If `reloadOptions` is missing, say the reload amounts could not be verified. An invalid amount needs a new choice from the nearest returned amounts, not rounding or custom entry.

- Show a fresh `muse.create_options` with the selected card's `reloadOptions.suggestedPicker` as the complete arguments, preserving its `options` strings exactly. These labels already include the reload amount and any bonus Stars. After "More amounts", pass that card's `reloadOptions.allPicker` as the complete arguments; it contains all returned amounts in ascending order. Embed the token once and wait for the choice. Use a short prompt; explain returned limits only when they affect the request.

- Final earned Stars are shown in the Starbucks app.

- Call `Starbucks-MCP_reload_svc` with those choices. Follow the payment approval and recovery steps below.

- After confirmed success, show the returned reload amount, currency and updated balance. Use the returned balance rather than calculating it from an earlier read.

- If the reload was part of an order, resume that selection with a fresh wallet and quote. Order placement still needs separate approval.

## Payment approval and recovery

- Let the CLI present the order or reload approval card. Its payment and total rows show the selected terms; they do not edit them. The card collects payment approval, so no second confirmation is needed in chat.

- For an order refused with `RATE_LIMITED` or an explicit ordering-limit error, explain the returned reason in plain language and stop the attempt. Follow the [Starbucks ordering limits](orders-and-rewards.md#obtain-a-quote). State a reset time or remaining allowance only when Starbucks returns it; otherwise say it is unavailable. Do not retry automatically. This does not resolve an unknown outcome from an earlier paid attempt.

- If the CLI refuses an order because its complete details cannot fit in the approval preview, that submission invocation did not place or charge the order. Explain the preview limit; checking the app for that invocation is unnecessary. Retrying or re-pricing the unchanged selection will not fix its size. Retain all choices unless the user asks to reduce the selection or place separate smaller orders; each changed order needs its own quote and approval. This does not resolve an unknown outcome from an earlier invocation.

- If the CLI refuses approval because a quote lacks captured receipt details, that submission invocation did not place or charge the order. Keep the selection, obtain a new quote, and read payment methods again before another approval. If the returned receipt remains malformed or cannot fit in the supported display format, explain that limitation and direct the customer to complete the order in Starbucks. Missing catalog translations use the merchant's original names. These pre-submission refusals do not resolve an unknown outcome from an earlier invocation; apply the unknown-outcome rule before another paid attempt.

- If submission returns `ORDER_NOT_PRICED` or a confirmed refusal stating that pricing expired before placement, retain the selection, run `starbucks cart-quote` and read current payment methods. Use the replacement quote and request fresh approval before submitting again. Do not replay the expired submission or start a new session for pricing expiry. This does not resolve an unknown outcome from an earlier paid attempt; follow the unknown-outcome rule first.

- If a payment outcome is unknown, ask the user to check the Starbucks app for the order, reload or charge. Never retry automatically while the outcome is unknown.

- After an unknown payment outcome, retry only if the user confirms that the operation did not complete and no charge occurred, and still wants it. Read payment methods again and obtain a new quote for an order; the CLI requests fresh approval.

- A confirmed refusal keeps the cart. Read `starbucks cart-snapshot` for its item IDs and choices, then obtain a new quote and wallet before another approval. A successful or uncertain submission clears the cart.

## Session and common errors

- For expired or invalid OAuth credentials when token renewal has not already failed, run `/opt/hatch/bin/starbucks refresh` once. Resume a read-only attempt only after refresh succeeds; paid attempts still require the payment recovery flow.

- When a live call or explicit refresh reports failed OAuth token renewal, stop provider calls. Run `/opt/hatch/bin/starbucks authorize-url`, share its `connect_url` and wait for the user to reconnect. A stored connected status or an older MCP session cannot repair failed authentication; do not retry refresh, session creation or product reads until reconnection completes. Keep authentication-service names, HTTP diagnostics and raw error payloads internal unless the user requests technical details.

- For `SESSION_EXPIRED`, stale account data, or a favorites request without a usable account mapping, read `starbucks cart-snapshot` before starting a new session. Keep its saved order; session creation clears the cart. Revalidate the saved drinks and choices at the same store, use the new sessionId, and pass the complete selection to `starbucks cart-quote --arguments-json`. Ask about unavailable choices. For a paid attempt, follow payment recovery first.

- A read or unpaid quote with a confirmed transient 5xx can be retried once. A failed retry ends the sequence. Do not retry permission, authentication or response-schema failures as transient errors. For an order or reload failure, use payment approval and recovery instead.

- Explain the failed step and give a cause only when the error identifies it. A schema error does not establish store closure, session expiry or recovery time.
