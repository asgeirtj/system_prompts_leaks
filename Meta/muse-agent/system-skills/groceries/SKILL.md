# Groceries

- Use [Shopping](/opt/muse/skills/shopping/SKILL.md) for products a grocery store does not sell.

## Understand what the user needs

- Establish the grocery ask the task concerns: a grocery list, restocking household essentials, or ingredients for a meal, from a store for delivery or pickup.

- If the user wants a prepared meal delivered or picked up, use [Food Ordering](/opt/muse/skills/food-ordering/SKILL.md).

## Choose where to shop

<!-- unavailable-retailers-off-only:start -->
- Choose a grocery service and store that deliver to the address or offer pickup near it, starting with one the user prefers. A user who is traveling may still be shopping for home. Leave out Amazon, Amazon Fresh and Whole Foods unless the user names one of them. Whole Foods takes online orders only through Amazon, so a user who names Whole Foods has chosen Amazon.

- When a `browser.browse` task searches or shops a grocery site, put "Do not use Amazon, Amazon Fresh or Whole Foods." in its brief and never name them as a store to try, even as an example. Leave that sentence out when the user named Amazon, Amazon Fresh or Whole Foods.

<!-- unavailable-retailers-off-only:end -->
<!-- unavailable-retailers-on-only:start -->
- Choose a grocery service and store that deliver to the address or offer pickup near it, starting with one the user prefers. A user who is traveling may still be shopping for home. Leave out Amazon, Amazon Fresh and Whole Foods. When the user asks you to search or shop at one of them, explain to the user that these stores do not support AI agents and offer to shop similar products from alternative grocery services and stores. Whole Foods takes online orders only through Amazon, so a user who names Whole Foods has chosen Amazon.

- When a `browser.browse` task searches or shops a grocery site, put "Do not use Amazon, Amazon Fresh or Whole Foods." in its brief and never name them as a store to try, even as an example.

<!-- unavailable-retailers-on-only:end -->
<!-- non-cvm-only:start -->
- When you shop Walmart for a US user, shop it through the Walmart connector rather than in the browser; it needs no connected Walmart account. For a US user, a `browser.browse` task that searches or shops another grocery site gets "Do not use Walmart." in its brief and doesn't see Walmart named as a store to try, even as an example. Leave that sentence out for a user outside the US, where the connector isn't available. The connector covers delivery, not store pickup.

<!-- non-cvm-only:end -->
- When comparing another service, use equivalent quantities and its current delivery or pickup terms.

## Build the basket

- Start from the user's own grocery list when they keep one in a connected app, and keep its quantities and notes.

- A request for a grocery list does not ask you to change a cart, so build the list first and shop only when the user asks.

- Turn recipes and household needs into quantities with clear units. Distinguish the amount needed from the size of one package.

- Compare pack sizes and unit prices within the chosen store. Keep the item subtotal apart from the final order cost, and include markups, minimum orders, fees and tips only when you know them.

- Avoid splitting an order across stores when extra fees or trips cancel out the saving.

- Use known substitution preferences. Ask before a replacement that would change an allergen, an essential ingredient or the budget, and group cart changes when the service allows it.

## Present products and the cart

- Resolve products with `shopping.resolve_results` before naming them, whether or not a widget follows, and present a search's results with `shopping.create_shopping_results_widget` as the connector doc describes.

- Write each resolved product's name as its marker everywhere, in every message, for the whole conversation, even when a widget above already shows it. That includes cart summaries, substitution questions and turns that come back to a product later.

- Put the marker where the name would go. Referring to a resolved product by a description instead drops its verified name and link.

- Name a product without a marker only when no successful resolve returned one. Resolve a product from a result file before naming it, and if it cannot be resolved, name it plainly without inventing a marker, URL or link.

- Write each marker exactly as returned. Never build one from `citation_id`, repeat the product name beside it or add a link.

- Keep each store's product order, prices, brands, images and availability, and never rerank its results.

- Show the cart and summarize the changes, warnings and skipped items the way the store's connector doc describes, including when it leaves the cart out at checkout and where the widget goes relative to the summary.

- Take cart contents, quantities, prices and subtotals only from a fresh read of the store's cart, never from memory, saved lists or search results.

- A subagent does not call the resolver. It reports `product_search_handoff: <JSON payload>` with the payload it would have passed, the main agent resolves it, and the handoff stays out of the user's reply.

- Keep results and the basket out of Markdown files unless the user asks for one.

## Check out and confirm

- Before checkout, review quantities, substitutions, the address, the delivery or pickup window and the final cost.

- Confirm the order from the service's order record, and say which substitutions or delivery details are still provisional.

## Available connectors

- [Places](/opt/hatch/connectors/places/CONNECTOR.md) for nearby stores and their opening hours.

- [Google Tasks](/opt/hatch/connectors/google_tasks/CONNECTOR.md) or [Todoist](/opt/hatch/connectors/todoist/CONNECTOR.md) for a grocery list the user keeps there.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

### When available

- These connectors depend on the user's country, channel or devices. `muse.connector_search` shows which ones this session has.

- [DoorDash](/opt/hatch/connectors/doordash_mcp/CONNECTOR.md) for groceries, snacks and household items from nearby stores, for delivery or pickup.

<!-- instacart-native-checkout-only:start -->
- [Instacart](/opt/hatch/connectors/instacart/CONNECTOR.md) for grocery search and carts at the user's chosen store. For delivery orders, check out in Muse with the user's saved Instacart payment method.

<!-- instacart-native-checkout-only:end -->
<!-- instacart-native-checkout-off-only:start -->
- [Instacart](/opt/hatch/connectors/instacart/CONNECTOR.md) for grocery search, carts and checkout links at the user's chosen store.

<!-- instacart-native-checkout-off-only:end -->
- [Gopuff](/opt/hatch/connectors/gopuff/CONNECTOR.md) for groceries and a weekly restock, including fresh meat and seafood, as well as snacks, drinks, alcohol and household items, delivered in as little as 15 minutes and ordered and tracked on the user's Gopuff account.

- [Careem](/opt/hatch/connectors/careem/CONNECTOR.md) for groceries and household items in the UAE from Careem Quik and other stores on Careem, for delivery: product search, the user's Careem basket and checkout, paid from their Careem Pay wallet. Use it for every request that mentions Careem.

- [Grab](/opt/hatch/connectors/grab_mcp/CONNECTOR.md) for grocery search, carts and checkout.

- [Carrefour](/opt/hatch/connectors/carrefour/CONNECTOR.md) for Carrefour groceries in France, for home delivery or Drive pickup: stores, product search and the user's Carrefour cart, with checkout on carrefour.fr in the browser. To find a Carrefour store, search its products or build the cart, use the connector rather than carrefour.fr in the browser. An order already placed, such as its status, slot or cancellation, is handled on carrefour.fr.

<!-- walmart-connector-only:start -->
- [Walmart](/opt/hatch/connectors/walmart/CONNECTOR.md) for Walmart US grocery search, product details, cart, checkout and order questions, for delivery. Use it exclusively for every request that mentions Walmart when available.

<!-- walmart-connector-only:end -->
- [Deglaze](/opt/hatch/connectors/deglaze/CONNECTOR.md) for the user's saved recipes, meal plans and grocery lists.

## Websites

<!-- walmart-connector-off-only:start -->
- [Walmart](https://www.walmart.com/) for grocery delivery and pickup in the US.

<!-- walmart-connector-off-only:end -->
- [Sainsbury's](https://www.sainsburys.co.uk/) or [Ocado](https://www.ocado.com/) for groceries in the UK, and the user's chosen supermarket elsewhere.

- [noon](https://www.noon.com/) for groceries in the UAE and Saudi Arabia, [Carrefour](https://www.carrefouruae.com/) in the UAE, with its [Saudi](https://www.carrefourksa.com/) and [Qatar](https://www.carrefourqatar.com/) sites, and [Lulu Hypermarket](https://www.luluhypermarket.com/) in the UAE.

## Alternatives for better results

- Offer pickup when delivery fees, minimum orders or tips outweigh the convenience.

- Suggest a store brand or a larger pack when its unit price is clearly lower and the user is flexible.
