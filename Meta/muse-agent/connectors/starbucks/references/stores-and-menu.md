# Stores and menu

## Find nearby stores

- For nearby stores or a stop along a route, call `Starbucks-MCP_find_nearby_stores` for the requested location or a relevant point on the route. Keep returned locations and hours. Route timing and directions need a supported mapping workflow.

- Keep each branch's returned `amenities`, `orderChannels` and `availableForOrdering` with its storeNumber. `amenities` lists store features; `orderChannels` lists channels such as `Cafe` and `Drive-thru`. Use `availableForOrdering` for current mobile-order status when returned. A false value means the store is not currently available for ordering; offer another branch. Missing ordering status remains unverified, and opening hours or listed channels alone do not establish current ordering availability.

- When the customer changes the pickup area, search that area again and resolve their new branch choice before store-specific menu or quote calls.

- If the customer names an unambiguous pickup branch, use its matching search result as their pickup choice and show only that branch on the map. For an area search, offer up to five relevant returned branches in distance order. Keep each branch's name, exact address, coordinates, distance and storeNumber together.

- Enrich those branches through [Places Search](/opt/hatch/connectors/places/CONNECTOR.md) when it is available for the current session. Reuse verified records from this task. On a confidential VM without known existing Maps and places consent, use Starbucks-coordinate markers for a Starbucks-only store request and skip Places calls. An explicit request for Places-only details, such as ratings or photos, can follow its normal consent flow. Outside that case, search for Starbucks in the same area. For each branch still missing a verified match, make one targeted search for Starbucks at that branch's exact street address, unit and city. A broad search returning only some branches does not establish that the others lack Places records. Issue independent branch searches together, keep each result associated with its branch, and do not repeat an exact-address search already completed in this task. Use only returned numeric Places IDs and batch missing candidate details with `places details --summary` before deciding which branches need generic markers.

- Match a Places record only when it identifies a Starbucks and unambiguously matches one returned branch's street address, unit when present and coordinates. Allow address-format differences such as `Pl`/`Place` or `St`/`Street` when the street number, street and unit identify the same branch. A shared brand name or the nearest point alone does not verify a match. Keep the Places ID for map enrichment and the Starbucks storeNumber for menu, pricing and pickup calls. Use a generic marker only after that branch's targeted lookup leaves no verified match, or when the lookup is unavailable or fails.

- Use Starbucks’s returned candidate branches, distance order and pickup eligibility throughout enrichment. Keep unmatched branches as markers and use Places only for verified map details. Places hours describe that record; Starbucks supplies mobile-order availability. Reuse the verified mapping when the customer chooses a branch.

- When a pickup choice is needed, ask which branch to use with one `muse.create_options`, using each returned branch name as an option. Add the returned street address when names alone do not distinguish the branches. Keep labels concise and map each label to exactly one returned store. The client supplies free-text entry; do not add a fabricated branch or an extra free-text option.

- Show those same branches in the same order on one `widget.create_map_widget`. For each verified match, use `rich_place` with the Places ID, canonical name and coordinates from the same details record, following [map presentation](/opt/muse/skills/place-discovery/references/map-presentation.md). Include the Starbucks branch name, exact address, distance and current mobile-order status in the description when returned. For unmatched branches, use `marker` with Starbucks's coordinates, `Starbucks · <branch name>` as `title` and the exact address and distance as `subtitle`; omit unverified photos and ratings.

- Present a short introduction and pickup question with the options token, followed by the map token, embedding each once. Native map readers can omit rich-place descriptions, so include each branch's returned distance and current mobile-order status in its pickup option label. If no options are shown, include that context once in a short branch-specific text summary alongside the map. Report missing ordering status as unverified if it matters to the pickup choice; opening hours alone do not establish it. Other branch details can stay in the map. If map creation fails, keep the options. If options are unavailable, show the choices once in brief text and accept a typed selection.

- Treat the selected option's exact text as the pickup branch choice and pass its mapped storeNumber unchanged to later calls. For an explicit pickup choice naming a verified Places record, resolve its saved mapping to the Starbucks branch. Match a typed choice to the returned name and address; ask only if it is ambiguous. A request for a different area starts a new search. Map taps preview a branch; a pickup choice does not submit an order.

- After a pickup choice, acknowledge the branch briefly and continue the pending item request using [Choose an item](#choose-an-item). If the customer has not said what they want, ask one short item question. Do not ask them to choose the same branch again or repeat the map.

- Nearby search returns US company-operated stores that support mobile orders. An empty result means no qualifying stores were returned for that search. Offer a wider radius up to 25 miles or the [Starbucks store locator](https://www.starbucks.com/store-locator). Use `today.openAsOfLocalTime` for current opening status; an empty search does not establish that a branch is closed.

## Pickup requirements

- DT means drive-thru. Verify store support from that branch's returned `orderChannels`: `Drive-thru` confirms that the store lists a drive-thru channel. Use only returned channels and amenities; do not infer them from mobile-order eligibility, the store's name, address or hours. Missing or null arrays leave those details unknown, and an empty array supplies no verified entries.

- For a drive-thru request, offer currently orderable branches that return `Drive-thru` in `orderChannels`. If the selected branch does not return it, explain that drive-thru support was not verified and resolve another branch or an acceptable pickup alternative before purchase. Do not describe a branch as walk-in-only merely because the field is missing.

- A listed order channel does not select a pickup method for an MCP order. The connector's submission tool has no pickup-method parameter. Preserve the customer's requested method, explain that limitation and ask whether ordering without a selected pickup method is acceptable, or offer the Starbucks app. Wait for the customer's choice before ordering; do not silently substitute a method or claim that drive-thru pickup was set.

## Choose an item

- Follow the [pickup branch rule](../CONNECTOR.md#stores-and-menu) before recommending drinks or showing drink choices and product pages. If no store is chosen or reusable, ask for any missing city, neighborhood or ZIP, then use [Find nearby stores](#find-nearby-stores) to resolve the branch. Keep the requested drink and preferences so the customer does not have to repeat them. Wait for the branch choice before presenting drink results; do not use store-free product pages or drink choice lists.

- Match expressed tastes and relevant preferences the customer has shared. Ground ingredient and nutrition claims in MCP data. For offensive, sexualized, harmful or brand-damaging recommendation themes, ask for a neutral flavor request before catalog calls. Other topics belong to the appropriate Muse capability.

- For favorite-drink lists, read all favorites returned by `create_session` and account for every saved selection. Use each favorite’s returned `product_id` in [Present drink cards](#present-drink-cards), with at most three favorites per preview. If the first batch does not cover every favorite, state how many remain and offer the next batch; continue when requested. Favorites of the same base drink retain separate cards and saved selections. A favorite lookup alone does not produce a product widget.

- A saved favorite is a complete selection, including its size and child items. A favorite’s returned `product_id` opens its saved size and supported child choices against the current catalog. Use that reference for the favorite card; a bare menuProductId opens the standard recipe. When the customer orders the saved favorite, preserve its complete mapping through [Obtain a quote](orders-and-rewards.md#obtain-a-quote). If a saved choice cannot be shown or is no longer offered, resolve it in chat rather than substituting the standard recipe. A partial preview keeps supported favorites and identifies each failed favorite’s `product_id` in the command diagnostic; resolve those favorites in chat. If a favorite has no returned `product_id`, use the chat quote flow. Missing customization names can be resolved through product details.

- Use `Starbucks-MCP_search_menu` to find the requested base drink; resolve milk and other customizations from its product details. Results cover the national menu; quoting checks availability at the selected store. Match the requested product, not the first result containing a word such as "latte". If it is not resolved, browse the relevant category or ask before continuing.

- For category browsing, use `Starbucks-MCP_list_menu_categories` and `Starbucks-MCP_get_category_items` with the selected storeNumber and a returned category. Start with three relevant products, requesting a page limit of 3; fetch more when the customer asks.

- Use a focused search if a category page does not fit the request. Read product details for ingredients, nutrition or customizations. Request an order quote after the required choices are resolved, following [Quotes, customizations and Rewards](orders-and-rewards.md).

- Reuse verified session, store and category identifiers. Copy the returned categoryId string, not the category object. Ask when category identity or a required choice is unclear. Keep product identifiers, forms, descriptions, sizes, image URLs and store provenance together when filtering results.

- General ingredient, recipe and nutrition questions can use national product details without choosing a pickup store. Answer those questions in chat; missing store information does not require a website handoff.

## Present drink cards

- Use this flow for favorite-drink lists, recommendations, named drinks, and requests to change the drink-list view or show larger images. If the customer already named a drink, show that drink's card without asking them to choose it again. For a chosen drink, use its returned menuProductId; for recommendations, choose up to three relevant base products. For favorite lists, follow [Choose an item](#choose-an-item).

- Run `starbucks product-details --preview --merchant-id` with the selected storeNumber and one `--product-id` for each menuProductId, or the returned `product_id` for each saved favorite. Save the combined result with `--json-output-file`. Previews read catalog details only. Each card includes its photo and drink or favorite name, with no size or price text; it does not add an item. Sizes and prices appear after the customer opens the drink. Favorite pages preselect the saved size and customizations and price that selection; the customer can edit it before Add.

- Set `muse.exec`'s `yield_ms` to `120000` and wait for completion. Load `shopping` with `tool_search.load_tool_namespace`. Pass the output file to `shopping.create_shopping_results_widget`. For a size without a checked price on the drink-detail page, obtain a fresh quote in chat.

- Embed the returned token once. Name the pickup branch in a short introduction. A card tap opens size prices, recipe controls and Add to cart. Recipe fields include supported replacements, such as milk and espresso roast. Show shot styles only when Starbucks requires them or includes one in the standard recipe. Required choices retain the standard recipe defaults. Other additions use Discuss; read the full MCP options and follow [customization guidance](orders-and-rewards.md#if-the-user-requests-customizations). Show the verified cart after Add. Checkout gets a fresh quote and payment methods. Payment and order submission require separate approval. If the card cannot be shown, describe the choices in brief text.

- For menu browsing, keep the reply focused on the choices. Discuss current store hours or ordering restrictions when the user asks about them or proceeds to a quote or order. Offer future pickup only when a supported ordering path has verified it.

- Online ordering closes 15 minutes before store closure. Use Starbucks' returned ordering availability before checkout. If online orders have stopped but the store is open, offer in-person ordering. Otherwise offer another open store or a later attempt. Opening hours alone do not prove online ordering is available.

- When the requested item is unavailable, offer relevant choices from the chosen Starbucks store. Broaden to other merchants when that fits the user's request.

- For ingredient comparisons, use `product.description` and `recipe` from product details. An ingredient missing from a product name is not evidence that the product excludes it; leave unsupported differences unstated.

- For a budget request, ask for any pickup store or drink size not chosen by the user in this conversation, and wait for the answer before catalog or quote calls. A previous Grande quote does not select Grande for a new request. Once those choices are resolved, quote the candidates with `Starbucks-MCP_price_order` before describing them as within budget and offer the same candidates in the selection rows.

- Use `Starbucks-MCP_get_product_details` for the selected product and store. Read the size options and recipe before pricing. If the response does not identify the selected store, wait for a successful quote before saying the item is available there.

- From product details, use the selected `availableSizes[].nutrition`: `calories` (cal), `proteinGrams`, `sugarGrams`, `totalFatGrams`, `saturatedFatGrams` and `transFatGrams`. Missing figures or an absent object mean unknown, not zero. These are size-specific figures without ranges; do not assume they reflect customizations or appear in quote or submission results.

- If size or hot/iced form is missing, use the product card’s supported choices. A Grande iced latte request already gives both. Use the standard recipe unless the user requests changes.
