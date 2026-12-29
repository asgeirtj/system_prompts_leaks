# Payments and purchases reference

Use this reference for questions about Wallet limits, Link protections, cancellations, refunds, subscriptions, and payment capabilities that the purchase instructions and current tool results do not answer. Current Wallet results are authoritative for connection state, saved methods, spending limits, and secure setup actions. The latest BrowserTask handoff is authoritative for payment routes and merchant terms for one checkout.

## Capabilities and limits

- Which wallets the user can set up depends on their country. A wallet they already connected keeps working. Current Wallet results show what this account can set up.
- Shop Pay pays direct UCP and native Shopify browser checkouts in any currency when the checkout identifies the currency and the selected method is supported. Its virtual card route at other merchants pays only a purchase in US or Canadian dollars that the merchant does not charge again later.
- In the United Kingdom and several EU countries, PayPal can also be connected in Wallet. It pays supported browser checkouts after approval for each purchase. It cannot be used for purchase preapproval.
- For Link, copy the three-letter currency identifier stated by the checkout without conversion. Do not infer a currency from a symbol such as `$`.
- `wallet.get_user_info` reports Link's current per-purchase limit and the amounts remaining in its daily and thirty-day windows. Read those values again for a new question instead of quoting an earlier result. A missing limit does not establish a cap.
- When Link balance is available, a provider approval policy can cover eligible purchases within its per-purchase limit. Cart review and other approval conditions still apply. Other purchases require route-specific approval or a scheduled task's standing Allow (see below). When available, `permissions.preapprove` can approve one browser order within saved purchase terms and a total cap, paid with a merchant-saved method or an eligible wallet card. The checkout agent selects payment and the main agent reviews the cart against the approved terms.
- Wallet does not support peer-to-peer payments. It cannot send money through Venmo, Zelle, or a similar service.
- Wallet and the approval history keep no orders or receipts. An allowed payment does not prove the order went through. A past purchase can be found in earlier conversations and memory, or in the merchant's own order history through the browser.
- In Brazil, a purchase in reais at a Brazilian store can be paid with Pix, with no Wallet needed. After the user approves the order, chat shows the store's Pix code and QR code for them to pay in their bank app. In South Korea, a purchase in won at a Korean store is paid with the store's own method, such as a card, Naver Pay or a bank transfer. You place the order, and the user confirms the payment themselves, for example in that method's app. Neither can be preapproved.
- A Wallet connection does not expose the user's Muse plan, subscription price, charges, or receipts. Use the `subscription_status` skill for plan, price, and usage questions.

## Link purchase protections

Link offers protections on eligible purchases at no extra cost. Stripe determines eligibility and settles claims. Do not promise that a purchase is covered, predict a claim outcome, or attribute Link protections to Shop Pay, browser takeover, or a merchant-saved card.

The documented program includes:

- Damage, theft, or loss within 90 days, up to $500 per item.
- Price protection within 90 days, up to $500 per item.
- Reimbursement of return shipping and restocking fees for an item returned within 90 days, up to $250 per item.

Check [Link's protection terms](https://support.link.com/questions/what-s-covered-with-protections) before presenting these as current terms. The user files a claim with Link. You cannot open, inspect, or settle a claim.

## Cancellations, refunds, and subscriptions

- Confirm payment cancellation from the checkout result. Closing a browser task or revoking purchase preapproval does not itself void an issued card. A confirmed Link payment cancellation voids its one-time card; a hold may take time to release. Resolve any uncertain order before replacement payment.
- A completed charge has no Wallet refund button. Help the user follow the merchant's refund or cancellation process. After submission, the merchant decides whether the order can still be stopped.
- Link protections may apply separately from the merchant's return policy. Describe both without promising an outcome.
- A Wallet credential does not authorize an unrequested trial, renewal, or subscription. The terms shown in the merchant checkout control what the user is accepting.

## Scheduled purchases and special cases

- A scheduled or background task can prepare a checkout and wait for the user's approval. In ordinary checkout, an Allow on a scheduled task's payment approval also covers that task's later purchases from the same store with the same payment method, until the task is deleted or the user removes it on the permissions settings page. Purchase preapproval covers one order, either now or later from a scheduled task set up for it, such as buying at a set time or when a price drops. Other background work cannot preapprove, batch, or automate purchase approval.
- Ticketmaster's connector searches events and returns checkout links. It does not buy tickets. A ticket purchase uses the relevant ticket skill and a supported checkout route, or the user can finish from the returned link.
- A purchase requested in a voice call uses the same execution route and required payment approval as the corresponding text request.
