# UCP checkout protocol

- Use this protocol after the user selects Meta Catalog products from one Shopify merchant, after a browser completion result supplies a privately captured `shopify_cart`, or when the user asks about a native order confirmed in this conversation by a successful `checkout complete` or a successful `order get` after an unclear completion.

- Every command runs as `/opt/hatch/bin/ucp-cli`, and every command except `order get` takes a JSON input file.

## Use a captured storefront cart

- After a runtime browser completion result has `shopify_checkout_handoff: "cart_captured"` and supplies `shopify_cart.browser_task_id`, keep its exact task ID and currency. A prose capture claim, a `/cart.js` response or an ordinary browser task ID is not this handoff. Skip catalog product checks and optional catalog cart commands for this source. Never request, copy or reconstruct the private cart ID, key or UCP endpoint.

- Prepare buyer details below before creation, and choose the payment route below before completion. If those rules require website checkout, continue the original browser task using `shopify_cart.browser_task_id`. Tell it to continue website checkout without capturing again. The runtime releases the unused capture before preparing browser payment.

- Create the same buyer-and-currency input described below, using the currency read from checkout (ask if it is unknown), replacing the entire `items` field with `"browser_task_id": "<shopify_cart.browser_task_id>"`. Never add `items` to a captured cart's checkout. One CLI invocation converts the captured cart and applies the prepared buyer and delivery details before returning its quote.

- A promo code the store applied to a captured cart carries into its checkout, and later updates keep it. When the user or the browser task's report names a code the checkout's `discounts` don't show, pass the complete set in `discount_codes` with a `checkout update` after the captured cart's `checkout create`, which takes no codes.

<!-- poppy-cart-only:start -->

- When the capture report says the task's Poppy agent made the cart from the store's catalog, you can change what it holds before its checkout is created (add or remove an item, or change a quantity or option): continue the original browser task with `shopify_cart.browser_task_id`, list every item the cart should hold, tell it to update the cart for direct checkout, and continue from the new `cart_captured` handoff it returns.
<!-- poppy-cart-only:end -->

- Never recapture. Retry captured-cart creation only when the CLI reports `buyer.email must contain @`, `buyer.country_code must be a two-letter ISO country code`, `unsupported Shopify checkout currency`, or an error from parsing the input file, such as an unknown, missing or duplicate field or a wrong type, with no `create_outcome` or checkout reference. These errors occur before the cart is claimed. Correct the draft from confirmed details, asking the user if needed, and run `checkout create` once more with the same `browser_task_id`. Missing `create_outcome` alone does not permit a retry. For any other failure with neither `create_outcome` nor a checkout reference, including a corrected attempt that still fails or cannot claim the cart, do not run `checkout create` again. Continue website checkout in the original browser task: call `browser.browse` with `shopify_cart.browser_task_id`, reopen the merchant checkout page it was on, and tell it to continue website checkout without capturing again. If `browser.browse` cannot resume that task, start a browser task with `task_id: "new"` at that checkout page. Catalog-token refresh instructions below do not apply to a captured cart.

- When `create_outcome` is `rejected`, stop and report the rejection; if the user chooses website checkout, continue the original browser task without another capture. A rejection with the merchant code `redirect_to_checkout_required` needs no question: continue website checkout in that task right away, as **Read the creation result** describes. When `create_outcome` is `created` but `ok` is false and there is no `escalation.continue_url`, read `agent_state.checkout_id` with `checkout get` and address the reported issue, using `checkout update` for buyer corrections before reviewing the quote. Keep that checkout instead of reopening the original cart. With an `escalation.continue_url`, follow **Read the creation result**.

## Buy from a store the browser read

- A browser task whose report lists products read from a store's own catalog, with their variant ids, lets you check out at that store directly. Create the buyer-and-currency input described below with `"browser_task_id": "<that task's id>"` and `items` holding each chosen variant's `id` from the report as `item_id` and its `quantity`, with no `checkout_token`. When the user wants an option that has no variant id in the report, name the item by its product instead: the product `id` as `item_id` with `options` naming every option, such as `"options": ["Color=Black", "Size=M"]`: the user's choices, and the reported variant's value for each option the user didn't change. The CLI finds that variant at the store, or answers with the option values the store has. Add `"store"` with the store those items come from, as the report's `ucp_merchants` names it. The CLI checks out only at a store that task read, so never name any other store, domain or merchant.

- If the CLI says the task read more than one store, or no catalog of the store you named, retry with `store` set to the store it lists that the items come from. If no store catalog was read in that task, or the store you want isn't listed, open it with `browser.browse` and retry with the new task's `browser_task_id`. If the store's catalog still can't be read, check out on the store's site in the browser.

- Open a create output's `escalation.continue_url` in the browser as **Read the creation result** describes, and name that exact URL in the brief even when you continue the task that read the store, never its product page.

## Check the products

- Keep each selected product's exact `product_id` and storefront `url`. The UCP checkout itself decides how it completes. Ignore the catalog and product-details checkout flags.

- Put products in one checkout only when their URLs clearly identify the same storefront. Matching brand names are not enough, and a checkout never mixes merchants.

- The checkout endpoint makes the final decision.

- For each selected catalog product, keep the `product.id` and the top-level `checkout_token` string from the product-details response that confirmed its variant. Run `/opt/hatch/bin/shopping product-details --product-id <product_id> --mode compact` only for a product you have no response for, repeating `--product-id` to read several such products in one command. The token is signed and tells the checkout which merchant and variant to use, so a changed copy fails verification.

- A product whose product-details response has no top-level `checkout_token`, or reports a `checkout.rail` other than `shopify_ucp` or `ucp_direct`, cannot be checked out directly, so offer browser checkout from its product URL. A `ucp_direct` (Nike) checkout refused with "Nike checkout is not enabled for this user" isn't available to this user, so offer browser checkout the same way. Any other `not_supported` names its own reason.

## Keep an optional cart

- Use a cart only when the basket must outlast the turn, because the user is still adding or removing items or wants to return later. `checkout create` takes items directly. Keep the opaque cart ID, which `cart create` returns as `result.id` and later cart commands echo as `agent_state.cart_id`.

```json
{"items": [{"item_id": "<product.id>", "checkout_token": "<checkout_token from product-details>", "quantity": 1}]}
```

- `cart get` and `cart cancel` take `{"cart_id": "<cart_id>"}`, and `cart update` takes the `cart_id` with the complete `items` list. An update replaces the whole basket, which is how an item is removed, so read `cart get` first when unsure and rebuild from `result.line_items`, using each line's `item.id` and `quantity`.

- A cart holds one merchant. A cart spanning two is refused with an error naming both merchants, so start a separate cart instead of retrying.

- Cart commands and `checkout create` take each catalog product as its `product.id` in `item_id` with its product-details `checkout_token`, or a saved cart's product as `item_id` set to the variant ID from that cart line's `item.id`, with no `checkout_token`.

- A cart is not linked to its checkout. Cancel it once `checkout complete` returns `ok: true` or the browser confirms the order, because nothing else closes it and there is no way to list forgotten carts.

- A `warning` or `info` message, such as `quantity_adjusted`, does not fail a cart call. Report it when it changes what the user is buying.

## Choose the payment route

- An order that costs nothing, such as free items or a code that covers the whole total, needs no wallet. Create the checkout, and when its quote shows `payment.required: false`, run `checkout complete` with only the checkout ID and any delivery option. It asks the user to confirm the free order.

- Keep a payment route the user explicitly selected for this purchase.

- If the selected route is PayPal or a merchant-saved payment method, continue website checkout instead of creating a UCP checkout. For PayPal Wallet, set `wallet.provider` to `paypal` in `browser.browse` and ask the checkout specialist to use the merchant's credit/debit-card form, not its PayPal button. For a captured cart, continue the original browser task without capturing again.

- Otherwise, use a connected wallet without asking the user:
  - For a `ucp_direct` (Nike) checkout, create the checkout before offering any wallet setup: a user outside Nike checkout is refused at creation and gets browser checkout without being asked to set one up. Skip Shop Pay: Nike takes card credentials only, so use Link.
  - Call `wallet.list_payment_methods` with `provider: "shop-pay"`. Use Shop Pay when its `status` is `connected` and it lists a usable card.
  - Otherwise, do not share Shop Pay's `next_action.markdown` or send its card page yet. Call `wallet.list_payment_methods` with `provider: "stripe-link"`, and use Link when its `status` is `connected` and it lists a usable payment method.
  - When neither lists a usable method but one is connected, choose that wallet, Shop Pay when both are connected, and add a card as its connector docs describe.
  - When neither wallet is connected, offer to set up Shop Pay: share its `next_action.markdown`, as its connector docs describe.

- Before completing the checkout, set up the chosen wallet and choose its card as that wallet's connector docs describe. If the user declines that setup, or it cannot finish, offer the other wallet with `muse.create_options` and wait.

- For direct checkout, offer only Shop Pay and Link. Both pay without Muse seeing the card number. When the user declines both, leave direct checkout unfinished.

- When the user asks to enter payment on the merchant's site themselves, follow `/opt/muse/skills/shopping/references/browser-checkout.md` from the selected product URLs, explain that they will enter payment during browser takeover and do not create a UCP checkout.

## Prepare buyer details

- Start from details already known in the conversation and `~/USER.md`. Before asking for a missing name, email address or phone number, call `wallet.get_user_info`, and for a missing recipient name or shipping address call `wallet.list_shipping_addresses`. Use wallet values only for matching missing fields.

- After applying known, sole or default values, ask one grouped question for every required detail still missing or ambiguous. Never guess or fill in a buyer email, recipient name or address field. Do not tell the user details are needed before these lookups finish.

- Direct completion needs the buyer email, the recipient's first and last name and a complete shipping address with street, city, state or region, postal code and two-letter country code. Include a phone number when known, and ask for one only when the user or merchant requires it.

- Wait for those details before creating the checkout. If the user does not want to give them, use the browser route with the selected wallet from the original product URLs.

## Create the checkout

- Confirm every product, exact variant and quantity, and put the complete item set into this first call, because `checkout update` cannot add or remove products.

- Put each catalog product's `product.id` in `items[].item_id` and its product-details `checkout_token` in `items[].checkout_token`, and pass a variant ID from a cart line's `item.id` as `item_id` with no `checkout_token`. Use one entry per distinct variant and fold repeats into its `quantity`, which must be at least 1. The CLI takes the merchant and variant from the token, or from Meta's catalog by `item_id` when the token does not verify, so the request has no merchant field.

- Set `currency` from the products' latest catalog details, such as `CAD` for a product priced in Canadian dollars, and use `USD` only when the currency is absent. Never infer it from the shipping country. If the products' currencies differ, offer browser checkout for all of them instead.

- Leave the wallet provider and payment-method ID out of this request.
<!-- muse-promo-code-on-only:start -->

- Pass any available promo codes in this call's optional `discount_codes` list in order: codes from the user or a deal search in this conversation, the product's `pdp_coupon.coupon_code` or the selected variant's `coupon_code` in `variant_coupon_prices`, up to three applicable candidates from `promo_offers`.
<!-- muse-promo-code-on-only:end -->

```json
{
  "buyer": {
    "email": "<buyer email>",
    "phone_number": "<phone, when known>",
    "country_code": "<two-letter country code, when known>",
    "address": {
      "first_name": "<recipient first name>",
      "last_name": "<recipient last name>",
      "street1": "<street address>",
      "street2": "<apartment or unit, when known>",
      "city": "<city>",
      "state": "<state or region>",
      "postal_code": "<postal code>",
      "country": "<two-letter country code>"
    }
  },
  "items": [
    {
      "item_id": "<product.id>",
      "checkout_token": "<checkout_token from product-details>",
      "quantity": 1
    }
  ],
  "currency": "<catalog currency, or USD>"
}
```

```text
/opt/hatch/bin/ucp-cli checkout create --input-file '<checkout.json>'
```

## Read the creation result

- Continue only with a usable `agent_state.checkout_id`, and save it. Read the quote from the output's `checkout` view, which the CLI validated, and treat `result` as the merchant's raw body.

- When an output carries `escalation.continue_url`, the merchant needs the buyer to finish on its website, even if `ok` is false. Keep the checkout and take the selected wallet's browser branch below right away at exactly that URL, never a product URL, and never run `checkout complete` for it. Tell the user in plain words what the `code` of each merchant error in `result.checkout.messages` asks for, such as `customer_account_required` for a store account sign-in, without repeating its `content`, and name those codes in the brief as the step to resolve. Cancel the checkout only when the user cancels the purchase, after closing its browser task; that does not undo an order the task already placed.

- Otherwise a merchant `error` message sets `ok` to false and adds an `error` summary, but keeps the checkout and the selected route without asking the route question again. Its `severity` decides the next step:

  - `recoverable` can be fixed with `checkout update`.

  - `requires_buyer_input` and `requires_buyer_review` continue in the browser from the checkout URL.

  - `unrecoverable` ends direct checkout, so explain it and offer browser checkout at the checkout URL below.

- Read `requested_currency`, `checkout_currency` and `currency_changed`. Shopify may choose a supported currency for the shipping destination, which is not an error and needs no browser fallback.

- When the currency changed, use only the checkout currency and amounts from then on. Tell the user both currencies, explain that Shopify chose the market from the shipping address, and show the new item price and total.

- After the first usable quote is established, the checkout currency is fixed, and `checkout get` or `checkout update` fails if the merchant answers in another currency. Explain the failure and offer browser checkout from the checkout URL instead of retrying.

- Recheck any budget against the checkout amounts. If the budget is in another currency and no user-approved equivalent exists, ask for a limit in the checkout currency, and never compare currencies as raw numbers or invent an exchange rate. The user approves the final quote in its own currency, and a decision about the catalog price does not cover it.

- Take the checkout URL from `escalation.continue_url`, else `result.continue_url` or `result.checkout.continue_url`, and never construct one. A catalog checkout may instead use a selected product's original storefront URL, except when `result.checkout.status` is `requires_escalation` and it has one of these URLs; for a captured checkout with no URL, report the blocker. A continuation URL in `result` alone does not require browser completion.

- An error containing `no_ucp_descriptor` means an item's `checkout_token` was missing, named another product than its `item_id`, or did not verify and Meta's catalog did not confirm the item by its `item_id`. Run product-details for that product once more and retry with that response's `product.id` and `checkout_token`. If it fails again, offer browser checkout from the product URL.

- An error about the input file itself (an unknown, missing or duplicate field, a wrong type, `unsupported Shopify checkout currency` or a malformed item ID) created no checkout and claimed no cart. Correct the draft from confirmed details and run `checkout create` once more. When nothing in the draft can be corrected, such as products priced in a currency the CLI does not accept, or the corrected draft fails too, treat it as any other failure below.

- When `create_outcome` is `rejected` and a merchant message in `result` has the `code` `redirect_to_checkout_required`, the store needs the buyer to check out on its website, and no checkout was created. Tell the user so and continue in the browser right away without asking, as **Continue in the browser** describes. Open the checkout URL when the output has one, otherwise the product page. For a captured cart, continue the original browser task without another capture.

- If catalog creation fails or rejects an item for any other reason and there is no `escalation.continue_url`, explain the result and offer browser checkout from the original product URL without retrying. If the user accepts, follow `/opt/muse/skills/shopping/references/browser-checkout.md`.

## Choose direct or browser completion

- Keep the selected wallet and card. Ask again only when the user asks to switch or the card is no longer listed, and never substitute another card.

- For a switch to another wallet, resolve its exact card with `wallet.list_payment_methods` and keep the existing checkout, without asking the user to confirm the switch they just requested. When the user asks to enter payment themselves, continue the existing checkout in the browser from its URL and explain that they will enter payment during takeover.

- If setup for the requested wallet is declined or leaves no usable card, keep the checkout and offer the other wallet.

- Some promotions need no code, such as bonus items, a free gift or an automatic discount. UCP checkout can leave these out. If one you expect is missing from the checkout then continue in the browser from the product page rather than the checkout URL. Follow `/opt/muse/skills/shopping/references/browser-checkout.md` and tell the browser task to use website checkout.

- Take the first branch that matches the selected wallet:

  - Shop Pay completes directly when the latest `checkout create`, `checkout update` or `checkout get` output reported neither `requires_escalation` nor a message requiring buyer input or review, and the checkout has the recipient's name and address. Otherwise continue in the browser with Shop Pay.

  - Link continues in the browser when the latest `checkout create`, `checkout update` or `checkout get` output reported `requires_escalation` or a message requiring buyer input or review.

  - Link continues in the browser when the checkout lacks the recipient's name and address.

  - Otherwise Link completes directly.

- Missing delivery options or an unsettled total do not choose a browser branch. Handle them with the refresh steps below.

- On a browser branch, finish any wallet connection or card setup in the parent first, briefly acknowledge the handoff and end the reply. Do not poll the browser task, and never call `checkout complete` for that checkout.

### Continue in the browser

- Continue `next_action.browser_task_id` when present, otherwise the original `shopify_cart.browser_task_id` for a captured checkout, otherwise start a new browser task. Open the exact checkout or escalation URL from the output.

- Leave `wallet` and payment instructions unset unless the user explicitly chose a wallet or the purchase approval specifies one.

- Continue the purchase as `/opt/muse/skills/shopping/references/browser-checkout.md` describes.

## Refresh buyer details, delivery, discounts and totals

- Read the offered delivery options, with their `id`, `title`, `description` and `totals`, from `result.checkout.fulfillment.methods[].groups[].options[]`, because the `checkout` view shows only the selected one. An option's `description` carries the store's delivery estimate.

- When the checkout offers one delivery option, select it. With several, pick the best fit when the user stated a deadline, budget or speed or the options are nearly identical, and say which you chose. Otherwise show each option's price and estimate and let the user choose.

- If different item groups need separate delivery choices, do not complete directly, and continue in the browser from the checkout URL.

```json
{"checkout_id": "<checkout_id>", "selected_delivery_option_id": "<delivery option id>"}
```

```text
/opt/hatch/bin/ucp-cli checkout update --input-file '<update.json>'
```

- When the user asks to add or change buyer contact or shipping details on an existing checkout, run `checkout update` with its saved `checkout_id` and the complete desired `buyer` object. Use known buyer details and ask together for any missing or ambiguous fields.

- Keep the shipping address nested under `buyer`, because the CLI maps it to the checkout's fulfillment destination and buyer context. Never invent a top-level fulfillment field.

- Send the whole buyer, not only newly learned fields, because a buyer update replaces the checkout's buyer state.

- Send buyer changes alone or with delivery and discount changes. The checkout stays the same, and a buyer update needs no payment method or wallet connection.

```json
{
  "checkout_id": "<checkout_id>",
  "buyer": {
    "email": "<email>",
    "phone_number": "<phone>",
    "country_code": "<country code>",
    "address": {
      "first_name": "<first name>",
      "last_name": "<last name>",
      "street1": "<street1>",
      "street2": "<street2>",
      "city": "<city>",
      "state": "<state>",
      "postal_code": "<postal code>",
      "country": "<two-letter country>"
    }
  }
}
```

- Refresh the same checkout with `checkout get` to verify the buyer update and read its delivery options. A buyer update request does not authorize completing or charging the checkout.

- Apply promo codes by passing the complete desired set in `discount_codes`, in the same call as a delivery choice or on its own with the `checkout_id`, even when the checkout offers no delivery options. Use codes the user supplied or found in a deal search in this conversation, never invent codes and do not interrupt every checkout to ask for one.

<!-- muse-promo-code-off-only:start -->

- Omit `discount_codes` to keep the existing codes, and pass an empty list to clear them. Report the applied discounts, any `result.checkout.rejected_discount_codes` and the refreshed total, because rejected codes can appear even when `ok` is true.
<!-- muse-promo-code-off-only:end -->
<!-- muse-promo-code-on-only:start -->

- Omit `discount_codes` to keep the existing codes, and pass an empty list to clear them. Report the applied discounts, any `result.checkout.rejected_discount_codes` and the refreshed total, because rejected codes can appear even when `ok` is true. Leave rejected promo codes from `promo_offers` out of the report as the user is unaware of these attempts.
<!-- muse-promo-code-on-only:end -->

## Review and complete

- Show the completed quote with the masked card, items, final total and delivery choice, as the checkout review in `~/docs/chat/payments-and-purchases.md` describes. A wallet connection or an earlier request to buy does not approve this quote.

<!-- purchase-preapproval-off-only:start -->
- After showing the quote, run `checkout complete`. The wallet approval it requests is where the user confirms the payment.
<!-- purchase-preapproval-off-only:end -->
<!-- purchase-preapproval-on-only:start -->
- When the latest `checkout create`, `checkout update` or `checkout get` output shows `payment.preapproved: true`, the user's purchase approval covers this quote. Show the quote with the card from `payment` and complete without asking again.
- When `payment.preapproved` is false or missing, show the quote and run `checkout complete`. The wallet approval it requests is where the user confirms the payment.
<!-- purchase-preapproval-on-only:end -->

- Write the completion input with only the checkout ID, the wallet provider, the exact payment-method ID from `wallet.list_payment_methods` and the selected delivery option when there is one. `wallet_provider` is `stripe_link` or `shop_pay`, spelled with an underscore here.
<!-- purchase-preapproval-on-only:start -->
- For a checkout with `payment.preapproved: true` that keeps the card shown in `payment`, leave out `wallet_provider` and `payment_method_id`. When the user picks another card or the other wallet, include them as usual.
- `error_code: payment_method_required` from `checkout complete` means the purchase approval no longer covers this checkout, and its `reason` names why. Follow the ordinary steps above and run `checkout complete` again with the wallet fields.
<!-- purchase-preapproval-on-only:end -->

```json
{
  "checkout_id": "<checkout_id>",
  "wallet_provider": "<stripe_link or shop_pay>",
  "payment_method_id": "<exact payment-method id>",
  "selected_delivery_option_id": "<delivery option id, when one exists>"
}
```

```text
/opt/hatch/bin/ucp-cli checkout complete --input-file '<complete.json>'
```

- Direct Shop Pay completion pays with a one-time Shop Pay token and never exposes card details. When direct Shop Pay completion is unavailable, use the browser route rather than producing card details.

## After completion

- `ok: true` from `checkout complete` confirms the order.

- When a `checkout complete` or `order get` output carries `next_action`, follow its `kind`:
  - `done`: the order is placed. When `checkout complete` prints it with `ok: false`, as with `error_code: already_completed`, that run paid nothing because the checkout already had its order, so say so and read the order with `order get`.
  - For `request_input` with `reason: order_unknown`, explain that the order may have gone through and another try could duplicate it. Ask once whether to retry, using any answer already given for this attempt. Only retry after a yes. If the old checkout is still processing and cannot take payment, use a fresh checkout for the agreed retry. Stop if the first order is confirmed.
  - For `request_input` with `reason: payment_method_failed`, ask which other payment method to use and wait for the user's choice.
  - `pay_again` allows a new attempt. It does not establish whether a previously unconfirmed order went through. Keep the checkout. For a declined payment, name the merchant's error and ask which other card or wallet to use. For a change in terms, explain the change and get the user's approval. Otherwise ask whether to retry with the same wallet and card. Use any answer already given for this attempt. After a service restart, follow the restart rule in the Safety rules of `/opt/hatch/connectors/ucp/CONNECTOR.md`.
  - `continue_in_browser`: the merchant placed no order and needs the buyer to finish in the browser. Tell the user the store needs them to finish there, then continue in the browser right away as **Continue in the browser** describes. Open the exact `escalation.continue_url` when the output has one, and name the merchant's message from `result.checkout.messages` in the brief as the step to resolve. The direct payment does not carry over to that page, so when the page asks for payment the browser task pays with that wallet and card through its own payment approval. Never tell it a payment was already submitted or to avoid entering payment. Do not retry `checkout complete`.
  - For `check_order`, run `order get` and follow its `next_action`. A running payment can still finish. Wait for `check_again_in_seconds`, about five minutes if absent, or the user's request before checking again. Never switch or pay again automatically. If the user already chose to retry after an `order_unknown` warning and the original checkout still reports `complete_in_progress`, it cannot take another payment. Use a fresh checkout or continue on the website with the user's agreement. Do not recapture a browser cart.
  - `stop`: this checkout cannot be paid. For `reason: merchant_canceled`, tell the user the store cancelled the checkout and offer a fresh checkout. For `purchase_in_progress`, another payer holds this purchase, so do not start another payment: `holder` names it, and `error` gives the next step for that browser window, Shopify checkout or merchant order. For `purchase_closed`, the purchase approval was used or changed, so offer a fresh checkout with the ordinary approval. For `checkout_unpayable`, the merchant reported an error this checkout cannot recover from, so name its `error` and offer a fresh checkout.

- `error_code: requires_escalation` or an `escalation.continue_url` from `checkout complete` means the merchant placed no order and needs the buyer to finish in the browser. Follow the `continue_in_browser` step above, also when the output has no `next_action`.

- `order_placed: false` from `checkout complete` means the merchant placed no order.

- When the store's total went up after the user saw the quote, `checkout complete` re-quotes the checkout before its approval, so the approval shows the new total, and its stderr says so. Tell the user the total went up in your reply after that approval.

- `error_code: total_changed` from `checkout complete` means the store's total went up and that run sent nothing and charged nothing. Do what its `error` says right away, without asking the user first: the next `checkout complete` asks for a new approval that shows the new total. Tell the user the total went up in your reply after that approval. This comes before `next_action`: do not offer another card or the other wallet for it.

- `error_code: link_requires_action` from `checkout complete` means Link needs the user to finish a secure step before it pays, and no order was placed. Share the output's `user_action.url`, labelled with its `user_action.label`, and end the reply. When the output has no `user_action`, Link gave no link: tell the user so, pass on what the `error` says Link asks for, and never make up a link.

- When that `error` says Link will not issue a card from this payment method, no step makes the same card pay. Share the `user_action` as above when there is one, then ask which other card to use, or offer the other wallet, and run `checkout complete` on the same checkout with it. That run asks for a new approval, and the same card gets the same answer.

- Otherwise, when the user says that Link step is done, run the same `checkout complete` again on the same checkout with the same wallet and card. With `resolution: auto_resume` or no `resolution`, that run resumes the payment the user already approved, so do not run `checkout get` or `checkout update` first, and do not offer another card or the other wallet meanwhile. With `resolution: replacement_required`, Link closed that payment request, so tell the user the next run asks for a new approval.

- If the error contains `shop_pay_approval_failed` or `shop_pay_approval_outcome_unknown`, no order was sent. Ask which other payment method the user wants and use their choice. An approval call still running must finish or time out before the next attempt.

- An error that says this checkout's payment approval is for another Shop Pay card means that run paid nothing, and an earlier approval for the card its stderr names is still open. Run `checkout complete` with that card only when the user asks for it. Another Shop Pay card can pay only once that approval has lapsed, ten minutes after it was given, even when `order get` answers `pay_again`. Do not run `checkout complete` with the other wallet meanwhile: it pays with the approved wallet and card.

- Any other failure after the wallet approval, or an unknown outcome, does not prove that no order was placed, so check `order get` before saying so, and never retry or switch to the browser automatically. After a run that a service restart interrupted, check `order get`, then follow the restart rule in the Safety rules of `/opt/hatch/connectors/ucp/CONNECTOR.md`.

```text
/opt/hatch/bin/ucp-cli order get --checkout-id '<checkout_id>'
```

- Summarize the order status, products, merchant, final amount, delivery estimate and the returned confirmation link, without raw JSON, internal IDs, buyer contact details or the shipping address.

- A confirming result may include `optional_wallet_offer.brief`; carry it with the purchase result.

- After a successful native completion, follow **Check order status** below to read the placed order and include its merchant order link in the completion summary. If that read fails, the successful completion still confirms the purchase: summarize its available fields, keep any returned confirmation link, and explain that current order details could not be read. Never repeat checkout to recover order details or a missing link.

- For a captured checkout, once `checkout complete` or `order get` confirms the purchase, call `browser.browse` with the original `shopify_cart.browser_task_id` to display its confirmation. Open the exact returned merchant order, confirmation or status URL for that purchase; if none was returned, refresh the existing checkout tab once. Tell the browser the purchase completed through UCP and this task is display-only: do not fill forms, prepare checkout or pay again. Failure to display confirmation does not undo the confirmed purchase.

- For a later status question about a native order confirmed in this conversation by successful `checkout complete` or `order get`, follow **Check order status** below. Keep a browser-completed Shop Pay or Link order on the browser-owned path.

## Check order status

- Use the saved `agent_state.checkout_id` from native `checkout create`, `checkout complete`, or the confirming `order get` result for that same checkout. Creation supplies an ID without confirming a purchase. Keep this ID internal.

```text
/opt/hatch/bin/ucp-cli order get --checkout-id '<checkout_id>'
```

- Read the top-level `ok` before describing the order. On success, summarize the merchant's order number in `label`, `line_items`, `totals`, and available fulfillment or tracking details. Use the reported `status` if present, otherwise describe the fulfillment events. Do not infer that every item shipped from one package's event.

- Include one clickable `[View order](<order_url>)` link by default when a merchant order, confirmation, or status URL is available from a successful native checkout result or order read for that same confirmed purchase, even when the user asked only for status. Prefer the merchant's permanent order page when available; otherwise use its confirmation URL, then its status URL. Copy the complete URL verbatim. Never invent or shorten a link or expose a checkout or order ID.

- Prefer `fulfillment.events[].tracking_url` for a shipped package's tracking link. Relay important `messages` and relevant `adjustments`, such as refunds, returns, credits, disputes or cancellations. Reads add UTC and user-local forms of provider times; an order-status message time is not a delivery time.

- If the read fails, explain that current details could not be read. `order_placed: true` still confirms the purchase even when `ok` is false. Keep any order link already returned for that confirmed purchase. Never run checkout again or place another order to recover details or a link.
