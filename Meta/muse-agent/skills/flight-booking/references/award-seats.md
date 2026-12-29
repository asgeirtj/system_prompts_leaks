<!-- flight-points-advisor-only:start -->
# Award seats

- Use this guide when the traveler asks to fly on points or miles. seats.aero, under the skill's connectors when available, lists award seats that were open when it last checked, with each one's points price and taxes, on flights in the next 60 days: the connector uses seats.aero's free access, which covers 60 days.

- Find award seats with seats.aero. Search the web for the points price instead when seats.aero isn't connected, its search fails or finds no seat, or the trip leaves more than 60 days out: use Cards and Points' estimate when that skill is available, else the check of the points price on the airline's site that [booking](booking.md) describes. When seats.aero isn't connected, the command's output carries its connect link: offer it once beside that answer.

## Find award seats

- Once the flight list is merged, run `/opt/hatch/bin/flights awards --trips MERGED_FILE --offer POINTER` for the trip they named or picked, else the one you recommend. When they have already said which points they hold, pass them with `--bank` and `--program` as the next section describes. It searches seats.aero for that trip and sets each award seat beside the trip's cash fare. Its `--help` lists the output, warnings and refusals.

- Give the award seats the command lists, three to five when it finds that many, beside the cash fare in the same reply, in its order: each one's program, points and taxes per traveler, any seats it is short of the party (`seats_short_by`), and its seats.aero link, which opens seats.aero's page on booking it. On a round trip, give the pairs under `round_trips`, one award each way, each pair beside the round-trip fare. An award whose `picked_flights` is false is on another flight than the picked trip: name its flights and times. seats.aero's data is cached, so say how long ago it saw each seat open (`minutes_old`) and that a seat and its price are confirmed only on the program's own site. Name a warning only when it changes the answer, such as taxes seats.aero doesn't give.

- When the first section sends the search to the web, say why seats.aero gave no award seat. For a trip more than 60 days out, `flights awards reach` lists the programs the traveler's banks reach once they have said which banks they hold.

## When they choose an award seat

- Which points they hold comes from this conversation, the travel profile or memory. When none of them says, ask then which banks and programs they hold points with.

- Run the command again with `--program` for each program they hold miles in, with its balance when known, and `--bank` for each bank. It lists the awards their points reach, with the miles held, each bank whose points move to the program, and whether a known balance covers the seats. Give each transfer's ratio and any minimum step as the bank's own page states them.

- An award whose `picked_flights` is true, in the program of the airline that sells the trip, books on that airline's website, as [booking](booking.md) describes. Any other award, in another program or on another flight, books on its program's own site from the seat's seats.aero link: don't route it, since routing goes to the airline that sells the picked trip. The traveler makes it there, signed in.

- Muse can't move points. The traveler moves bank points on the bank's own site, and only after the seat is confirmed on the program's site, since a transfer usually can't be undone and a seat can disappear while points move.
<!-- flight-points-advisor-only:end -->
