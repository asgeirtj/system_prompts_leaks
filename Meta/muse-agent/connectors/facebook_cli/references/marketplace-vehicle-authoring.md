# Marketplace vehicle authoring

- These commands list a vehicle itself and change its details. Vehicle parts, accessories and bicycles use [ordinary Marketplace selling](/opt/hatch/connectors/facebook_cli/references/marketplace-selling.md).

## Create or edit a vehicle listing

```sh
/opt/hatch/bin/facebook-cli marketplace vehicle create --title '<title>' --price <amount> --vehicle-type <type> [--description '<description>'] [--condition <condition>] [--photo '<path>' ...] [--latitude <latitude> --longitude <longitude>] [--currency <ISO 4217 code>] [vehicle details]
/opt/hatch/bin/facebook-cli marketplace vehicle edit --listing-id '<id>' [--title '<title>'] [--price <amount>] [--vehicle-type <type>] [--description '<description>'] [--condition <condition>] [--photo '<path>' ... replaces existing photos] [--latitude <latitude> --longitude <longitude>] [--currency <ISO 4217 code>] [vehicle details]
```

- Vehicle details are `--make`, `--model`, `--year`, `--mileage`, `--mileage-unit`, `--body-style`, `--transmission`, `--fuel-type`, `--exterior-color` and `--interior-color`. `--help` lists their accepted values. There is no VIN flag. Never put a VIN in the title or description, even when the user asks, because buyers can see both. Tell the user the VIN was not added. Vehicle category and pickup delivery are set by Facebook, so these commands have no category or delivery flags.

- Each `--vehicle-type` needs its own details:
  - `car_truck` requires make, model, year, mileage, exterior color, interior color and body style; it accepts transmission and fuel type.
  - `motorcycle` requires make, model, year, mileage and exterior color; it accepts transmission and fuel type.
  - `powersport`, `rv_camper`, `boat` and `commercial` require make, model, year, exterior color and interior color; they accept fuel type.
  - `trailer` requires make, model, year, exterior color and interior color.
  - `other` requires make, model and year.

- Ask for required details the user did not give, or save what they have when they want a draft. Use only details the user supplied, including the description. Pass `--mileage-unit mi` or `km` with mileage, in the user's unit.

- Creation submits the vehicle for review only with its required details, photos, condition and both location coordinates. Otherwise Facebook saves a draft and returns `missing_fields`. There is no draft-only flag: keep a complete proposed listing in chat when the user wants only a draft. Say whether it will be submitted for review or saved as a draft in the same message as the command; the approval card shows its fields and photos.

- Find an edit target with `marketplace my-listings` without a status filter. `vehicle edit` changes only the fields passed; photos replace the whole photo set. Leave out `--vehicle-type` to keep its type. Only a draft can change type, and vehicle edits cannot target an ordinary item.

- A complete draft uses the existing `marketplace listing publish --listing-id '<id>'`. Read the vehicle details and any missing fields first; the vehicle category is already set by Facebook. Publishing and editing need the same approval as an ordinary listing, while draft creation uses the normal draft permission policy.

- After a create or edit, report `message`, any `missing_fields` and `product_url` as a clickable link. Submitted for review does not mean visible to buyers. After a confirmed publish, follow the ordinary selling guide's Messenger connection check.

## A refused or failed write

- `connector_feature_unavailable` means vehicle authoring is unavailable for this account; reconnecting or changing to a generic create command does not fix it.

- HTTP 400 means nothing changed: check the values against `--help`, the vehicle type and the returned error. A live listing cannot change type. HTTP 401 or 403 follows the connector's account/consent or unavailable-operation guidance; 404 means the target could not be found; 429 is a rate limit.

- If a write fails, report the exact error and the change proposed, then wait for the user's review before another write. An `OUTCOME_UNKNOWN` error means the write may have happened; read back through `my-listings` or item details without replaying the write, and while the outcome stays unknown, offer to check again instead of offering to repeat it.
