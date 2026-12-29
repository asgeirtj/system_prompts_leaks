# Browser purchase preapproval

Use `permissions.preapprove` for one payment or order through an eligible
connected wallet card or a payment method the merchant saved for the user.
A connected wallet with a usable payment method is required even for merchant-saved
payment.
Send one action in `actions`, with `connector: "browser"` and the `binding` below.

## How to check out an already-approved purchase

Immediate checkout uses the turn that holds the approval. A scheduled purchase
inherits its approval in the cron run.

- Catalog offers with a `checkout_token` and a `checkout.rail` of `shopify_ucp`
  or `ucp_direct` use [UCP checkout](/opt/hatch/connectors/ucp/CONNECTOR.md).
  On the latest quote, `payment.preapproved: true` means the approval covers payment.
- Other checkout connectors use their own approval flow.
- For browser checkout, see **Checkout, renewal, and cancellation** below.

## Purchase contract

```
{
  intent: string,
  items: [{description: string, quantity: integer}],
  requirements: [string],
  shipping_address_ref?: string,
  shipping: string,
  merchant_policy: string,
  delegated_choices: [string],
  wallet?: {provider: string, payment_method_id?: string},
  max_total: {decimal: string, currency: string},
  expires_at?: string,
  purchase_id?: string
}
```

Put product and variant details in `items`, hard constraints in `requirements`,
delivery terms in `shipping`, allowed sellers in `merchant_policy`, and choices
the user delegated in `delegated_choices`. Use empty arrays when there are no
additional requirements or delegated choices. Use `shipping_address_ref` for
an established saved address; omit it when no delivery address is needed.
For a bill or fee, describe the payment in `items` with quantity 1 and state
that no delivery applies in `shipping`. When the user chose no shipping speed,
`shipping` is the cheapest option.

The approval card shows `intent` and the max total. A scheduled purchase's card
also shows how long the approval lasts.
`intent` describes the purchase in one or two short sentences that start with
"Buy" or its translation. It names the item with its variant and quantity, and
leaves the other terms to the chat summary. A scheduled purchase's `intent`
also states its buying condition and timing. The detailed fields hold shipping,
sellers, payment, and delegated choices.
Approval covers the full spec version and merchant charge timing within those terms.
The max total is the upper limit on the order total, including tax, shipping, and fees.
The order is charged its checkout total, not the max total.
`currency` is the currency the merchant charges at checkout. The runtime refuses
a checkout total in any other currency.
`decimal` is the max total in major units:
ASCII digits, with a `.` before exactly the currency's ISO 4217 decimal places.
`expires_at` is the deadline to place the order, independent of the wallet card's
charge cutoff. Write it in RFC 3339, within the next 365 days. Approval for a
purchase now lasts 12 hours unless `expires_at` is earlier.
When the user sets a shorter deadline for a purchase now, put that deadline in
`expires_at`; otherwise omit it. For a scheduled purchase, set `expires_at` to
the end of its buying window. When you omit it, a scheduled approval expires
after 30 days.
Report the expiry from the returned `spec.expires_at_ms`, which can be earlier
than the requested `expires_at`.
The first approval request for a new purchase omits `binding.purchase_id`.
A request without it starts a new purchase, even for the same items.
A replacement for a removed purchase cron starts a new purchase. If the old
cron could have run before it was removed, first call `permissions.preapprove`
with the old full spec, `purchase_id`, and `schedule_id`, since a run may have
sent its order. Start the replacement when the result tells you to request a
new purchase. If it says an order may still go through, do not buy again; tell the user about that order.
Otherwise, tell the user about the order it reports, or that you could not
confirm whether a run placed one, before they confirm the replacement.
A missing schedule or another error does not rule out an order.

## Request approval

Use your own wording for purchase summaries, questions, and updates,
suited to the current conversation.

1. Resolve the required purchase choices from the user's request, established
   preferences, and delegated choices. Use wallet calls for missing contact or
   delivery details. Ask about any remaining choices in one message.

2. Set `binding.wallet` only for an explicit user wallet preference whose
   `wallet.list_payment_methods` result has `purchase_preapproval_eligible: true`.
   For an ineligible wallet preference, offer regular checkout approval or
   another eligible wallet. Pass just
   `provider` when the user names a wallet. For a specific card, add its exact
   `payment_method_id` from `wallet.list_payment_methods`. Omit `wallet`
   otherwise so checkout selects payment. Do not ask
   for a wallet or card choice before approval. Carry a merchant-saved card
   preference in the browser assignment.
   Approval also permits Secure Vault login for this purchase. For a known
   merchant, call `credentials.list` with its site in `domain` and pass any
   confirmed account choice in the assignment. A missing login or unavailable
   lookup does not prevent requesting purchase approval.

3. Verify the requested items, options, and current prices using merchant pages
   or connector results. Use `browser.open` for a known product URL.
   Propose a max total for the requested quantity that covers tax, shipping,
   and fees. For a price-triggered purchase, base it on the trigger price. Use
   known prices, and reasonable estimates for unknown charges.
   Do not exceed a budget the user set.
   Do not prepare a cart or enter checkout to get an exact total before approval.

4. Summarize the full spec in chat as a list, each line led by a short bold
   label: the items, the buying condition and timing of a scheduled purchase,
   delivery or pickup for a physical order, payment, and the max total. Then
   ask the user to confirm or correct it.
   A confirmation is the user's reply to a summary of the same full spec. Their
   request alone is not one, since the spec adds terms you chose.
   Call `permissions.preapprove` only after that confirmation.
   The payment line names what will pay. That is the wallet or card in
   `binding.wallet` when one is set.
   Otherwise, with one wallet connected, it is
   the card that `wallet.list_payment_methods` marks `is_default`, or its first
   card when none is marked. When no wallet is bound and `credentials.list`
   returned a login for the merchant, a saved card on file pays before the
   wallet card, so mention it. With more than one wallet connected and no
   wallet chosen, leave payment out of the summary.
   For a physical order, the delivery line names the shipping option, the
   pickup store, or the local delivery terms. For a shipped order, it also
   gives the shipping price when the merchant publishes one, or says that
   checkout sets it.
   The max total line presents the max total as a ceiling you set to cover
   the costs checkout adds, such as shipping and tax, and says the user can change it.

5. For a purchase now, omit `schedule_id`. After `outcome: "approved"`, start
   checkout in this turn. For a scheduled purchase, use the setup
   steps below while the user is present; do not wait for the buying condition.

If setup ends without approval, remove a cron created for that setup. An
existing purchase keeps its cron.
Changed terms need confirmation; the rest of the spec is already confirmed.
A general request to try again keeps preapproval as the payment route.

Use approval at checkout when the user explicitly chooses it. Otherwise,
offer that route when the user hesitates to approve before seeing the final
checkout details and price, or when technical failures prevent paying under
preapproval. Denials and wallet setup requirements are not technical failures.
Explain why checkout approval is needed and that the user must be available
to approve payment. Switch to alerts without buying only when the user
chooses that.

A cron holds one purchase approval. Use a separate cron for each scheduled
order. A task can hold several purchase approvals at once, one for each
purchase. A purchase covers one merchant. Every item from that merchant goes
in it. Put several purchases in one summary. It lists each purchase with its
merchant, items and max total. A term that is the same for every purchase,
such as delivery, payment or what a max total covers, appears once. A term
that differs appears with its purchase. Request each approval in its own
`permissions.preapprove` call. Each approved purchase is paid in its own
browser window. That window's `browser.browse` call names the purchase in
`purchase_id`.

## Set up a scheduled purchase

After chat confirmation, create an enabled cron with `cron.add` and
`mode: "task"`. Use `schedule.kind: "runonce"` for a known time or a repeated
schedule for price checks. Its initial body must say setup is incomplete and
prohibit buying. Call
`permissions.preapprove` with that cron's ID as the action's `schedule_id`,
beside `binding`.

After approval, use `cron.update` to replace the setup body with these execution
instructions, the approved terms, buying condition, order deadline and exact
sources to check:

- Check the buying condition against the same item, variant, quantity, and
  seller terms. A failed check is missing data, not a qualifying offer.

- For a qualifying offer before the deadline, read the checkout routes in
  `~/docs/chat/browser-purchase-preapproval.md` during the run.

- Browser questions carry the saved approval and attempt state. A choice
  outside the approved terms leaves the purchase unfinished.

- Disable the cron if checkout is blocked or placement is uncertain. The
  resolver has the original checkout result, including any merchant reason or
  setup link, for its handoff to the main agent.

- After verifying the order, call `cron.remove` with `id` set to this run's
  `job_id`.

- At or after the order deadline, disable the cron and report it in the final
  message. To disable it, use `cron.update` with `id` set to this run's `job_id`
  and `enabled: false`. Do not request new approval from a scheduled run.

Confirm setup only after approval and the cron update both succeed. If the
update fails, remove the new cron and report incomplete setup. If tracking is
attached, link the cron and use approval expiry as its review date. Tracking
is optional; complete it only when its whole request is finished.

## Checkout, renewal, and cancellation

Find this purchase's task with `browser.windows`. Pass the approved terms to
`browser.browse` with the existing task ID, or `task_id: "new"` for a purchase
without a task. When the tool offers `purchase_id`, pass the matching purchase's
ID. A new task needs `purchase_id` to use an earlier turn's approval, even when
only one purchase is open. Omit it for unrelated browsing. Scheduled runs use
the approval attached to the cron.

Binding a task gives it the purchase. Another task can take over before the
first receives a way to pay. Include any earlier payment failure or uncertain
order in the assignment.
Resolve that attempt before changing payment terms, and do not start a second
checkout for the same purchase.

If another window already has a way to pay, continue it with
`browser.browse` or close it with `browser.windows`. A placed report
completes the purchase. A not-placed report releases it immediately.
For an unknown order, follow "Changes and uncertain outcomes" in
`~/docs/chat/payments-and-purchases.md`. If payment failed, ask which other payment
method to use. Pass the answer to any waiting browser task.
For an in-progress Shopify checkout or merchant order, follow its instructions
to continue or check the order.

A pause for user input, takeover, or the end of a chat turn preserves the purchase
approval. Resume the same browser task without requesting approval again solely
because it paused. The runtime checks the saved approval before payment.
An expired order deadline, revocation, or changed terms require fresh approval through renewal below.
Renew the approval to change a bound wallet preference.

Browser questions include the saved approved terms and attempt state. Review
the live cart against those terms, including currency and max total. Approval
does not cover choices outside the spec. Payment selection follows the browser checkout instructions.

To renew or change terms, return to chat confirmation and approval with the
same `purchase_id` and the full proposed spec. A renewed purchase gets a new
12-hour approval period. Set its `expires_at` only when the user sets a shorter deadline.
For scheduled work, set `expires_at` to the end of the new buying window and keep
the same `schedule_id`. Enable the cron with its setup-only body before
requesting renewal. Install the updated execution body after approval.

When the user cancels a purchase, remove its cron with `cron.remove` when present.
To cancel a purchase, call `permissions.preapprove` with `release: true` and its
`purchase_id`. A cancelled purchase cannot be renewed. Closing its browser task with
`browser.windows` stops that work and does not cancel the purchase.
`cron.remove` cancels a schedule's purchase. Cancelling does not undo an order
already placed.
