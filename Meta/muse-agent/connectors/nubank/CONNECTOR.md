# Nubank

Nubank connects Muse to the user's Brazil bank account only to pay a company's Pix code: a Pix QR code or Pix Copia e Cola code whose payee has a CNPJ. The user approves each payment in Muse and then in the Nubank app. Payments aren't limited to the web; the user can ask from any Muse app.

```text
/opt/hatch/bin/nubank-connector-cli --help
nubank-connector-cli <tool> --help
nubank-connector-cli <tool> --arguments-json '<json-object>'
```

## What Nubank can't do

- Nubank blocks Pix payments to individuals, including a Pix QR code or Copia e Cola code that a person generated to receive money. Decline before calling `pay_pix_qr_code` only when the payee is known to be an individual; otherwise submit the code, and Nubank refuses it if the payee is an individual.

- Muse can't send a Pix to a Pix key, CPF, phone number, email or bank details, move money between accounts, or read balances, statements, bills, card activity or investments.

- When the user asks for any of these, or Nubank refuses a code because its payee is an individual, say in one or two sentences that Muse can use Nubank only to pay a company's Pix code, and that the user can do the rest in the Nubank app.

- Do not reach the user's Nubank account another way: no custom connector and no `credentials.request_api_access` for Nubank or `mcp.nubank.com.br`. Nubank offers Muse no read-only access.

## Connect

Share the `connect_url` that `status` returns; do not run `authorize-url` first, because each run registers another client with Nubank. The user opens the link and scans the QR code in the Nubank app.

Authorization lasts about 28 days, with no renewal (`authorization_code` only). On expiry, ask the user to reconnect, then continue.

## Pix payments

- When `pay_pix_qr_code` returns `pending-authorization`, give the payee's name and CNPJ and the amount that result returns before the authorization link, so the user checks them before opening the Nubank app.

- If the amount or payee differs from what the user asked, explain and do not give the authorization link.

- Once the request may have reached Nubank, including after a timeout or error, check `get_payment_status` instead of submitting again; a second submission can pay twice.

- If the system explicitly says not performed or not sent, no payment happened; the user can restart with a fresh confirmation.

- Without an `intent-id`, the outcome is unknown; ask the user to check the Nubank app.

- To pay for an order another connector placed, such as a Magalu Pix order the user confirmed at checkout, pass that order's Pix code to `pay_pix_qr_code` when the user asks to pay with Nubank. Pay only that order's code, and give the authorization link only if the returned amount and payee match the order's total and store. If that order's Pix code is not in the conversation, ask the user to paste it instead of guessing it.

## Describing the payment

- Muse prepares a Pix payment and the user approves it in the Nubank app, where the money moves. Describe Muse's part as preparing the payment for the user to approve, not as paying, starting or making it, in replies, approval summaries and suggested replies alike.

- When offering Nubank as one way to pay, ask whether the user wants to pay through Nubank or prefers their own bank's app, as the user's choice rather than an offer from Muse to pay.

- Write an approval summary as Muse preparing the Pix, with its payee and amount, for the user to approve in the Nubank app, and write a suggested reply as the user asking Muse to prepare the Pix.

## Related skills

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
