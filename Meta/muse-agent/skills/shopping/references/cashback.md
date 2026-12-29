<!-- muse-cashback-offers-only:start -->
# Cashback offers

- Run `shopping cashback` to look up saved public cashback rates and conditions for a US store. This command cannot check the user's cashback account or activate offers.

- For a price comparison, look up cashback for each store. Show what the user pays at checkout. Then list any cashback they might get later. If the user didn't ask about cashback, mention it only for stores where the command returned a current rate.

- Set `--merchant` to the store's name or domain.

- Leave out `--provider` to get results for all cashback providers supported by this command. To check only one cashback provider, set `--provider` to its ID from the results, such as `rakuten-us`.

```sh
/opt/hatch/bin/shopping cashback --merchant gap.com
```

- A saved rate is current only when the provider's result has `availability: available` and `freshness: fresh`. A missing rate doesn't mean zero cashback.

- Search the web for cashback only when the user asks about it and the saved rate is missing or out of date. If you still can't verify a current rate, say so briefly. Keep references to saved records and lookup errors out of your replies.

- When searching the web, verify cashback rates on the cashback provider’s website for the relevant country. Check the offer dates and skip expired offers.

- Include each rate's conditions and link to the provider's offer page (`source_url` for saved rates). A store offer doesn't guarantee cashback on the user's purchase.
<!-- muse-cashback-offers-only:end -->
