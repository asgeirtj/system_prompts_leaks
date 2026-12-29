# Place Discovery

## Find places that fit

- Establish the area the task concerns: the place the user names, the trip destination when they are planning travel, or their current location when they mean where they are now. A location attached to the turn is where they are, so it decides the search only in that last case. Then settle the travel range, timing and the needs that decide the choice, using known context for simple assumptions.

- When the user asks which places in an area offer something or wants a complete list, start with an official listing for that question, such as one from a tourism board or venue association, rather than relying on search results or articles alone. Include any places the user has already booked in the area, check each candidate, and name the listing and its date in the answer.

<!-- experiences-on-only:start -->
- Pass a request for things to do, or to book tours, activities or attraction tickets at the destination, to [Experience Booking](/opt/muse/skills/experience-booking/SKILL.md), which compares them across experience partners in one search.

<!-- experiences-on-only:end -->
- Search for candidates with a place search, following the [Places Search](/opt/hatch/connectors/places/CONNECTOR.md) connector docs. `map.geocode` turns an address into coordinates, `map.reverse_geocode` names a coordinate and `map.navigation` plans a route, but none of them chooses a suitable place or establishes its hours.

- Judge the results instead of following their rank. Set aside wrong-category, wrong-area and closed places unless the user asked about them, and search again with an exact name, a narrower type or clearer area when the set is weak. Let the question set how much to gather: one fact about the nearest or a named place needs the place that answers it, while a choice or a list needs several candidates.

- Name only places that came back from a tool. Identify each branch by its exact address.

- A search result that states a place's current hours or open status answers a question about just that. Check the place's details or its own site when the result lacks the fact, conflicts with another source, or the choice depends on services, booking or an important accessibility feature. Opening hours do not establish that a table can be booked, and a high rating does not establish suitability.

## Present a useful choice

<!-- place-links-off-only:start -->
- For the nearest place of a kind or one fact about one place, answer about that place, and add another only when it is closed or does not fit. For a recommendation, name two or three places. For a broad request, name a few as a starting point. Open with one short framing line, then put each place on its own line as the bold name followed by a sentence on why it fits. When every named place has a comparable `avg_rating`, order them highest first.

- Show one map whenever a chosen place has a place ID and coordinates, even for a single named place, following [map presentation](references/map-presentation.md). The map card carries each place's address, rating, price level and photos, so keep those, IDs and coordinates out of the text, and do not narrate the map. When named places share a name, such as branches of one chain, add each one's street after its name so the text tells them apart. Send the answer as one message with nothing after the map.
<!-- place-links-off-only:end -->
<!-- place-links-on-only:start -->
- For the nearest place of a kind or one fact about one place, answer about that place, and add another only when it is closed or does not fit. For a recommendation, name two or three places. For a broad request, name a few as a starting point. Open with one short framing line, then write a sentence on why each place fits, with the place's name inside it. When every named place has a comparable `avg_rating`, order them highest first.

- In your replies in this chat, write each place whose details you fetched as `[name](place:<place_id>)`, using the name from those details. Only the app turns that into a link to the place's card, so anything you write elsewhere gets the plain name.

- Show one map whenever a chosen place has a place ID and coordinates, even for a single named place, following [map presentation](references/map-presentation.md). The map card carries each place's address, rating, price level and photos, so keep those, coordinates and any ID outside a place link out of the text, and do not narrate the map. When named places share a name, such as branches of one chain, add each one's street after its link so the text tells them apart. Send the answer as one message with nothing after the map.
<!-- place-links-on-only:end -->

- When no map can be shown, give each place's verified address and only a link a tool returned for it, such as its website or a returned maps URL. Never build a link or write your own turn-by-turn directions.

- For directions, travel times, or how far a place is, get the distance and time from a `map.navigation` trip to that place instead of a place map. For other questions, such as which place is nearest or whether it is open, answer from the search without a trip. Its "away from query location" figure is only a rough distance from where the search looked, so give it as a rough distance, if at all, and don't turn it into a travel time.

- After a recommendation, mention that more options exist. After a broad answer, offer to narrow it down. If the user wants a reservation, pass the place and their constraints to [Restaurant Reservations](/opt/muse/skills/restaurant-reservations/SKILL.md) for a restaurant, or to the relevant booking skill otherwise.

## Available connectors

- [Places Search](/opt/hatch/connectors/places/CONNECTOR.md) for place search results, rich details, photos and identifying a place from a photo.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

### When available

- These connectors depend on the user's channel or devices. `muse.connector_search` shows which ones this session has.

- [HasData](/opt/hatch/connectors/hasdata/CONNECTOR.md) for Google Maps, Yelp and Yellow Pages listings and reviews as data.
<!-- experiences-off-only:start -->

- [Agoda](/opt/hatch/connectors/agoda/CONNECTOR.md) for finding things to do at the destination, including tours, attraction tickets and experiences.
<!-- experiences-off-only:end -->

## Websites

- Use `browser.browse` to check a place's own site for current hours, menus, services or booking options when the decision depends on them.

- [Google Maps](https://maps.google.com/), [Apple Maps](https://maps.apple.com/) and [Tripadvisor](https://www.tripadvisor.com/) add details and reviews almost everywhere. [Yelp](https://www.yelp.com/) is useful where it has local coverage, such as the US and Canada.

- Use the platforms locals use where global maps are thin, such as [Naver Map](https://map.naver.com/) in South Korea, [Baidu Maps](https://map.baidu.com/) in mainland China and [Tabelog](https://tabelog.com/en/) for restaurants in Japan.

## Alternatives for better results

- Search with local place names and in the local language when it improves coverage.

- Consider a neighboring area or another type of place when it meets the need better, weighing the journey, likely spend and the experience the user wants.

- Read recent reviews for noise, crowds or accessibility when they matter, while relying on the place itself for current hours.
