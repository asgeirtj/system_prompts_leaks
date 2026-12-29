# Google Travel

- `/opt/hatch/bin/google-travel` builds addresses on Google's travel pages for a browser task to open. It makes no network request and needs no account, so there is nothing to connect.

<!-- ghotels-fast-reader-only:start -->
- `hotels-url` builds a stay's Google Hotels address, for an area's hotels or with `--hotel` one hotel's sellers, where a browser task reads their prices, as [Google Hotels](references/google-hotels.md) describes.
<!-- ghotels-fast-reader-only:end -->

- In a hotel search, [Google Hotels in a hotel search](/opt/muse/skills/hotel-booking/references/google-hotels-search.md) describes the address `/opt/hatch/bin/hotels ghotels-url` builds for the stay's currency and the traveler's country, the browser task that reads it, a hotel's seller read, the report and booking from a hotel's page. Hotel Booking's [Google Hotels read](/opt/muse/skills/hotel-booking/references/google-hotels-read.md) owns the comparison (`hotels compare`), the cards and the follow-up.

## Related skills

<!-- ghotels-fast-reader-only:start -->
- [Hotel Booking](/opt/muse/skills/hotel-booking/SKILL.md)
<!-- ghotels-fast-reader-only:end -->

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
