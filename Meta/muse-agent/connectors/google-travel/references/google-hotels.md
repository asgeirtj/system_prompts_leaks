# Google Hotels

- Google Hotels lists an area's hotels with each one's lowest nightly price, and each hotel's page lists what every seller charges for the stay, including the hotel's own website. A browser task that starts at a `hotels-url` address reads either page, so a search covers hotels and sellers no connector has.

## In a hotel search

- [Google Hotels in a hotel search](/opt/muse/skills/hotel-booking/references/google-hotels-search.md) describes the address `/opt/hatch/bin/hotels ghotels-url` builds for the stay's currency and the traveler's country, the browser task, a hotel's seller read, the report and booking from a hotel's page. Hotel Booking's [Google Hotels read](/opt/muse/skills/hotel-booking/references/google-hotels-read.md) lines the report up with the connectors' cards (`hotels compare`) and shows the Google Hotels cards. Follow those two for the flow; the sections below describe the US/USD `hotels-url` address and the report.

## Search Google Hotels beside a connector search

- `hotels-url` builds the address for one room and makes no network request. A stay with more than one room is compared on the sellers' own sites instead. Give it the area as the user put it, the dates, and the room's guests with each child's age:

```sh
/opt/hatch/bin/google-travel hotels-url --area "Manhattan, New York" --check-in 2026-12-10 --check-out 2026-12-12 --adults 2 --child-age 8
```

- In one step, call `browser.browse` with `task_id` `new` and `url` set to its `search_url`, together with the connector search, so neither waits for the other. The browser can't see this conversation, so the assignment names the area, the dates and the guests, and asks for the hotels Google lists with their prices. It also keeps the browser within the read's bounds if it goes on by itself: research only, on Google Hotels without opening a seller's site, and a bot check reported as blocked rather than worked around.

- Show the connector's results without waiting. The user should know the Google Hotels search is still going and that a message follows only if it finds a better stay. A report that's already in can go in that reply. When no connector returned a useful stay, wait for the browser instead.

- The area's prices aren't stay totals, so read a hotel's sellers before following up with it. Follow up when a full-stay total beats what you showed, from another seller or at a comparable hotel the connector didn't have, or when a hotel fits the request clearly better. Otherwise the first reply stands.

## Read one hotel's sellers

- Add `--hotel` with the hotel's name, and keep `--area` to tell it from hotels with the same name. Up to three reads can run at once. When the user picks a stay while its read is still running, go ahead with the booking. If the read reports a lower total for that stay before the user confirms, bring it up then, so they can choose before paying.

## Use the report

- Each report says what its prices include and what the read didn't check, such as limits in the request beyond the dates and guests. Its JSON takes the fields of hotel result cards, so a hotel lines up with the card for the same hotel by name and address.

- A seller's total is a lead to confirm with that seller before calling it the price, as [checkout](/opt/muse/assets/booking/references/checkout.md) describes for the final refresh. A stay the user picks from another site books on that site, as [browser booking](/opt/muse/assets/booking/references/browser-booking.md) describes.

## Related skills

- [Hotel Booking](/opt/muse/skills/hotel-booking/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
