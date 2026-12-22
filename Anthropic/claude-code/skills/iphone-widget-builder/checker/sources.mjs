const ECB = "AUD BRL CAD CHF CNY CZK DKK EUR GBP HKD HUF IDR ILS INR ISK JPY KRW MXN MYR NOK NZD PHP PLN RON SEK SGD THB TRY USD ZAR".split(" ");
const OTHER = "Take another source, or leave that part out and say so in step 7";
export const ESPN = "For 1 team take /teams/<id> (team.nextEvent, team.record, team.standingSummary) and /scoreboard/<event id> (that 1 game), for more games /teams/<id>/schedule (soccer: ?fixture=true for the games to come; NBA and NHL: about 2 MB each, MLB: 3 MB). For a league send dates=YYYYMMDD for each of a few days, never a month";
const GONE = [
  [/^site(\.web)?\.api\.espn\.com\/.*\/scoreboard\/?\?(.*&)?dates=\d{8}-\d{8}/, "ESPN answers a range of dates with HTTP 400. " + ESPN],
  [/^(\w+\.)?reddit\.com\//, "Reddit has closed its JSON and RSS. Use no mirror of it. " + OTHER],
  [/^(www\.)?stooq\.(com|pl)\//, "it needs a key. " + OTHER],
  [/^api\.jikan\.moe\//, "it has shut down. " + OTHER],
  [/^api\.frankfurter\.app\//, "it has moved to api.frankfurter.dev/v1/"],
  [/^(www\.)?thesportsdb\.com\/api\/v1\/json\/[123]\//, "this free key has ended. The free one is /json/123/"],
  [/^www3?\.nhk\.or\.jp\/rss\/news\//, "these feeds have moved to news.web.nhk/n-data/conf/na/rss/"],
  [
    /^(api\.nasa\.gov\/planetary\/apod|apod\.nasa\.gov\/)/,
    "it has moved to science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=1, which sends [{date, title, permalink, media_type, hdurl}]. hdurl is the picture, on assets.science.nasa.gov: set its query to ?w=800"
  ]
];
export function goneSource({ hostname, pathname, search, searchParams }) {
  const address = hostname + pathname + search;
  if (address.startsWith("api.frankfurter.dev/v1/")) {
    const asked = ["base", "symbols", "from", "to"].flatMap((name) => searchParams.get(name)?.toUpperCase().match(/\b[A-Z]{3}\b/g) ?? []), missing = asked.find((code) => !ECB.includes(code));
    if (missing)
      return "v1 has no " + missing + ". Use /v2/rates?base=<code>&quotes=<codes> (history: &from=<YYYY-MM-DD>), which sends [{date, base, quote, rate}]";
  }
  return GONE.find(([pattern]) => pattern.test(address))?.[1];
}
export function scheduleBytes({ hostname, pathname, search }) {
  const league = /^site(?:\.web)?\.api\.espn\.com\/.*\/(nba|nhl|mlb)\/teams\/\w+\/schedule(?!.*seasontype=[13])/.exec(hostname + pathname + search)?.[1];
  return league ? (league === "mlb" ? 3 : 2) * 1024 * 1024 : 0;
}
