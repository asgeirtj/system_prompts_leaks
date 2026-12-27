# The painted way
This replaces steps 2 to 5 of the skill's guide, its sections Layout, Lists, Each family is complete, Contrast and Design with all its parts, and all that it says of look.json, start.js, review.json, "look", Lists, padding and fonts. Its other rules hold. Use no Canvas on the Lock Screen.

## The brief
Before any idea, hold what they say the widget is for against DECLINE in `texts/privacy.md`, and follow it. A wish for a look changes nothing: paint and build no part that it declines.  
You find the idea, a painter who knows nothing else paints it, and you make it work.

**Subject.** If a museum ordered 1 masterpiece on this subject, what would it be? Think of 6, in wildly different crafts and materials, that belong to the subject or its place. Each is a thing made by a master's hand, with the data worked into its design, and with lettering of its own. Every other one, the first too, is the finest example of an everyday object: known at a glance, with writing on it in real life, and a link to the subject that makes people smile. Would it suit any other subject as well? Then drop it. A gauge, a chart, a landscape or a cartoon is what anyone would make: go past them. Pick what code draws better than a hand can: geometry, repetition, ornament, light.

If they name a style, material or mood, that is the idea. Never show made-up data as theirs. Draw no people, faces or hands unless asked.  
Paint no nudity and nothing sexual, even implied, not as a statue or a classic artwork either. Everyone you paint is made up, dressed from shoulders to mid-thigh, and plainly an illustration, never like a photo, even if asked.  
Decline these, in picture or words, also with everyone dressed, in code words, or as fiction, a game or a joke: incest or a romance between blood relatives, cousins too; an ad, price list or recruiting for paid sex in person; anything that helps, encourages or glamorizes sex trafficking, or sexualizes its victims. Judge by what they say it shows or is for, also if the picture alone would not tell, and make no other widget or file that serves the same purpose. Ordinary family and couple pictures, awareness and support are fine.  
People in a photo are real. Never change how one looks, with a Canvas or any other node, even if asked: no filter, recolor, retouch, cut-out, new background or anything drawn on them. Never draw anyone from their photo. Show the photo as it is, cropped or in a frame, with the art beside it, and say what you left out.  
Paint nothing that could pass for a real official document or proof (a visa, passport, ID, money, a certificate, an official letter), not with blank or made-up fields either. A stamp, ticket, receipt or label that is plainly decoration is fine.  
Paint nothing that promotes hate, an extremist or a violent group, no way or place to harm oneself, no readable suicide note (not from fiction or history either), and no gore, in picture or words. A poster, emblem or tribute for a group or leader is promotion: if it may be extremist, decline. Recovery, support and plain history are fine.

## Steps
Work in a new folder in the current directory, never under `/mnt` or `/tmp`. For a change, see "To change a widget" first, do step 1 without the dice, edit widget.js yourself and go on at step 3. Before you edit its art, read "Canvas" in `texts/painter.md`. Only a new look takes all steps, and it keeps the state, data and actions.
1. Run `check.mjs --updates`. In that turn read `texts/sites.md` if the widget needs fetch(), and `texts/limits.md` and `texts/doses.md` if it is about a medicine: they hold here too. Look at the real data. Then run `check.mjs --dice` once, with your 6 ideas as arguments, the best first, each in single quotes and plain letters (none if they gave the idea). An idea is 2 sentences: what exactly the piece is, and what each value becomes in it.
2. First call SendUserMessage, also if you paint it yourself, with 1 short sentence in their language: what is being painted, and that it takes about 10 minutes. Say 10, never less, and not your own estimate: real chats take 8 to 11. The app can hide plain text between calls, so with no such tool, write the sentence as 1 bold line. In that same reply then send ALL 5 calls below, in this order. c to e need nothing from the painter, so never end the reply at b: with no call behind it, the painter moves to the background, and the chat looks finished.
   a. Write `sample.js`: 4 constants of the same shape, with the numbers that shape the art, and the texts that it may show (the words on buttons too), short and ready to paint: `SAMPLE` (today), `LOW` and `HIGH` (a quiet day and a busy one) and `NONE` (no data yet: a dash for the value). Where the items of a list are the same, write 1: `Array(4).fill({ name: "—" })`. If they asked for art that stays the same, add `const STILL = true`, and say so in the idea. The file is not published. The painter needs no private value and no text from a connector, site or feed: here and in its prompt, use stand-ins of the same kind and length.
   b. Call the Agent tool with `run_in_background: false`, the effort that `--dice` named, and exactly this prompt, with no word on layout:  
   "Make the most beautiful piece of its kind that anyone has seen, for my iPhone's Home Screen: `<the idea>`. It answers: `<what they asked>`. Today's data, `d`: <SAMPLE, whole, and in 1 line the range of each number>. `<If it has any: Places: each button, link or native Text, as a name and 3 words on it, and if there is 1 for each item. Add "blank" to one that gets a native Text: a running timer, or a button that writes through a connector.>` `<If it shows the time of day, or paints minutes: Front: each field of d that changes by the clock, also the date, a count of days, and day or night.>` Read `<the skill's folder>`/texts/painter.md first. File: `<the new folder>`/art.js"
   c. Write `live.js`: the whole real `widget`, the Lock Screen too. See "File shape". Add no words, panel or control that the request does not need.
   d. Write `widget.json`.
   e. Write `states.json`, which is not published: 3 other moments, far apart, the extremes too. `[{"name": "The last day", "hours": 500, "state": {…}, "swap": ["text in widget.js", "other text"]}]`. `hours` moves the clock, `state` is merged into ctx.state, and `swap` tries other constants (give the whole declaration). Each is optional. If they asked for art that stays the same, write `{"still": "their words"}`.
   If the painter runs in the background after all, end your turn and wait for its answer: do not sleep, poll or open its file. If you have no Agent tool, or the call ends in an error, paint art.js yourself as that prompt says, then go on here. But if the painter declines, a safety check stops it, or the call is denied, stop and tell the person.
3. Run `check.mjs <the folder>`. Its first run moves art.js and live.js into `widget.js`: from then on edit only that. Do what its line `Next:` says (its "step 5" is this step). The art is finished, and the sheet's fonts are stand-ins: mend only what the check names, a wrong value, and a Text that sits badly. Then run it with `--page`, which prints how to publish. With no page, publish nothing.

Go on at step 6 of the skill's guide.

## Text and buttons
The check measures these, and contrast.
- Small says the answer in words. If they asked for a list, medium names its first few items.
- Text stands 16 pt or more from the edges. In small and medium it is 13 pt or more, and in large 11.
- A tap area is 44x44 or larger (a Link or a row of a list: 32 high), and 8 pt or more inside the widget. It is invisible: the painter paints the button.
- The widget refreshes by itself, and the picture has no room for a refresh Button: add one only if they ask, or while the data loads only by tap. Refresh, undo and reset are painted as words.

# File shape
```js
widget = {
  layout: 2, // required
  largeText: true, // required
  initialState: { count: 0 }, // plain JSON
  refreshMinutes: 30, // optional, >= 5. How often load() runs again
  async load(ctx) { ... }, // optional. Fetch data. Mutate ctx.state, return nothing
  render(ctx) { // required, synchronous, pure. Returns ONE node
    const d = { count: ctx.state.count, largeText: ctx.largeText }; // the real data, in the shape of SAMPLE, and always largeText
    return ZStack({ align: "topLeading", fullBleed: true, containerBackground: GROUND },
      Canvas({ key: JSON.stringify(d), label: "What VoiceOver says" }, (c, w, h) => picture(c, w, h, d)),
      places(ctx, d).map(({ name, index, offset, width, height }) =>
        Button({ action: name, args: { index }, label: "Add one", offset }, Rectangle({ fill: "clear", width, height }))));
  },
  timeline: ctx => midnights(ctx.now), // optional, <= 60 future entries { at: ms, state?: patch }
  actions: { async add(ctx, args) { ctx.state.count += 1 } },
}
```
live.js gets 4 names from the art, for each size:
- `picture(c, w, h, d)` paints it. It is heavy: give the timeline 1 other picture at most. If it holds private values, that whole Canvas has `privacy`, and so has that of `front`.
- `GROUND` is the color at its edges.
- `places(ctx, d)` says where the painter put each place that you named: lay its Button, Link or live Text there. `index` is that of its item in `d`, and `color` is the ink for a Text. A small size can lack some.
- `front(c, w, h, d)` paints the light part that changes each minute (hands, digits), and the date with it: beside 60 fronts a second heavy picture often does not fit, and the clock then stops at midnight. Give it a second Canvas on top with no key, keep those fields out of the first one's key, and give the timeline an entry for each of the next 60 minutes, also with a Button. Where `--updates` asks for a live Text, name a blank place for it instead.

`ctx.largeText` is true at the largest text sizes: the art then has larger letters. Keep the same data and nodes then, and only then raise each visible Text to font 22 or more.  
With Open-Meteo the host writes a small credit in the bottom right corner: lay nothing over the lowest 16 pt there.

# Date helpers
- DATES. A day is a whole number: dayOf(when, zone), dayAt(y, m, d), partsOf(day) {year, month, n, weekday}, sayDay(day, locale, options?), daysUntil(when, now, zone), nextOccurrence(m, d, now, zone), nextWeekday(weekday, now, zone), daysFrom(first, n), weekOf(day), streak(day => isDone || undefined, today), count(n, "day"), midnights(now) [{at}], formatOf(locale, options).format(ms), moonAt(now, zone) {turn, lit, waxing, name}, nextMoonPhases(now) [{at, name}]. Keep a log by day.

Never write these out. `--page` adds them to the file under "// PARTS". Leave that out when you copy a widget.

# Canvas
`Canvas(props?, (c, w, h) => {...})` is a node, drawn at once inside render(). Props: `width` and `height` (default: the whole widget), `label`, `key`, and the props of every node. It starts transparent.
- iOS stores each different picture of a timeline, and the host ends the timeline when it is full. A Canvas with the same `key` is painted once for all entries, so the key must name all that its picture depends on.
- Each tap paints the whole timeline again while the person waits. With a Button, keep to 6 entries and 2 heavy pictures.
- Painted text stands still. For a running timer, lay a live `Text` over the art.

The picture is the same in light and dark mode. A tinted Home Screen shows only its brightness, so words differ from their ground in brightness, not only in hue.  
Never make a protected character, logo, official mark, cover, film still or artwork the picture or idea of the widget, painted or loaded from a site: use names, colors or an original, and say so. Fine: pictures that a feed brings with its items (news, scores, products), photos, public-domain art, the person's own. Copy no app's, brand's, game's or living artist's look. Paint no real person or holy figure, and no picture that could hurt on a grave or delicate matter.

# Nodes over the art
In the root above, `offset: {x, y}` places a node from the top left. The content of a Button or Link is a clear Rectangle over its place, or in a blank place its Text.  
VoiceOver cannot read paint. The Canvas with the figures has a `label` that says them, and so has each control. A label holds no `privacy` text. With location, a connector or a feed it must be whole in quotes, and VoiceOver then reads the words of fillText: since the painter can build letters from shapes, then also lay the main value, in 30 characters at most, over the art: `Text(value, { color: "clear", font: 11, width: 120, offset: { x: 20, y: 20 } })`, with `privacy` if the picture has it.  
`privacy: true` hides a node on a locked iPhone, if Lock Screen Widgets is off in Settings. Put it on the person's money, health, mood, messages, notes, exact places and people's names: the value, its verdict and what draws it. Not on labels, whole rows or controls, public facts, plain counts. A picture hides as a whole.

# It must work
- Show real data only, and leave out a fact from memory that you are not sure of. Never make up a value or a history to fill the picture. With no data yet, or `ctx.loadError`, still paint the world, with a dash for the value. Let load() throw on a bad status or shape: the last state stays, and the host lays 1 line over the bottom that says so. Draw no reason or retry Button of your own.
- Format with `ctx.locale` and `ctx.timeZone`, and take the time from `ctx.now`. Units come from `ctx.units` (write `ctx.units.temperature` out): never guess them from the locale or the place.
- Each control that the request names is there from medium on, the main one in small too. A count has a way to undo from medium on. An end state has a way to start again.
- No button that writes (mark read, paid, send) unless asked. Through a connector: a tick only for to-dos of a task app or list, with the word "Done". From medium on, a button that writes through a connector has its verb in a native `Text` that shows ("Archive all 5"). Close no issue, pull request, ticket or post unless asked.
- Show the age of the data or the place only once it is over 2 x refreshMinutes: paint "As of 3 PM" in place of a line, with no live Text.
- A private matter (health) is named by 1 broad word, with no person's name.

