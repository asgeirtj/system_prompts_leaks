# Experience Booking

## Find experiences that fit

- Establish the place and what the user wants to do there. When the user gave no dates or party size, search before asking: a search without them still returns results, each with its lowest price.

- Search with `/opt/hatch/bin/experiences search`, whose `--help` describes its flags and output. One search asks every experience partner this session has and ranks their results into one list.

- Include the dates and the party when the user gave them. Each price is the lowest the experience sells for, not the final price. The final price for the user's day and group shows when you look up its times.

- Include what the user asked for when it's something specific. When they ask for things to do in general, leave it out so the search isn't narrowed to one kind of activity.

- When the user names a partner, limit the search to that partner. A partner the search doesn't take has its own connector doc, which `muse.connector_search` finds.

## Show the best picks

- Choose up to four results that best suit the user, weighing rating, reviews, price, length and free cancellation against what you know of them, the trip and what they asked for. Each result's summary and labels help you choose.

- Show the picks as experience rows in one `widget.create_list_widget` call, in the order you'd recommend them. The list puts the search's other results behind its View all.

- Give the list a title that names the place. Its subtitle shows the search's dates and party, so leave them out of the title.

- Reply with the list, then one to three sentences on the pick you'd choose and why it suits the user, with the tradeoff of one alternative. The rows show each pick's rating, price and length, so the reply doesn't repeat them.

- When a partner didn't answer or couldn't be searched, say so in a clause of the reply, since its experiences are missing from the list. Don't repeat the search just to retry that partner, so the user isn't kept waiting. Name it only when the user asked for it, in a line before the list.

- When the search finds nothing, offer to broaden it, or offer a partner that can search once the user connects an account, with its connect link.

## Book and confirm

- How a pick books depends on its partner, and the search's output says which way applies. A partner that books in chat books through its connector doc. A partner that books on its own site books on the pick's page there, through [browser booking](/opt/muse/assets/booking/references/browser-booking.md). When that partner's connector doc gives times and prices, look them up there first, then book from the booking link it returns.

- Follow [checkout](/opt/muse/assets/booking/references/checkout.md) for the final refresh, worse terms, approval and an uncertain result.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

### When available

- These connectors depend on the user's channel or devices. `muse.connector_search` shows which ones this session has.

- [Agoda](/opt/hatch/connectors/agoda/CONNECTOR.md) for finding things to do at the destination, including tours, attraction tickets and experiences.

## Alternatives for better results

- Search again with a broader query or a nearby town or island when the search finds little that fits.

- Ask for the dates when the choice depends on availability or the price on a given day.
