# Marketplace housing listings

- `marketplace housing create` lists a home for rent or for sale. The home's property type, bedrooms, bathrooms and address go on the listing as housing details, in place of an item's condition and category.

```sh
/opt/hatch/bin/facebook-cli marketplace housing create --title '<title>' --price <dollars, the monthly rent for a rental> --listing-type <rental or for_sale> [--property-type <apartment, house or townhouse>] [--bedrooms <number, 0 for a studio>] [--bathrooms <number>] [--address '<street address, which buyers don't see>'] [--description '<description>'] [--photo '<path>' ...] [--latitude <latitude> --longitude <longitude>]
```

- With photos, a location and the housing details its country requires, the home is submitted for Marketplace review. Otherwise it's saved as a draft, and `missing_fields` names what's left. Housing details can't be added later, so ask for missing ones first.

- There's no draft-only flag, so a complete home is always submitted. When the user wants a draft but its photos, location and housing details are all known, keep the proposed listing in chat instead, as [Prepare a listing](/opt/hatch/connectors/facebook_cli/references/marketplace-selling.md#prepare-a-listing) says.

- The title and description are public and come from what the user said.

- Report the response `message` as the status, with any `missing_fields` and the `product_url` link. HTTP 400 means nothing was saved.

```sh
/opt/hatch/bin/facebook-cli marketplace listing edit --listing-id '<listing_id>' [--photo '<path>' ... replaces every photo] [--latitude <latitude> --longitude <longitude>] [--description '<description>']
```

- On a housing draft, `listing edit` adds a location or a description, and new photos replace the whole photo set. The user finishes other housing details on Facebook through `product_url`.

```sh
/opt/hatch/bin/facebook-cli marketplace listing publish --listing-id '<listing_id>'
```

- `listing publish` submits a housing draft for review. Its approval card has no housing details.
