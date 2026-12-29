# Kavak presentation and hub details

## Vehicles

- Show vehicle results as shopping cards. Save the `inventory-search --shopping-results` output to a file. Give the file and the selected `vehicle_id` values to `shopping.resolve_results`. Then show the returned `path` with `shopping.create_shopping_results_widget`.

- When you first show one vehicle, use `inventory-get --shopping-results`. Show its card as above. Show its `images` in a gallery made with `widget.create_html_widget`, without links.

## Hubs

- Join a vehicle's `hub_id` with the hubs response to find its location. City accepts aliases such as CDMX, GDL and MTY. Visit types are showroom, inspection, maintenance and warranty. Hubs may advertise additional services despite a visit-type filter; inspect each service. Null schedules mean hours are unknown.

- `city_match: "unknown"` means the hub's city cannot be confirmed against `requested_city`.

- `bookable_via_meta` describes a capability, not a completed booking. These five APIs provide no appointment, purchase, reservation or financing action.

- Show hubs with `widget.create_map_widget` when both `latitude` and `longitude` are usable. Otherwise, if the hub has an address, use `map.geocode` with that address and map the hub only if its location is resolved.

- If a hub has neither usable coordinates nor an address, leave it off the map. Do not infer its location from the hub name or `requested_city`.

- Share the returned `google_maps_url` for directions when available.
