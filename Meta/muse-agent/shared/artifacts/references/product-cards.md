---
description: Any web page that shows shopping products as cards: open Muse's product details from each card, and show remembered products in a fullstack Space with the SDK's saved-products action.
builders: web
---

# Product cards

## Enable product details

Every page that shows shopping products as cards linking to a store page enables product details, whether its products come from saved lists or from shopping research done for the page.

- On a fullstack page, copy `/opt/muse/assets/artifacts/scripts/muse-shopping.js` to `client/src/muse-shopping.js` and import `"./muse-shopping.js"` from the client entry for its side effects, so it ships in the Space's one client bundle. On a static page, paste the file's contents unchanged into an inline `<script>` in `index.html`. Leave Spaces without product cards unchanged. When the Space's owner opens the page in a Muse client that supports product details, a card tap opens Muse's details view; in other clients and in shared copies, the card opens the store page.

- Render each card as `<a href={product.url} target="_blank" rel="noopener">` and pass its product record to `window.museShopping.bindProduct(element, product)` once the element exists, in a ref callback on a fullstack page.

- For a product that did not come from the saved-products action, build the record from its source, the search result or web page the product came from. Keep the identity that lets Muse load the product's full details: a Meta catalog result is `type: "catalog"` with the result's `product_id`, a Marketplace listing is `type: "marketplace"` with its listing id as `product_id`, and a connector result such as Walmart's is `type: "browser"` with the result's `provider` and `product_id`. Copy each id exactly as the source gives it. A product found only on a web page is `type: "browser"` with neither, and Muse builds its details from the record's fields and `url` alone. Add a `citation_id` string unique on the page, the `url` of the product's store page, `name`, and the product photo's absolute http(s) URL as `image_url`, or `null` when there is none. When the page displays a downloaded copy of the photo, `image_url` keeps the original remote URL. Add `retailer_name`, `brand`, `price`, `sale_price` and `currency` when the source includes them. The record holds only these fields: Muse drops a record with a field its product card format doesn't define, and on web the tap then does nothing. Write each price as display text with its currency symbol, the same text the card shows when it shows that price, with the regular price in `price` and, when the product is on sale, the discounted price in `sale_price`. Write `currency` as a three-letter ISO 4217 code when the source names the currency, and leave it out when only a symbol is known, since one symbol can stand for several currencies. Take each value and id from the source, without inferring a brand from the product name or a retailer from the URL, because Muse's details view shows these fields as facts about the product. Bind a product only when you have its store page URL.

## Show saved products

- Read `~/memory/products/INDEX.md` and pick the lists the request names. A Space supports 20 declared lists and a read supports 500 products. When the request exceeds those limits or no list fits, report `status: "failure"` as your Completion section describes so your parent agent can narrow or split the request.

- Set `space.json.savedProductLists` to the exact list names in page order. This declaration is the selection the page reads and follows on list changes.

- Run `/opt/hatch/bin/product-lists link-page --list "<list name>" --space <slug>` for each selected list.

- Export `getProducts: savedProductsAction({ messages: "en" })` for an English page, importing `savedProductsAction` from `@hatch/space-sdk`. For another language, supply `messages` with all six page-language strings: `currentPrice`, `lastCheckedPrice`, `savedPrice`, `snapshotNotice`, `unavailableNotice` and `ownerSharedCopyNotice`. Call the action from `useQuery` with the scaffold's `spaceQueryClient`; keep visible cards during a refetch. The helper owns the cache and cross-client updates, so add no cache handler, refresh task, timer or rebuild for list changes.

- Render each returned item's `image` and its `product` fields, with `priceLabel` as the caption for the product's price, and pass the untouched `product` to `bindProduct`. Omit absent fields and render an honest gap when `image` is null; keep remote `product.image_url` only in the product object passed to Muse, not as the displayed photo.

## Verify and edit

- Render the action's `notice` and `snapshotAt` when present. An owner who opens the shared link sees `ownerSharedCopyNotice` whether or not the shared copy has saved products to show, so write that notice to hold in both cases. Tell the owner they are looking at their shared copy and that the original Space in Muse shows their live saved products. That is all the notice needs to say, because the shared copy may be empty. Signing in on the shared link does not enable live reads. Shared, published and viewerless build contexts use a saved snapshot or an unavailable state. Verify the available state during the build and report the owner's live path as unverified when it cannot run. A refusal is not permission to invent owner identity or switch access routes.

- Show a gone-list note for `missing: true` and an empty-list message for no items. The returned cards do not provide stock status or price history; disclose that gap instead of adding stock filters or price watches.

- Preserve the design on edits unless the request changes it. Add or remove names in `savedProductLists`, link added lists, and run `product-lists unlink-page` for removed lists that still exist. A deleted list needs no unlink command.
