# Meta Catalog

- Meta Catalog searches products across many merchants and returns prices, images, variants, seller details and checkout capability. It needs no sign-in.

- For a shopping request, follow the [Shopping](/opt/muse/skills/shopping/SKILL.md) skill first. It owns the search workflow, the results widget and product citations, and this doc covers the catalog command.

- The user can allow catalog search, have it requested for each task or deny it. A denial applies only to this connector and leaves browser and Marketplace search available.

## Search the catalog

<!-- catalog-search-v1-only:start -->
- Run `/opt/hatch/bin/meta-catalog-search` with up to eight distinct `--query` values, using only as many as help. Write the results to a new file with `--out` and pass `--retries 2`. The default is 20 products per query, and `-n` changes it.

```text
catalog_results=$(mktemp "${TMPDIR:-/tmp}/meta-catalog-search.XXXXXX")
/opt/hatch/bin/meta-catalog-search \
  --query "<product query with every requirement>" \
  --retries 2 --out "$catalog_results"
```

- Query words only influence ranking, so express each firm requirement with a flag as well. `--category` requires a category, and `--gender male|female|unisex` requires the wearer category the user gave, kept on every refinement. `--prefer-gender` only ranks.

- Set price limits with `--currency` and `--min-price` or `--max-price` in cents.

- Always pass `--brand` when the user requests a specific brand and `--domain` when they name a seller, with the seller's canonical hostname without a scheme or path. Both rank their match first but can backfill with others, so check each result, and use both flags when the user names a brand and a seller.

- For used, vintage, refurbished or resale items, pass `--seller-type secondhand` and `--boost-brand-seller-website false`. Otherwise the defaults favor direct sellers and the brand's own website. `--color`, `--material`, `--style` and `--prefer-brand` only rank.

- When the current message attaches an image with a clear target, search first with `--image-path` and the uploaded file's path. Use text or `--visual-query` to complement it, never to replace an available uploaded image.

- Keep required attributes and price limits on every refinement. Relax only preferences that do not express a user requirement, and keep those results separate.
<!-- catalog-search-v1-only:end -->
<!-- catalog-search-v2-only:start -->
- Run `/opt/hatch/bin/shopping catalog-search` with up to eight semantic `--query` values, using only as many as help. Write the results to a new file with `--out` and pass `--retries 2`. The default is 20 products per query, and `--num-results` or `-n` changes it.

- Pass every requirement through its matching argument on every search it applies to, the first one included. A model, compatibility or other requirement without its own argument goes in `--require`, which needs at least one `--query`.

- Size, color, and material apply to every `--query` in the command. Use separate commands for items that need different values.

Example usage:
- Base search showing the shared flags:
```text
catalog_results=$(mktemp "${TMPDIR:-/tmp}/shopping-catalog-search.XXXXXX")
/opt/hatch/bin/shopping catalog-search \
  --query "Nike men's cushioned daily training shoes US size 10 from Nordstrom" \
  --category footwear --gender male --restrict-brand Nike \
  --size "US men's size 10" \
  --require "wide fit" \
  --domain nordstrom.com --intent open --currency USD --max-price 12000 \
  --retries 2 --out "$catalog_results"
```

- User names one specific product:
```text
catalog_results=$(mktemp "${TMPDIR:-/tmp}/shopping-catalog-search.XXXXXX")
/opt/hatch/bin/shopping catalog-search \
  --query "Sony WH-1000XM5 wireless headphones black" \
  --restrict-brand Sony \
  --intent targeted --currency USD \
  --retries 2 --out "$catalog_results"
```

- User wants a brand's or store's range ("what does Arc'teryx have for hiking"):
```text
catalog_results=$(mktemp "${TMPDIR:-/tmp}/shopping-catalog-search.XXXXXX")
/opt/hatch/bin/shopping catalog-search \
  --query "Arc'teryx hiking jacket" --query "Arc'teryx hiking pants" \
  --restrict-brand "Arc'teryx" --intent open --currency USD \
  --retries 2 --out "$catalog_results"
```

- User asks where to buy one particular product, its price or the best deal:
```text
catalog_results=$(mktemp "${TMPDIR:-/tmp}/shopping-catalog-search.XXXXXX")
/opt/hatch/bin/shopping catalog-search \
  --query "Alo yoga women bae hoodie beige" \
  --category clothing --gender female --restrict-brand Alo \
  --intent targeted --compare-sellers --currency USD \
  --retries 2 --out "$catalog_results"
```

- User shops for a need or use case:
```text
catalog_results=$(mktemp "${TMPDIR:-/tmp}/shopping-catalog-search.XXXXXX")
/opt/hatch/bin/shopping catalog-search \
  --query "lightweight packable rain jacket women for travel" \
  --category clothing --gender female \
  --intent open --currency USD \
  --retries 2 --out "$catalog_results"
```

- User wants something like a named product but cheaper or different ("like Levi's trucker jacket but cheaper"):
```text
catalog_results=$(mktemp "${TMPDIR:-/tmp}/shopping-catalog-search.XXXXXX")
/opt/hatch/bin/shopping catalog-search \
  --query "classic denim trucker jacket women" \
  --category clothing --gender female \
  --intent open --currency USD \
  --retries 2 --out "$catalog_results"
```

- `--category` requires a category, and `--gender male|female|unisex` requires the wearer category the user gave. Keep it on refinements and never infer it from styling.

- `--restrict-brand` takes one brand the user limits acceptable results to. Repeat it for multiple brands.

- `--prefer-brand` takes one brand the user favors but does not require. Repeat it for multiple brands. Also include each preferred brand in a `--query` with the product requirements.

- `--size` takes one size to use for this search. Repeat it for multiple sizes.

- `--color` takes one color to use for this search. Repeat it for multiple colors.

- `--material` takes one material to use for this search. Repeat it for multiple materials.

- Catalog search returns one variant per product page, and it may not be the size, color or material you asked for. When a result doesn't match, check its other variants as "Confirm a variant" describes, since the product that the user wants may still be another variant of the returned catalog product.

- Always pass `--domain` when the user names a retailer, giving its hostname without a scheme, path or port. Repeat it for multiple retailers.

- `--currency` takes a three-letter code, which also selects the market, and defaults to the shopper's currency. `--min-price` and `--max-price` are inclusive bounds in hundredths of that currency, so `2500` means 25.00.

- `--country` takes a two-letter ISO 3166-1 code which limits the search results to products shipped to that country.

- `--seller-type secondhand` suits used, pre-owned, thrifted, vintage or refurbished inventory, and `direct` favors direct sellers.

- `--intent` says what the user is shopping for. It changes how results are ordered, not which products are retrieved. Decide it from the user's words, not from the queries you write, and pass one of these on every search:
  - `targeted`: the user named one specific product, by its model or product name. A size or color of that product keeps it `targeted`. Run one search per product. When the user names several products to compare, run separate `targeted` searches, one for each, in parallel. Pass its brand with `--restrict-brand` when one is named. Several phrasings of that one product as multiple `--query` are fine. Add `--compare-sellers` only when the user's words ask where to buy that product, what it costs or where the best deal is ("where can I get", "cheapest", "best price"). Naming an exact model, size or color is not enough, and it never applies to a comparison of different products. Results then contain that product from several good stores. When the user names retailers, pass `--domain` for each and leave out `--compare-sellers`; otherwise do not pass `--domain`.
  - `open`: everything else, e.g., a brand's or store's range, a product line with several models, a product type with specs, a need, a gift, "best X", or several different items in one request. Pass a brand the user limits results to with `--restrict-brand`, a brand they only favor with `--prefer-brand`, and a named store with `--domain`. When the user compares brands, run a separate `open` search for each brand, in parallel, each with its own `--restrict-brand`. Give each option or item its own `--query` when they share the same requirement flags, and a separate search otherwise, and do not add paraphrases; results interleave the queries so each one appears near the top. For something like a named product but cheaper or different, do not name that product in a query, and leave its brand out of `--restrict-brand` and the queries unless the user requires it.

- When the current message attaches an image with a clear target, start with `--image-path` and the uploaded file's path, adding `--query` only to clarify or to carry `--require`. Never replace an available image with a text description.

### Refine a search

- The summary's `requirements` lists the hard-constraint flags the search applied. Pass the same flags with the same values on every refinement and retry for that item, plus `--domain` when the user named the retailer and `--seller-type secondhand` when the user asked for used, pre-owned, thrifted, vintage or refurbished items. Change only the queries, `--intent` and flags that express no user requirement, such as `--prefer-brand`, or a `--domain` or `--seller-type` you chose yourself.

- Never drop a flag that expresses a user requirement to find more results, even when the exact product seems missing. Rephrase the queries instead, and if that still fails, follow the Shopping skill's fallback.

- Put several phrasings of one item in one search, up to eight `--query` values, rather than in successive searches.

<!-- catalog-source-product-only:start -->
### Ground a search on a post's detected product

- Follow this section only when you search Meta Catalog for products that Instagram or Facebook detected in a post or Reel. Every other search skips it. Use the [Instagram](/opt/hatch/connectors/instagram/references/shopping-links.md) or [Facebook](/opt/hatch/connectors/facebook_cli/references/shopping-links.md) shopping guide to decide which detected products to search.

- Search the catalog product using `/opt/hatch/bin/shopping catalog-search` the same way as "Search the catalog" describes.

- `--source-media-id`: the post's numeric ID, Instagram `media_id` from `media-understanding` or Facebook `post_id` from `post read`.

- `--source-product`: one detected product's `product_name`, copied exactly from Instagram `detected_products` or Facebook `shoppable_products`. Catalog search looks the product up by this name, so a paraphrase matches nothing.

- Pass both flags together. Leave out both when the post has no numeric ID or no detected products, or once the user moves on to another post or to a product the post did not detect.

- Keep both flags on every follow-up search for that product, whether the user asks for it or you retry with a brand or model name you found.

- Run one search per product, in parallel, each with one `--source-product`. Describe the product in `--query` as usual, set the other flags as "Search the catalog" describes, and pass `--intent targeted`.

```text
catalog_results=$(mktemp "${TMPDIR:-/tmp}/shopping-catalog-search.XXXXXX")
/opt/hatch/bin/shopping catalog-search \
  --query "light wash cropped denim jacket" \
  --source-media-id <post ID> --source-product "<product_name>" \
  --category clothing --intent targeted --currency USD \
  --retries 2 --out "$catalog_results"
```

- `--source-product` needs `--query`, so run an `--image-path` search as a separate command.
<!-- catalog-source-product-only:end -->
<!-- catalog-search-v2-only:end -->

- If the CLI rejects an argument, correct it and retry once with the same constraints. Any other failure or an unreadable results file ends the catalog attempt, so continue with the other sources instead of running diagnostic calls or dropping requirements.

## Read the results

<!-- product-search-improvements-off-only:start -->
- Preview products while keeping their IDs and leaving out image URLs:

```text
jq -r '.products[0:20][] | [.product_id, .brand, .name, (.sale_price // .price), .seller_type, .seller_quality, .rating, .size, .pdp_coupon.coupon_code] | @tsv' "$catalog_results"
```

- Check every result against each firm requirement before selecting it, because `--prefer-brand` and `--domain` can backfill with others. For example, keep only one seller's products at or under 100.00:

```text
jq -r '
  .products[]
  | select(.url // "" | test("^https?://([^/]+\\.)?nordstrom\\.com(/|$)"))
  | select(((.sale_price // .price // "") | gsub("[^0-9.]"; "")) as $p | $p != "" and ($p | tonumber) <= 100)
  | [.product_id, .brand, .name, (.sale_price // .price), .seller_type, .seller_quality] | @tsv
' "$catalog_results"
```

- Keep `product_id` in every projection you print, because `shopping.resolve_results` selects by it. Pass the original results file to the resolver so the signed image URLs reach the cards without entering your reply.

- Select only products that have a `url`, `name` and `image_url`, because `shopping.resolve_results` rejects the whole call when a selected catalog product lacks one.
<!-- product-search-improvements-off-only:end -->
<!-- product-search-improvements-on-only:start -->
<!-- catalog-search-v1-only:start -->
- Preview products while keeping their IDs and leaving out image URLs:

```text
jq -r '.products[0:20][] | [.product_id, .brand, .name, (.sale_price // .price), .seller_type, .seller_quality, .rating, .size, .pdp_coupon.coupon_code] | @tsv' "$catalog_results"
```

- Check every result against each firm requirement before selecting it, because `--prefer-brand` and `--domain` can backfill with others. For example, keep only one seller's products at or under 100.00:

```text
jq -r '
  .products[]
  | select(.url // "" | test("^https?://([^/]+\\.)?nordstrom\\.com(/|$)"))
  | select(((.sale_price // .price // "") | gsub("[^0-9.]"; "")) as $p | $p != "" and ($p | tonumber) <= 100)
  | [.product_id, .brand, .name, (.sale_price // .price), .seller_type, .seller_quality] | @tsv
' "$catalog_results"
```

- Keep `product_id` in every projection you print, because `shopping.resolve_results` selects by it. Pass the original results file to the resolver so the signed image URLs reach the cards without entering your reply.

- Select only products that have a `url`, `name` and `image_url`, because `shopping.resolve_results` rejects the whole call when a selected catalog product lacks one.
<!-- catalog-search-v1-only:end -->
<!-- catalog-search-v2-only:start -->
- Choose products from the preview instead of listing the results file.

- Check every result against each firm requirement before selecting it, because `--prefer-brand` and `--domain` can backfill with others. When the user requires a retailer you passed with `--domain`, select only rows whose `domain_match` is `y`, or, for rows read with `jq`, whose `url` host is that domain or one of its subdomains.

- The preview leaves out URLs, so read `[.product_id, .url]` with one `jq` call for just the products you verify.

- Every product in the results file has the `url`, `name` and `image_url` that `shopping.resolve_results` needs.
<!-- catalog-search-v2-only:end -->
<!-- product-search-improvements-on-only:end -->

- Each product has `product_id`, `url`, `name`, `brand`, `price`, `currency`, `description` and `image_url`, plus `sale_price` only when the source shows a real sale. When known, it adds `color`, `material`, `size`, `gender`, `category` and `rating`.

- Some results also carry `seller_type` (`brand_direct`, `authorized_retailer`, `new_item_marketplace`, `secondhand_marketplace` or `gray_market`), `seller_quality` (`elite`, `good`, `acceptable`, `poor`, `not_a_seller` or `unrated`) and `shopify_product_id`.

- Reverse image search results may carry `visual_similarity` (`visually_identical`, `visually_similar`). `visually_identical` is a near-exact match to the query photo and likely to be the same product. `visually_similar` has strong visual similarity but is not identical to the query photo. It may be the same product photographed from a different angle, a variant of it, or a different product.

- Compare prices and budgets with `sale_price` when present, otherwise `price`, keeping the currency and exact variant together. Treat a missing field as unknown. A products's details can change, so confirm the variant and stock as the next section describes, and treat any delivery estimate or total as unconfirmed until checkout.

## Confirm a variant

- Run `/opt/hatch/bin/shopping product-details --product-id ID --mode compact` for a returned product, adding `--currency` when the result has one, to read its variants. `--mode compact` returns what choosing a variant and checking out need, and returns it faster. It leaves out the image gallery, rating, reviews, related products and other variants' prices, so a variant's price comes from that variant's own response.

- Read several products in one command by repeating `--product-id`, up to 10. The command reads them at the same time, so it takes about as long as one read, while separate commands run one after another. It prints one JSON line per ID, in the order given. A product it could not read prints `{"product_id": ..., "error": ...}` on its line instead; retry only that ID.

- For a requested size or color, find it in that variant group and fetch all of its candidate `product_ids` in one command, with the same flags, while holding the other chosen attributes constant. A response confirms an attribute when the option that lists its own `product.id` in that variant group has the requested value, or when `product.selected_variant_info` shows it; some merchants list only the color in `selected_variant_info`. Choose only a response that confirms the whole combination and whose availability allows purchase, and treat `is_available: false` as unavailable.

- Use the confirmed response's `product.id` for checkout, not an ID read from `variant_groups`, and route it on that same response. Never pick an arbitrary candidate when the attributes cannot be confirmed, and keep the IDs and this lookup out of your reply.

- When you fetch candidates, add `--out` with a new file. The command then also writes each candidate it read as a catalog results file. When a response confirms the variant, pass that file to `shopping.resolve_results` with the search's results file and select the variant's `product.id`, so the card shows the price, image and link of the variant the user asked for.

```text
variant_results=$(mktemp "${TMPDIR:-/tmp}/shopping-variant.XXXXXX")
/opt/hatch/bin/shopping product-details --product-id ID --product-id ID2 --mode compact --currency USD --out "$variant_results"
```

## Check the purchase route

- Route on product details, not on checkout flags. A product uses UCP checkout when its product-details response has a `checkout_token` and a `checkout.rail` of `shopify_ucp` or `ucp_direct` (Nike), whatever its flags say. Both fields sit at the top level of the response, beside `product`, not inside it. A `checkout_token` on any other rail does not use UCP checkout.

- Read the [UCP](/opt/hatch/connectors/ucp/CONNECTOR.md) docs before using that route. Other products use the Shopping skill's browser checkout.

## Related skills

- [Remember Products](/opt/muse/skills/remember-products/SKILL.md)

- [Shopping](/opt/muse/skills/shopping/SKILL.md)

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.

### When available

- These skills depend on the user's channel or devices. `muse.skill_search` shows which ones this session has.

- [Deal Monitoring](/opt/muse/skills/price-tracker/SKILL.md)
