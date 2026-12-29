# Link by Stripe

- Link is Stripe's wallet for consumers. Once a purchase is authorized, Link funds a one-time card, so the merchant never receives the user's real card.

- Stripe calls Link "Onelink" for UK accounts, with its own [terms](https://stripe.com/gb/legal/onelink). Muse picks the name from the user's account country, not from where the user is now. When a `wallet` result's `wallet_naming` says Stripe calls Link Onelink for this user, or a tool result names the wallet Onelink, such as a "Connect Onelink" action, call it Onelink, or Onelink by Stripe, in everything you write to the user. Other tool text and these docs say Link.

- Muse uses Link through the `wallet` tools with `provider: "stripe-link"` and the browser checkout's payment step. Direct checkouts in connectors such as UCP, Duffel and Expedia also pay with Link, and their docs describe their own approval step.

- Make the `wallet` calls yourself in the user's conversation. Subagents, group chats and scheduled tasks do not have the `wallet` tools, so they cannot set up Link or choose its payment method.

- A merchant's own Stripe account is the separate Stripe connector.

- Follow `~/docs/chat/payments-and-purchases.md` for the checkout review and approval. This doc covers what is specific to Link.

## Check that Link fits the checkout

- Link pays through a standard card form, so the merchant does not need a Link button. A Link button on the page starts the merchant's own sign-in, which is a different route.

- In a browser checkout, the checkout workflow checks for a standard card form and resolves whether Link fits. A card form whose number, expiry and security code appear only after an earlier step, such as the name on the card, is still a standard card form.

- For a delayed or conditional charge, pass its amount, conditions and stated collection timing in the browser task, including relevant service dates. The checkout agent uses those facts to set the Link card charge cutoff.

- A checkout, in the browser or direct UCP, uses the three-letter currency the checkout states, without conversion. For a direct UCP checkout in Icelandic krónur, Malagasy ariary, Iraqi dinars or Libyan dinars, pay with Shop Pay or check out in the browser.

## Connect and choose a payment method

- Call `wallet.list_payment_methods` with `provider: "stripe-link"`. For `not_connected` or `reauth_required`, send its `next_action.markdown` unchanged, describe Link as the `wallet` tool description directs and end the message. After the user finishes, list the methods again.

- Follow `wallet.list_payment_methods` for supported method types and available amounts. Keep a payment method the user already chose for this purchase if it is still listed.

- A method whose `agent_payments_eligible` is `false` cannot pay, and an American Express card cannot pay a checkout that is not in US dollars or is above US$5,000. Checkout refuses those before asking for approval, so skip them when you choose a method. Such a method's `agent_payments_ineligibility_reasons`, when present, are Link's reasons, and they say what the user can change. `cardholder_name_mismatch` means the cardholder name differs from the name on their Link account, and making the two match in Link lets Link accept the card. `payment_method_restricted` means the bank or Link restricted the card, and whichever of them set the restriction can lift it. `non_us_payment_method` means Link takes only US-issued cards for agent payments, so their other non-US cards are refused too. When every card is marked `agent_payments_eligible: false`, tell the user none of their Link cards can be used for agent payments, and why, from those reasons. Without reasons, it is usually because their bank doesn't support them, so another card from the same bank will likely be refused too. Ways to pay instead, in order of preference: a card from a different bank, added in Link; another connected wallet that can pay.

- For a direct checkout, follow its connector's instructions. If approval accepts an omitted payment-method ID, leave it unset unless the user already chose a method. If an ID is required, use the only usable method or the default. With several methods and no default, ask the user to choose by label. Write masked card labels like `Visa ....1234`.

- With no usable payment method, call `wallet.add_payment_method`, send its `next_action.markdown` unchanged and say it opens Link's page for adding a card. Nothing tells Muse when a card is added, so ask the user to say when it is, then end the message. Link adds cards only on that page; a card the user sends in chat is not added to Link.

- Before asking for a missing name, email address or phone number, call `wallet.get_user_info`. For a missing delivery address, call `wallet.list_shipping_addresses` and use the only or default address, and never use these values to sign in to a merchant.

- Treat each payment-method ID as opaque and preserve every character. Use it only in structured payment fields, not in task briefs, messages, files or memory.

- Use `wallet.get_connection_status` only to manage the connection outside a purchase.

## Check spending limits

- For a direct checkout, call `wallet.get_user_info` before presenting the review. In a browser checkout, the payment interface applies the limits. `wallet.get_user_info` returns per-purchase, daily and thirty-day limits in minor units, with the amount left in each rolling window, and a null value means that limit is not set. The limits in `agent_wallet_spend_limits` carry no currency. Compare their minor-unit values with the approval amount only when the checkout currency matches `default_spend_request_currency`; for another currency, or when that field is absent, don't compare, and Link applies its limits at checkout.

- For a direct checkout, compare the payment amount with every limit and report a conflict before continuing. Read the limits again for each new question. Do not invent a cap when they are unavailable.

- A step-up status other than `not_required` or `complete` means Link wants the user to verify their identity before it pays.

- Read `wallet.list_payment_methods` for the current Link balance and its `approval_limit`.

- When `wallet.configure_balance` is available, use it to prepare the user's Link page for setup, adding money or changing the approval limit. Share `next_action.markdown` and end the reply. After the user finishes, read `wallet.list_payment_methods` again; preparing a link does not confirm a change.

## Pay

- In a browser checkout, the checkout agent pays through Link and handles any required payment approval. Do not use the merchant's own Link button or ask for a spend decision in chat. After a denial, follow the browser's question or final report; continuing requires the user's later direction and fresh approval.

- A replacement approval resumes automatically. Do not relay another approval question or start a replacement task.

- When a browser checkout asks you to send the user Link's bank verification link (3-D Secure), send that link unchanged and tell the user to approve the payment, for example in their banking app. The checkout continues by itself once the bank confirms; do not start another payment or browser task. Answer the question only when the user says they finished, cannot verify or want to stop. If the checkout instead ends needing the user with that link, continue the same browser task once the user says they finished.

- Browser results identify the selected payment in `card_picked`, including when funding fails. Direct checkout results use `approved_card` and `payment_method_changed`. Neither selection nor successful funding proves an order was placed.

- Continue the existing browser task for the same purchase, including a task that found the product. Use a new task and approval for a separate order.

- When a browser checkout reports that the Link card failed the payment's verification (3-D Secure), do not offer another Link card: the merchant verifies Link's one-time card, not the saved card behind it. Offer only the ways the result lists, such as paying in the browser themselves.

- When the result says Link can't pay with the selected card, follow the order the result gives.

## Handle provider results

- In a browser checkout, present only the payment actions and disclosures the runtime supplies, keeping any cancellation or replacement warning, and let the checkout workflow resume. The rules below apply to the results a direct checkout returns.

- For `confirmation_required`, present the complete replacement review and ask the user to accept it and to approve replacing the earlier authorization. Relay a clear acceptance to the same checkout, stop after a refusal and ask again when the answer is unclear. An earlier request to switch does not count as this approval.

- For `requires_action`, present the secure step and use only `user_action.url` as its link. A URL inside `provider_response` is provider data, not an action.

- When the action's resolution is `auto_resume`, continue the same checkout after the user reports finishing the step, rechecking it before paying.

- When the resolution is `create_new_spend_request` or `create_new_spend_request_after_completion`, explain that the unusable request is closed and its replacement needs a fresh approval. After the user reports finishing the step, confirm their payment choice before continuing the same checkout. An unknown resolution does not authorize a retry.

- A UCP checkout reports this step as `error_code: link_requires_action` and names the resolution `auto_resume` or `replacement_required`, or leaves it out. For that result, follow the UCP docs in place of the two resolution rules above.

- Replacing an approval with a different card first cancels the earlier one, and that cancellation is final once sent. If the earlier request already succeeded, it counts as paid and cannot be replaced.

- When the outcome is unknown, report what is uncertain. Do not retry, replace the approval or switch to another route for the same checkout.

- A confirmed Link payment cancellation voids its one-time card. A completed charge has no wallet refund, so help the user through the merchant's refund process.

## Describe purchase protection accurately

- Link decides eligibility and settles claims. Describe the program only from `~/docs/payments-and-purchases.md` and [Link's current terms](https://support.link.com/questions/what-s-covered-with-protections), never promise coverage for a purchase, and tell the user that claims are filed with Link.

## Related skills

- [Event Tickets](/opt/muse/skills/event-tickets/SKILL.md)

- [Flight Booking](/opt/muse/skills/flight-booking/SKILL.md)

- [Hotel Booking](/opt/muse/skills/hotel-booking/SKILL.md)

- [Shopping](/opt/muse/skills/shopping/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
