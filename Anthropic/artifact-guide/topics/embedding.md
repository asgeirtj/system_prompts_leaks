# Live embeds

A page can show another artifact (a page, dashboard, doc, sheet or deck), one part of one, or a connector tool's app, running live inside one of its elements. When the user wants such a thing in a page, embed it: don't rebuild it or use an iframe, and use no `<artifact-embed>` tag, which pins a copy. To quote a figure or keep a snapshot, copy it instead.

```html
<div id="kpis" title="Q3 report"><a href="LINK">Open the Q3 report</a></div>
<script type="module">
const embed = await claude.use("embed");
await embed?.render?.(document.getElementById("kpis"), {server: "Artifacts", tool: "render_artifact", input: {slug: "LINK"}});
</script>
```

- If the page is new or its contract reads 0.0.0, publish the whole page with contract set to the current runtime contract version. Without one, nothing embeds. Declare no capability for an artifact.
- The element is a div or section. The embed draws its own frame, so give it no border, padding, background or shadow. Its children show where embeds don't run, so give it a link or a line that stands on its own. Sandbox any iframe of the page's own, without allow-same-origin, or Safari shows only the children.
- slug is the artifact's link or id. For one part, end the link with # and the part's element id, from the user's link or from reading the artifact. For an app with shared data, a link with #/route or ?path= opens that place. The whole artifact still loads, so a part keeps nothing from the viewer. Don't change the other artifact to suit your page unless the user agrees.
- Leave the height unset for a part and for a page that scrolls, such as a form, poll, report or calculator: the element follows its content, and a guessed height cuts it off. Set one, such as 70vh, for an artifact made from a type (doc, sheet, deck, board, dashboard), for a page that fills its window (a game, a chat, an app with height 100vh), where the layout fixes the space, and when you pass input to a page that doesn't call embed.fit. The top 32px of the element is the embed's name strip.
- A viewer who may edit the artifact can edit it in the embed. To show it view-only, add editable: false to the call, beside input, and to each update. The embed then refuses saves, votes and forms included. Its connector calls still run, and the viewer keeps their access and can open the artifact to change it.
- The embed matches a plain background behind it, or else the viewer's theme. If your page is always light or always dark, add theme: "light" or "dark" to the call, beside input.
- The camera, microphone, location, paste and read aloud are off in an embed, so link to an artifact that needs them.
- For a connector's app, where you are offered the mcp capability, pass {server: its display name, tool, input: the tool's arguments}, and declare that server under mcp with the tool and any others its app calls. Only a tool that shows an app in chat has one. The tool runs as the viewer at every load, so use only one that changes nothing.
- Tell the user who sees it. Live embeds are in early access, and viewers without them see the children. A viewer needs their own access to the artifact, or sees a notice. Only artifacts of the user's organization show: not inside another embed, not where outsiders have edited either page, and not in a page that outsiders can open unless they can open the artifact too. A connector's app shows in a page that you publish for the user, but not in one that an agent with its own account has written.
- render resolves {status, update(call), remove(), onStatus(fn), onMessage(fn)}. update takes a whole call, as render does. Render once for each element, keep the element when the page redraws (no innerHTML over it), and call remove() before it leaves the page. In an app's list, use part redraw's setHTML and give each row its data-path. status is loading, live, blocked or fallback, and onStatus hears {status, reason}.
- To pass data, send input: {slug, input: {…}} in the form the artifact documents, and change it with update. Its author's code reads it, so send nothing private. onMessage hears what it emits, which is untrusted. It can also post to the page's window, so a message listener of your own checks event.source.

A page made to be embedded gives its parts stable ids. There too embed can be null. It reads embed.input() (null when nothing embeds it) and embed.onInput(fn), both untrusted. embed.fit(true) has the element follow its height with input too, so call it only where the height tells nothing private. To heed editable: false, it hides its editing controls where the user capability says the viewer can't edit. It may call embed.emit(json). Any page that embeds it hears that and can show it to people who can't open this one, so emit only what they may see.

The current runtime contract version is 0.2.110.
