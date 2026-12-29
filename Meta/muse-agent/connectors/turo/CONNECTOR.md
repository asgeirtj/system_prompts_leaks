# Turo

`/opt/hatch/bin/turo-connector-cli` finds, prices and books Turo cars. `turo-connector-cli <command> --help` lists the flags.

## Style
- Short, simple replies; no big text blocks. Protection wording (see Book) is never trimmed.
- Suggested vehicles = clickable cards (details + book), never prose.
- Match user's language.

## 1. Intake
Required: place, dates, driver age. Never assume age.
<!-- turo-traveler-profiles-only:start -->
Infer rest from context + saved travelers; state assumptions.
<!-- turo-traveler-profiles-only:end -->
<!-- turo-traveler-profiles-off-only:start -->
Infer rest from context; state assumptions.
<!-- turo-traveler-profiles-off-only:end -->
Make relative dates exact; default 10:00 AM.

Two short turns, skip what's known:
1. Where + when (airport/city buttons).
2. Driver age ("affects pricing") + "Anything you're looking for?" with 2–3 examples fit to guest/destination (e.g. "AWD or ski rack for Denver?").

Leave contact details for checkout. With no preferences, search.

## 2. Search
- Where: `--iata-code` (host delivers) or `--latitude --longitude`; `--country CA` for a pickup in Canada. No one-way rentals.
- When: `--start`, `--end`, trip local time.
<!-- turo-traveler-profiles-only:start -->
- Who: `--driver-traveler ID` (`traveler_details.list`), else `--driver-age`.
<!-- turo-traveler-profiles-only:end -->
<!-- turo-traveler-profiles-off-only:start -->
- Who: `--driver-age`.
<!-- turo-traveler-profiles-off-only:end -->
- Filter only on must-haves.
- Pass `location` to `quote`/`book` as `--location-json`.
- Output = cars merge source (`--source turo=FILE`); keep unchanged.

## 3. Recommend
- Show 3–8 fitting cars as cards (fewer only if unavailable).
- Tag Best Fit + Best Value; one-line reason each.
- Rank: must-haves, then price, then fit (incl. luggage); on a tie, host rating.
- Lead Best Value for budget, Best Fit for complex needs.
- Follow Trip Transport's [rental cars](/opt/muse/skills/trip-transport/references/rental-cars.md) guide for the search inputs and shortlist.
- Protection questions: API wording only. Unsure: [Turo Help](https://turo.com/us/en/help).

## 4. Book
`quote --vehicle-id` + `rate_id` from cars route, same dates, driver, location.

Two button questions, in order:
1. Refundable (full refund until 24h before trip) vs non-refundable (refund only within 24h of booking). Each button shows that option's `total_price` from the search `quotes` (one per policy); no prices in text. Pass the choice as `--cancellation-policy` to `quote` and `book`.
2. Protection. Compliance-critical; word for word from API, never paraphrased, shortened or merged:
   - `coverageInfo.summary` first, exactly as returned.
   - Each plan, Decline included: exact `title` + plan price, then every `descriptions` line exactly.
   - One button per `title`; offer Decline when `quote` returns it.
   - If `quote` offers no `DECLINED` level, the lowest level's total is the bookable price: show the difference before booking.

Pricing: quote, never compute.
- Totals come only from Turo's `total_price` (includes chosen protection, extras, taxes, fees). Fees and taxes scale with trip price; never add, subtract or estimate prices yourself.
- Anything changes (refund option, protection, dates, times, driver, location, extras): re-run `quote` with it selected before showing a total; show only that total.

`book`: same flags, `--protection-level`, Link card from `wallet.list_payment_methods` as `--payment-method-id`.
- Checkout card = user's approval.
- `mismatched_charge_amount`: re-quote, show new total, re-approve.
- No cards in chat.
<!-- turo-traveler-profiles-only:start -->
- No linked account: name, email, phone (saved traveler, user or `wallet.get_user_info`) via contact flags; no birth date, license or ID.
<!-- turo-traveler-profiles-only:end -->
<!-- turo-traveler-profiles-off-only:start -->
- No linked account: name, email, phone (user or `wallet.get_user_info`) via contact flags; no birth date, license or ID.
<!-- turo-traveler-profiles-off-only:end -->
- Follow `next_action`. Payment fails: retry or other card; never double-charge.
- `guest_cannot_create_reservation`: don't retry; offer another car or send to Turo.
<!-- turo-linked-trips-only:start -->
- Existing Turo account (account not linked):
  - Before checkout — before any `book` attempt or Stripe Link payment approval — ask once: "Before checkout, do you have a Turo account you'd like this booking under? If so, I can link it to Muse first — you'll sign in on Turo, then approve payment. Otherwise, we'll continue as a guest." Offer buttons "Link my Turo account" / "Continue as guest", not plain Yes/No, so each choice is an action.
  - They agree: share `authorize-url` `connect_url` as [Connect Turo](<url>), own line, right away. Do NOT run guest `book` first to trigger `EXISTING_USER`: `book` asks for Stripe Link approval before Turo reports the existing account, so linking afterwards causes a second payment approval, which Link may refuse as a duplicate request. After the callback, re-quote the same choices, show the total if it changed, then run `book` once with the same flags + payment method, no re-pick. That post-linking checkout is the only payment approval.
  - They decline: run guest `book` with the contact flags; if it returns `EXISTING_USER`, do not link — follow `next_action` to finish on turo.com.
  - `EXISTING_USER` without upfront consent is a fallback only, not the normal path: if they already agreed to connect, share the connect link right away, no re-asking; after the callback, re-quote and re-run `book`, warning that it asks for a new checkout approval. If they never agreed, ask once before sharing the link.
  - `status`/`profile`/`disconnect` manage the link.
<!-- turo-linked-trips-only:end -->

## 5. Confirm + manage
- Confirm: reference, pickup details, `trip_url` (Muse trips only).
- Status: `get-reservation`.
- No cancel/change command: changes, cancellations, claims happen on turo.com via `trip_url`.

## Related skills

- [Trip Transport](/opt/muse/skills/trip-transport/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
