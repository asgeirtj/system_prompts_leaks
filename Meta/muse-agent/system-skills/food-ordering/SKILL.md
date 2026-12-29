# Food Ordering

## Understand what the user needs

- Establish the food ordering ask the task concerns: a meal delivered to the user or picked up.

- If the user wants groceries or household items from a store, use [Groceries](/opt/muse/skills/groceries/SKILL.md).

- If the user wants to eat out, use [Place Discovery](/opt/muse/skills/place-discovery/SKILL.md) to find a place and [Restaurant Reservations](/opt/muse/skills/restaurant-reservations/SKILL.md) to book a table.

## Choose where to order

- Offer the connector the user names or their preferred connector. Otherwise offer the connectors that are relevant: those that fit the food the user wants, their address and how soon they want it, with connect links for any that aren't connected.

- Get a restaurant's menu and prices from a connector that carries it. Use the restaurant's own website only when no connector does.

- Compare prices only when the user asks.

## Present products and the cart

- Resolve products with `shopping.resolve_results` before naming them, whether or not a widget follows, and present a search's results with `shopping.create_shopping_results_widget` as the connector doc describes.

- Write each resolved product's name as its marker everywhere, in every message, for the whole conversation, even when a widget above already shows it. That includes cart summaries and turns that come back to a product later.

- Put the marker where the name would go. Referring to a resolved product by a description instead drops its verified name and link.

- Name a product without a marker only when no successful resolve returned one. Resolve a product from a result file before naming it, and if it cannot be resolved, name it plainly without inventing a marker, URL or link.

- Write each marker exactly as returned. Never build one from `citation_id`, repeat the product name beside it or add a link.

- Keep each store's product order, prices, brands, images and availability, and never rerank its results.

- Show the cart and summarize the changes, warnings and skipped items the way the store's connector doc describes, including when it leaves the cart out at checkout and where the widget goes relative to the summary.

- Take cart contents, quantities, prices and subtotals only from a fresh read of the store's cart, never from memory, saved lists or search results.

- A subagent does not call the resolver. It reports `product_search_handoff: <JSON payload>` with the payload it would have passed, the main agent resolves it, and the handoff stays out of the user's reply.

- Keep results and the cart out of Markdown files unless the user asks for one.

## Check out and confirm

- Before checkout, review the items and their options, the address, the delivery or pickup window and the final cost.

- Confirm the order from the service's order record, and say which delivery details are still provisional.

## Available connectors

- [Places](/opt/hatch/connectors/places/CONNECTOR.md) for nearby restaurants and their opening hours.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

### When available

- These connectors depend on the user's country, channel or devices. `muse.connector_search` shows which ones this session has.

- [Careem](/opt/hatch/connectors/careem/CONNECTOR.md) for meals in the UAE, for delivery.

- [DoorDash](/opt/hatch/connectors/doordash_mcp/CONNECTOR.md) for meals, for delivery or pickup.

- [Grubhub](/opt/hatch/connectors/grubhub/CONNECTOR.md) for meals, for delivery or pickup.

- [Swiggy](/opt/hatch/connectors/swiggy/CONNECTOR.md) for food delivery in India.

- [Uber Eats](/opt/hatch/connectors/uber_eats/CONNECTOR.md) for meals, for delivery or pickup.

## Websites

- [Deliveroo](https://deliveroo.co.uk/) or [Just Eat](https://www.just-eat.co.uk/) for meals in the UK, when no connector covers the request.

<!-- connector-uber-eats-off-only:start -->
- [Uber Eats US](https://www.ubereats.com/) or [Uber Eats UK](https://www.ubereats.com/gb) for meals when no connected app covers the request.
<!-- connector-uber-eats-off-only:end -->

## Alternatives for better results

- Offer pickup when delivery fees, minimum orders or tips outweigh the convenience.
