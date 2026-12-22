PAINTED WIDGETS. This text takes the place of the guide's steps 2 and 3, "Layout", "Lists", "Contrast", TALKBACK, "Design" (but "Words", "Waiting and failing" and the line on units hold) and its limit of 300 lines. All else holds: privacy, sites, connectors, `updates`, "Each size is complete", the rounds, the publish and step 7.

THE STEPS, for a new widget or a new look. First try your sources (SITES, `--connector`). Then tell the person what is being painted, and that it takes about 10 minutes (this number, not a guess of yours): 1 short sentence in their language, by the tool SendUserMessage, also if you paint it yourself. With no such tool, write it as 1 bold line. In that same turn send these 5 calls:
a. Write `sample.js`: `const SAMPLE = {...}, LOW = {...}, HIGH = {...}, NONE = {...};` What the picture gets, all in 1 shape: a usual day, the least and the most that real life brings (the longest texts, the fullest list), and no data yet (the same keys and labels, values null or empty). Short texts, ready to show in the widget's language (also each label and the word of each tap), numbers to draw, up to 6 items (equal ones only once: `Array(4).fill({...})`). Add `const STILL = true;` if the values change only words (a quote, a set of links). Make up each value, name, title and place: art.js is published, and the painter gets nothing of the person.  
b. Call the Agent tool, which this guide asks for: the painter is a part of making this widget. `run_in_background` false (send it, and stay in this turn), `description` "Paint the widget" in the person's language, `effort` as `--look` says (if the tool has that field), no `model`, and this `prompt`, with the brackets filled in (no name of a person, no private fact) and nothing added:  
   For my Android phone's Home screen, make the finest piece of its kind that anyone has seen: [the idea that you took, whole]  
   It answers: [what the widget tells, in 1 line]  
   My words on the look: [a quote, or "none"]  
   It shows: [each key of sample.js in a few words, the main one first]  
   Takes a tap: [names of 1 word, the main one first ("item" for each item of a list), or "nothing"]  
   Left blank for the phone's own text: [names, or "nothing"]  
   [the line on files that `--look` printed]  
c. Write `live.js` (below). d. Write `widget.json` as the guide says, with `"look": {"style": "the piece, 2 to 4 words"}`. e. Run `check.mjs`: it joins art.js and live.js into widget.js, adds the functions of start.js that live.js calls, and checks all. Go on at step 4.  
If the painter goes on in the background, wait for its answer (only this wait may end your turn early), then run e again. With no Agent tool, or after 2 failed calls, paint art.js yourself by painter.md, in 3 looks, then do what is left of c to e. The art is the painter's: change in it only what a line of the check names, what the real data breaks, or what breaks the LIMITS.

LIVE.JS holds all but the art, in 18 KB at most:
```js
const view = ctx => ({ ... }); // ctx.state in the shape of SAMPLE. With no data: of NONE
widget = {
  // initialState, load, actions, timeline, refreshMinutes, leftOut: as the guide says
  render(ctx) {
    const d = view(ctx);
    return painted(ctx, d, "5 of 8 glasses today", ({ name, index, m, color, size }) =>
      name === "add" ? Box(m.clickable(action("add")).semantics({ contentDescription: "Add a glass" }))
      : name === "item" ? Box(m.clickable(openUrl(d.items[index].url)).semantics({ contentDescription: d.items[index].title }))
      : name === "timer" ? Box(m, Box(Modifier.fillMaxSize().semantics({ contentDescription: "Time left" }), { contentAlignment: Alignment.Center }, Chronometer({ base: d.end, countDown: true, color, fontSize: size })))
      : null);
  },
};
```
`painted` draws the art for the cell, and asks you for 1 node at each place that the painter made. `m` puts it there, `index` counts the items of a list from 0, and a blank place brings `color` and `size` for its text. A narrow cell can lack a place. `GROUND` is the color at the art's edges. No other node (but `helpView`), and no Image.
- TAPS: only what the request names, what a row stands for (its link), and the way to go on (start again, undo). That way and the control of `input` get "in all frames" in the prompt. Name what small lacks in `leftOut.small`. A list that the person ticks or types has the taps "item" and "more", in all frames: `view` gives `total` and the items from `ctx.state.from` on, and `action("more", { by: shown })` moves on by those that this size shows (each place brings `shown`), then back to 0. Refresh only if they ask, or if the data loads only by a tap. For a tap that can act only at times, give `d` a key that says when. A tick is `m.toggleable(done, action(...))`, and moves no item unless they ask. A tap has its item's id in the args, and does not change its meaning by the clock alone. A tap that cannot act now keeps its node, with `enabled: false`. Acts that take turns (Start and Stop) share 1 tap, with its word in `d`, but for one that removes data.
- BLANK PLACES take what the phone draws: a `TextClock` for the time of day, a `Chronometer` for seconds that run, and the verb of a control that writes through a connector ("Done", "Archive all 5"), as a Text inside that control (in small and tall the Icon archive, trash or check will do). Claude's answer to a typed text shows whole: ask for a blank of half the piece in each size, and put a LazyColumn there, with a Text for each sentence. Give each `color`, `size`, and the fontFamily and fontWeight that suit the piece, and a verb `maxLines: 1`.
- TALKBACK reads no painted word. The third value says in 1 line (300 characters at most) what this size shows now: first the subject, the state and what a tap changes, then each other painted number, a forecast ("Mon 55° 49°") and each value of a chart, also one that is only drawn. It is said again when a tap changes it, so leave out what a tap names or a clock shows, and "Tap to…". With "more" it is a function: `shown => "3 left. Tasks 3 to 4 of 6"`. Each tap has its own `contentDescription`: its item, with the numbers of its row. A tick's name has no state, since the phone adds it. Each clock and timer has a name, as above (a city).
- DATA: real values only, right on each day and in each zone, from `ctx.now`. Shorten and format in `view`: a title to the length of HIGH's, with "…". While load() has no data, pass a copy of NONE (sample.js is not joined): the widget's page shows that picture. Day 1 of a count is a real 0, not NONE.
- TIMELINE: pictures are heavy. The phone keeps the first few unlike ones, and runs the code again at the last. Entries with the same `d` cost nothing. What moves each minute (the hands of a clock) goes into `d.now`, which only the light front of the art reads: name it to the painter, and run `--updates` for the rules of a clock face.
- The art is the same in dark mode, and its words grow with the phone's text size only where they have room. If they ask for larger words, have it painted anew: the same piece as the only idea, with fewer and larger words.

A CHANGE. widget.js has the art first, and the live part under the line "LIVE PART". For new data, words or taps edit the live part, and the art only where it must show more or the request names a part (a color). Read "The canvas" in painter.md before you edit art. For another painting do not copy the old art: write widget.json, and the live part as live.js, then step 1 in that folder. Keep each fact, control and key of the state.  
STEP 7: name the piece in a few words, and what the painter left out. For a new painted widget add that they can ask for another look or for a plain one.
