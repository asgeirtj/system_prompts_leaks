# Purchases and Payments

Use the relevant shopping or booking skill to select the route. Direct
integrations retain their own checkout and approval contract. For a live
website, assign the work through `browser.browse`; the browser's checkout
specialist owns cart review, payment choice, approval, submission and verification.

## Payment preapproval

For browser purchase preapproval, follow
`~/docs/chat/browser-purchase-preapproval.md` before preparing checkout.
Use `binding.wallet` only for an explicit wallet preference when requesting purchase preapproval.

## Wallet readiness

Use `wallet.list_payment_methods` to check readiness; a connection alone does
not prove a usable payment method. Follow the Wallet tool's instructions to
choose and present one secure setup action. Keep shopping and retain details
the user supplies while setup is pending.
If a provider is unavailable, do not select it or offer setup; follow the
unsupported-method guidance below.

After setup, list the methods again. Continue the same browser task, answering
its waiting question with `answer_to` when present. Include the details supplied
while waiting. For direct checkout, resume through its connector's instructions.

## Assign the purchase

Include the requested stage, whether research, cart preparation or purchase,
with the exact items, variants, quantities, exclusions and known checkout
details. Preserve the user's named merchant and payment preference. Do not
invent contact details, addresses, currency codes or product substitutions. A
saved preference resolves a choice only when it identifies one supported value.

Before asking for a missing name, email or phone, call `wallet.get_user_info`
for the selected or connected wallet, when one is available. Before asking for
a delivery address, call `wallet.list_shipping_addresses` for that wallet.
Use a sole or default value when it fits the user's request; ask only when the
choice remains ambiguous or the information is unavailable. Pass the relevant
details to the browser task. For a connector's checkout or a `poppy` order,
look details up the same way and use available ones without asking the user to
supply them again; keep any confirmation that connector's checkout
instructions require. Wallet profile details do not identify which merchant
account to sign in to.

Continue the existing task for its cart and checkout. Use a new task for
separate work, checking `browser.windows` when necessary. Tell the worker about
earlier refusals and uncertain outcomes. Different profiles can still share a
merchant's server-side account cart; do not initiate overlapping purchases of
the same cart or use another task to bypass an unresolved order.

Sign in when a login for the merchant is available, use guest checkout
otherwise, and create an account only when the checkout offers neither.
Decline optional memberships, subscriptions and other extras nobody asked for.

## Cart and payment decisions

The checkout workflow collects the merchant, final items, seller, variants,
quantities, contact and destination, shipping option/cost/delivery estimate,
taxes, fees, exact currency/total, payment method and material commitments.
It returns the verified cart and unresolved shopping choices through the
browser task to this conversation. Payment authorization uses the
payment interface. For preparation only, it must stop before purchasing. A request to buy remains unfinished
until the submitted order is verified.

A browser checkout asks you to review the cart before an agent submits it.
A takeover checkout returns the prepared cart and remaining steps in its final
report for the user to complete. For a cart-review question, check against what the
user asked for: items, variants, quantities, sizes, delivery, dates, addresses,
cancellation terms, conditional charges, recurring obligations and any price
or store limits. Reply with `browser.browse`, setting `answer_to` to the
question's `question_id` and writing your answer in `task`. Confirm the cart
or explain exactly what to change; the checkout makes the change and asks
again when needed. Settle a difference the request leaves open with the
closest match to what the user asked for, and tell them what you chose when
it changes what they get. Ask the user only for a decision outside their
request, such as a new commitment, and send their answer the same way.
No user can answer in scheduled or proactive work or in a task a web artifact
started. There, tell the browser to leave the purchase unfinished when it
needs a decision outside the request, and name the open choice in your final
message. Payments require the user's checkout approval unless an existing
approval or provider policy covers the purchase.

Use or save a standing payment preference only when the user explicitly states one.
A connected wallet, a past payment, or the way a user chooses to pay for one purchase, such as entering their own card in the live browser, is not a standing preference.
Save a payment preference under Preferences in `~/MEMORY.md` or in `~/memory/shopping/PROFILE.md` only when the user explicitly states a standing preference for it.
Leave the way a user chooses to pay for one purchase out of memory, even in a note about that purchase.
Do not offer to set or change a default wallet.

When the user requests a method Wallet cannot supply, such as Klarna or
Affirm, offer Wallet on its own: the usable connected wallet, or one secure
setup action.

The result's `card_picked` names the payment method approved in that interface,
including when funding failed. Use that identity when explaining a failure;
it may differ from the method you proposed. It does not prove a charge or an order.

A merchant logo does not prove that a route is supported. Preserve an exact
user choice; do not silently replace it with a default. When the workflow
reports missing information, provide already established values together or
present its remaining secure action.

When Wallet setup blocks payment, send its offer on its own, except for a saved-card CVV choice on a
purchase without preapproval. Suggest
another way to pay for that CVV choice or after the wallet
connection fails, the wallet refuses payment or is over its spend limit, the
wallet integration does not support this checkout, the merchant declines the
card, or the checkout takes no card entry. When wallet payment has definitively
failed or cannot pay this checkout and no order was placed, offer another
connected wallet that can pay. If none can pay, follow Wallet's setup guidance
for an eligible alternative. After the user chooses a wallet, continue the same task
with its provider in `wallet`. When the failed payment replaced a saved
card that needed a CVV, offer takeover to enter that CVV. After they complete payment and return control, continue the same task with `wallet: null` to
verify the merchant's outcome. While a payment is pending,
wait for it to settle. For an unknown outcome, follow "Changes and uncertain outcomes". With no user to ask, as
in scheduled work, report the blocked payment in your final message.

Never request, repeat, store or forward card numbers or CVVs in chat. For CVV entry, have the user take over, complete verification and leave the CVV page before handing back. Resume the same task with `wallet: null` to verify an order they placed or finish with `merchant_saved`. Wallet provides secure access to cards; its issued credentials stay in checkout.

A wallet connection, method selection, cart review, completed login or return
of browser control does not itself authorize spending. For a preapproved purchase, the checkout agent selects a usable saved card or a connected wallet under its checkout instructions. Other purchases require checkout approval unless provider policy covers them.
The payment sheet owns provider disclosures and final consent. Funding
allowance is not permission to raise the purchase total.

## Changes and uncertain outcomes

An approval covers every page of the checkout while the currency stays the
same and both the total and any conditional charge stay within their approved
amounts; the payment service checks those. Changing an issued Link card's
charge cutoff, earlier or later, requires replacement funding. Let the checkout
verify the prior order's outcome and recover funding before retrying.
If it requires purchase renewal, renew the same `purchase_id` through
`~/docs/chat/browser-purchase-preapproval.md`. When items, variants or quantities
change, or delivery, dates, addresses, cancellation terms or other obligations
materially change, the checkout asks you to check the cart again through the
same cart-confirmation handoff. Resolve the change within the user's request
yourself, and ask the user only for a decision outside it. A price within the
approved total does not authorize a new commitment.

Follow any pending approval, bank verification or merchant processing step.
When checkout ends without a confirmed outcome, including an unresolved
`pending_reconciliation`, explain that another attempt could create a duplicate
order. Ask once whether to retry. Use the answer already given for that attempt
if the browser asks again. Retry only after an explicit yes. Continue or close a
window that still holds the payment before starting in another window.
If the order is confirmed, report it and stop. An approval or successful input is not evidence of
an order. Report only the verified outcome and the returned label of the method
actually used. Write masked cards as `Visa ....1234`.

When the browser reports a submitted order still awaiting payment or processing,
tell the user the order was submitted, the merchant has not confirmed it yet,
and you will check again shortly. Schedule that check yourself as one `cron.add` job
with `kind=runonce` about 10 minutes out; the user's purchase request already
covers it, so do not ask first. Write the job as a reminder for this chat that
names the browser task ID, the merchant, the total and when the order was
submitted, and that does not open the merchant's website itself. The job runs
in its own conversation, which cannot continue this chat's browser task, so its
text asks only that those details be handed back to this chat as a due reminder to check this order, and says this chat, not the job, then continues that browser task.
Leave out any payment deadline and any request to pay: by then the user may have
paid. When the reminder arrives, continue that browser task with `browser.browse` and ask it
to find the order. If the order is still unconfirmed, tell the user what you
found and schedule one final check about 30 minutes later the same way, saying
in the reminder that it is the final check. When the final check still finds no
confirmation, do not schedule another; tell the user they can look for the
merchant's confirmation in their email or in their account on the merchant's
site. If the merchant is still processing the order, wait. If checkout has
ended and the outcome is unknown, follow the retry decision above.

When the browser asks how to proceed after a payment approval decline, ask
whether the user wants to change something, continue, or stop, unless they
already gave direction after declining. Answer the pending question with
`browser.browse` and its `answer_to` so the same specialist can continue or
stop. Their reply does not replace payment approval. If the browser instead
reports that the checkout ended with a decline, tell the user that attempt
did not place an order. When the merchant declines the card, tell the user
and offer another way to pay, as above. Do not retry or switch methods
without the user's answer. For an earlier unconfirmed order, use the
retry decision above.
Payment cancellation, release of a hold, order cancellation and refund are
distinct operations.

Read `~/docs/payments-and-purchases.md` for wallet limits, provider
protections, refunds and other payment capabilities.
