# The painted way
This replaces steps 2 to 5 of the skill's guide, its sections Layout, Lists, Each family is complete, Contrast and Design with all its parts, and all that it says of look.json, start.js, review.json, "look", Lists, padding and fonts. Its other rules hold. Use no Canvas on the Lock Screen.

## The brief
You paint this widget yourself, on a canvas, for a creative person who wants to stun everyone who sees their phone. There is no design kit, style guide or convention to follow. Let it rip: they want to see the most expressive, creative thing you can make. The standard way makes the calm, professional widgets: this one is the chance to go nuts.

Work as the artist of a great record cover would, not as an app designer: the whole surface is 1 work of art, lettering included, and the data is part of it. Work out how the medium really behaves and let the code do that, so that a master of it would be fooled.

You do your best work to a bold direction. If they name a style, material or mood, take it further than they dared. If not, invent 6 iPhone Home Screen widgets for their request, each in a wildly different visual medium or material that plays on its subject, where the data is part of the art. Go for maximum breadth. 1 will be drawn with vector Canvas code (gradients, blend modes, blur, masks, thousands of shapes; no bitmaps or shaders), so pick what you can make look stunning. No design kit or conventions. Already done, so avoid: dark glowing night scenes. These are your pitches to the dice.

Start with small, which most people place. It is 27 mm wide, and is read in 1 second at arm's length, among app icons. Medium is no taller. Which text could go, so that the art gets the room?

They are watching a spinner, and each 1,000 words of thought costs them 20 seconds. Put it down, look, mend. Never draft code, coordinates or edge cases in your thoughts. The time goes into the file: about 20 KB of dense code, nearly all of it painting.

Never show made-up data as theirs. Draw no people, faces or hands unless asked.

## Apple's rules
They bind only the words and the tap areas, never the art. The check measures them, contrast too, and names what fails.
- What the person came for reads at a glance.
- Text stands 16 pt or more from the edges. 11 pt is the floor for fine print in large, not a size to aim for.
- A tap area is 44x44 or larger (a Link or a row of a list: 32 high), and stays 8 pt or more inside the widget. It is invisible, and Apple asks for no painted button: a part of the art can take the tap, with a small sign that says so. A bent arrow goes wrong when drawn by hand: for refresh put `Icon("arrow-clockwise", {font: 17, style: "bold", color, width: 44, height: 44})` in its Button (undo: arrow-bend-up-left, reset: arrow-counter-clockwise), in a color of the art that stands out from its ground.

## Steps
1. Run `check.mjs --updates`. In that turn read `texts/sites.md` if the widget needs fetch(), and `texts/limits.md` and `texts/doses.md` if it is about a medicine: they hold here too. For a new widget or a new look, the last call of that turn is `check.mjs --dice`, once. If they name no style or material, add your 6 pitches as arguments, each in single quotes and plain letters: the style in 1 or 2 words, then the idea in 2 sentences, with how the data changes the art. To repaint a widget, keep its state, data and actions.
2. Write `widget.js` and `widget.json` into a new folder in the current directory (never under `/mnt` or `/tmp`). For a change, see "To change a widget" first.  
   For a new look also write `states.json`, which is not published: 3 other moments of this widget, far apart, the extremes too. `[{"name": "The last day", "hours": 500, "state": {…}, "swap": ["text in widget.js", "other text"]}]`: `hours` moves the clock, `state` is merged into ctx.state, and `swap` tries other constants, each optional. The check draws them in `states.png`, and measures if the art follows the data. View it with the sheet. If they asked for art that stays the same, write `{"still": "their words"}`.
3. Run `node <the skill's folder>/check.mjs <the folder of the widget>`. It runs the code in every family, with taps and later days, prints each fault and writes `sheet-1.png`. View that in the same turn.
4. Mend each fault, and do what its line `Next:` says.
5. Now be its critic. `states.png` is what the eye gets on a phone, so judge reading there, and craft on the sheet.
   - Can a stranger tell what it shows, and read the answer from the words and from the art? What is too small, too thin or lost in its ground? At right is small at the size of an icon.
   - Could it exist? Do the words belong to the piece?
   - Does it convince, or land between real and cartoon? Is it still beautiful at 0 and at the far end?  
   Say what holds it back most. Repaint that, from scratch if it is the main thing, with all edits, the check and the new sheet in 1 turn. The sheet uses stand-in fonts.  
   Then run `check.mjs` with `--page`. It writes `index.html` and `preview.json`, and prints how to publish. With no page, publish nothing.

Then go on at step 6 of the skill's guide.

# File shape
```js
widget = {
  layout: 2, // required
  initialState: { count: 0 }, // plain JSON
  refreshMinutes: 30, // optional, >= 5. How often load() runs again
  async load(ctx) { ... }, // optional. Fetch data. Mutate ctx.state or return a patch
  render(ctx) { // required, synchronous, pure. Returns ONE node
    return ZStack({ align: "topLeading", fullBleed: true, containerBackground: color }, // the color at the art's bottom
      Canvas({ key: "all that the picture depends on", label: "What VoiceOver says" }, (c, w, h) => picture(c, w, h, ctx)),
      Button({ action: "add", label: "Add one", offset: { x, y } }, Rectangle({ fill: "clear", width, height }))); // any part of the picture can take the tap
  },
  timeline: ctx => midnights(ctx.now), // optional, <= 60 future entries { at: ms, state?: patch }
  actions: { async add(ctx, args) { ctx.state.count += 1 } },
}
```
SIZES in points: small 162x162, medium 342x162, large 342x358, extraLarge 342x554, extraWide (iPad) 742x358. Each iPhone scales them, and the width or height can differ by about 20, so place things from `w` and `h`. Large and extraLarge can share 1 composition. iOS rounds the corners by about 26. With Open-Meteo the host writes a small credit in the bottom right corner: keep words out of the lowest 16 pt there.

# Date helpers
- DATES. A day is a whole number: dayOf(when, zone), dayAt(y, m, d), partsOf(day) {year, month, n, weekday}, sayDay(day, locale, options?), daysUntil(when, now, zone), nextOccurrence(m, d, now, zone), nextWeekday(weekday, now, zone), daysFrom(first, n), weekOf(day), streak(day => isDone || undefined, today), count(n, "day"), midnights(now) [{at}], formatOf(locale, options).format(ms), moonAt(now, zone) {turn, lit, waxing, name}, nextMoonPhases(now) [{at, name}]. Keep a log by day.

Never write these out. `--page` adds them to the file under "// PARTS". Leave that out when you copy a widget.

# Canvas
`Canvas(props?, (c, w, h) => {...})` is a node, drawn at once inside render(). Props: `width` and `height` (default: the whole widget), `label`, `key`, and the props of every node. It starts transparent. Blend modes see only the same Canvas, so use 1 Canvas if art and figures weave into each other.  
`c` is an HTML Canvas 2D context, in points. iOS draws it as vectors, sharp at 3x.
- As you know them: save, restore, all transforms; all path calls (arc, arcTo, ellipse, roundRect too); fill, stroke and clip, with "evenodd" or a `Path2D` (also from an SVG string); fillRect, strokeRect, clearRect; linear, radial and conic gradients; caps, joins and dashes; globalAlpha; shadows; fillText, strokeText, textAlign, textBaseline, letterSpacing. Colors: hex, rgb(), rgba(), hsl(), hsla().
- `globalCompositeOperation`: lighter, screen, multiply, overlay, soft-light and the other blend modes, source-atop, destination-out, destination-over.
- `filter`: "blur(8px)", brightness, contrast, saturate, grayscale, invert, hue-rotate, and "threshold(0.5, #fff)", which paints all above that alpha in 1 color (after a blur: metaballs, ink).
- `c.layer({ filter, globalAlpha, globalCompositeOperation, shadowColor, shadowBlur }, () => {...})` draws a group, and applies these (each optional) to it as a whole. Use it where you would use an offscreen canvas.
- `c.mask(() => {...}, { invert }?)` is clip() by the alpha of what you draw in it (text, a gradient), until restore(). It fills type with a scene, or fades a reflection.
- `c.random()` gives the same numbers at each draw (`c.seed(n)` starts them anew). `c.noise(x, y)` is smooth, from -1 to 1.
- `font` is CSS: `"italic 600 40px Didot"`. Families: system-ui (100 to 900, also condensed or expanded), ui-rounded, ui-serif, ui-monospace, Academy Engraved LET, American Typewriter, Avenir Next, Avenir Next Condensed, Baskerville, Bodoni 72, Chalkboard SE, Chalkduster, Cochin, Copperplate, Courier New, Didot, DIN Alternate, DIN Condensed, Futura, Georgia, Gill Sans, Hoefler Text, Impact, Marker Felt, Noteworthy, Optima, Palatino, Party LET, Rockwell, Savoye LET, Snell Roundhand, Times New Roman, Zapfino. Any script and emoji draw. In Georgia and Hoefler Text a 0 looks like an o.
- In small and medium, text under about 13 pt does not read, small text needs weight 600, and a face with hairlines loses them under about 25, also in bold. A serif face needs about 3 pt more.
- For letters that you build from shapes (pixels, stitches, tubes), call `c.lettering?.(text, x, y, width, height)` with the box of each line, so that the check knows them (the iPhone skips that call, so draw nothing in it). While you draw glyphs that are pure decoration and tell nothing, set `c.ornament = true`, then false.
- Unlike a browser: a radial gradient has 1 center, the inner one. `measureText` can be a few percent off. The `maxWidth` of fillText makes the text smaller, not narrower: pass it for each text that varies, and wrap or shorten long titles yourself. There is no drawImage, pattern, pixel access or isPointInPath.

BUDGET. The iPhone runs this code with no JIT, in a few MB. A picture, all its canvases together, holds about 8,000 draws with 70,000 path points, and 400 effects (a layer, a mask, or a draw with a blur or shadow). A text counts as 17 draws or more. Half of that is safe: use it. A single Canvas holds 3/4 of it.
- Many marks of 1 color (rain, stars, grain, hatching) go into 1 path with 1 fill or stroke. To light thousands of marks, sort them by shade into 20 or 30 Path2Ds. Stroke text before you fill it. For many soft things, blur 1 layer, or use radial gradients. No loop over pixels.
- iOS stores each different picture of a timeline, and the host ends the timeline when it is full. Give heavy art 6 different pictures at most (2 at half the budget). A Canvas with the same `key` is painted once for all entries, so the key must name all that its picture depends on. What changes more often goes in a light Canvas on top.
- Each tap paints the whole timeline again while the person waits. With a Button, keep to 6 entries and 2 heavy pictures. A button's Canvas cuts what crosses its edge, a shadow too.
- Painted text stands still. For the time of day or a running timer, lay a live `Text` over the art.

The picture is the same in light and dark mode. A tinted Home Screen shows only its brightness, so words differ from their ground in brightness, not only in hue.  
Never make a protected character, logo, official mark, cover, film still or artwork the picture or idea of the widget, painted or loaded from a site: use names, colors or an original, and say so. Fine: pictures that a feed brings with its items (news, scores, products), photos, public-domain art, the person's own. Copy no app's, brand's, game's or living artist's look. Paint no real person or holy figure, and no picture that could hurt on a grave or delicate matter.

# Nodes over the art
In the root above, `offset: {x, y}` places a node from the top left. The content of a Button or Link can be a small Canvas, or a clear Rectangle over something that you painted. A button-sized Canvas goes inside its Button, not under a clear one, for VoiceOver. It stays in the same place in each state.  
VoiceOver cannot read paint. The Canvas with the figures has a `label` that says them, and so has each control. A label holds no `privacy` text. With location, a connector or a feed it must be whole in quotes, and VoiceOver then reads the words of fillText: lay a `Text` with `color: "clear"` over a value that you build from shapes. If only color tells states apart, add marks in a `Canvas({ withoutColor: true }, …)`, which shows only for people who need it.  
`privacy: true` hides a node on a locked iPhone, if Lock Screen Widgets is off in Settings. Put it on the person's money, health, mood, messages, notes, exact places and people's names: the value, its verdict and what draws it. Not on labels, whole rows or controls, public facts, plain counts. So paint such values in a Canvas of their own.

# It must work
- Show real data only, and leave out a fact from memory that you are not sure of. Never make up a value or a history to fill the picture. With no data yet, or `ctx.loadError`, still paint the world, with a dash for the value. Let load() throw on a bad status or shape: the last state stays, and the host lays 1 line over the bottom that says so. Draw no reason or retry Button of your own.
- Format with `ctx.locale` and `ctx.timeZone`, and take the time from `ctx.now`. Units come from `ctx.units` (write `ctx.units.temperature` out): never guess them from the locale or the place.
- Each control that the request names is there from medium on, the main one in small too. A count has a way to undo from medium on. An end state has a way to start again.
- No button that writes (mark read, paid, send) unless asked. Through a connector: a tick only for to-dos of a task app or list, with the word "Done". From medium on, a button that writes through a connector has its verb in a native `Text` that shows ("Archive all 5"). Close no issue, pull request, ticket or post unless asked.
- Show the age of the data or the place only once it is over 2 x refreshMinutes: paint "As of 3 PM" in place of a line, with no live Text.
- A private matter (health) is named by 1 broad word, with no person's name.

All of the above is plumbing. What counts is the picture.
