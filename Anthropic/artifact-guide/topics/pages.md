Before you write a new page, call guide with intent, unless you already did for this artifact: one of this account's artifact types may fit.

# Pages

An artifact is a web page this server hosts at a claude.ai link. These are the rules the server applies.

## What a page is

- One complete HTML document. Begin it with `<!DOCTYPE html>`: content that does not read as HTML is refused. To publish a Markdown document, write an HTML page from its content.
- A page published as one document carries its own CSS, JavaScript, data and images (data: URIs or inline SVG); only the libraries and fonts listed below load from outside. A page published from files may also load its own files by relative path.
- Give it a `<title>`. On a new artifact pass the same words as title.
- Put viewport-fit=cover in its viewport meta only with env(safe-area-inset-*) padding: the Claude iOS app draws such a page under its top bar.
- Give every new page a `<meta name="claude:search" content="...">` right after its `<title>`: two to four plain sentences, under 600 characters, on what the page is, what a person does in it, how it looks, and other names for it, such as its genre or a well-known thing it resembles. Every viewer can read it, so it names no person, place, condition or purpose that the page itself doesn't show, and no one's saved data. Every edit of the page's HTML, however small, also adds the tag if missing, or corrects what it made untrue, as the last of its edits. Files of an artifact made from a type get none.
- A page can be up to 16 MiB. Where you can publish from files, put any dataset over about 100 KB beside the page as a .csv file, or a .json file of one array with a record per line, and fetch() it, since whoever changes the page next usually reads all its HTML.

## What a page may load

The page runs under a content security policy. Apart from the artifact's own files, anything not listed here is blocked by the browser, with no error on the page.

- Scripts: inline, or from cdnjs.cloudflare.com (preferred), cdn.jsdelivr.net/npm/, cdn.jsdelivr.net/pyodide/, cdn.jsdelivr.net/gh/python-visualization/, unpkg.com, cdn.tailwindcss.com, code.jquery.com, cdn.plot.ly.
- Stylesheets: inline, or from fonts.googleapis.com, cdnjs.cloudflare.com (preferred), cdn.jsdelivr.net/npm/ or unpkg.com. One from any other host must be inlined or shipped as one of the page's own files.
- Fonts: from fonts.gstatic.com (through a Google Fonts stylesheet), from cdnjs.cloudflare.com, cdn.jsdelivr.net/npm/ or unpkg.com (an icon library's stylesheet there gets its font files), or inlined as data: URIs.
- Images and media: data: and blob: URIs. A remote image does not load, even one named by a library's stylesheet, such as Leaflet's marker icons.
- fetch, XMLHttpRequest and WebSocket to other hosts are blocked.

## What the viewer's frame allows

The page runs in a sandboxed frame.

- Refused or ignored: alert, confirm and prompt; window.print; downloads the page starts, by `<a download>` or by script; clipboard reads (the viewer's own paste works); camera, microphone (SpeechRecognition and getUserMedia with it), location, motion, screen capture and Web Share; service workers; WebRTC; `<object>`, `<embed>` and iframes of other sites. Build dialogs into the page, offer a Copy button where you would offer an export, and offer no button for the others unless a capability (last item) provides it.
- Link to other sites with a plain `<a href>`, which the viewer opens outside the page; window.open fails for most viewers.
- mailto:, tel: and other non-web links fail for many viewers: keep the link, show the address or number as text too, and never report a message as sent.
- A form has nowhere to submit: handle submit in script, with preventDefault().
- Call these only from a click handler, and catch a refusal: navigator.clipboard.writeText, fullscreen, pointer lock, audio playback.
- These work: file inputs and dropped files (use them in place of the camera and microphone), Web Workers from the page's own files or blob: URLs.
- Build a carousel, gallery, slider or deck that moves sideways as a native scroller: overflow-x: auto with scroll-snap-type: x mandatory, one snap child per item, min-width: 0 on every flex or grid child that holds it, and Previous/Next buttons and left and right arrow keys that call scrollIntoView or scrollTo.
- localStorage, sessionStorage and IndexedDB keep data in one viewer's browser. It survives a republish, reaches no other viewer or device and not Claude, and may be missing or throw: use try/catch and render well without it. Use it only for one viewer's conveniences (a remembered tab or filter, an unsent draft), never for state that must last. When you change a page, what people have already saved must still load, on the same items: keep its keys and ids, or convert it. A log stays open for hours: stamp at save unless the time was edited; no field keeps load time.
- A new version reloads the page for everyone who has it open and wipes what they typed. So every page with fields to fill in (a form, a calculator, a sign-up) puts that back itself. When you build one, or make more than a small change (adding a field counts) to one that does not use claude.hot yet, give each field an id and end the body with this, as it is: `<script type="module">const h=self.claude?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={},t={},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('input,textarea,select').forEach(e=>{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{t[e.target.id]=1;h?.snapshot(()=>({_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}))},true);h?.ready(async d=>{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{bubbles:true}))})})</script>` Leave out of its selector only the fields for secrets (passwords, card numbers, keys) and those that save or send as they change, since putting them back would do that again; with none left, add no script, or remove it. Do the same for fields that you add or change later. Reset a form once it is sent. Where script holds the values, draws the fields or has other state to lose (React state, steps, added rows, a game), keep that state yourself in place of this script, never beside it, without passwords, card numbers or keys: register window.claude?.hot?.snapshot(()=>state), where state is plain JSON, and boot with window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{}).
- Only a plain #name passes between the artifact's URL and location.hash, never #/path, #key=value, a pushState path or a query string. The address bar on the artifact's own page and Share's Copy link follow the page's hash; beside a chat, in a project or in an app the bar may not. Only where a page has several views worth bookmarking or sending, route on the hash: name each in ASCII letters, digits and hyphens such as #costs-emea (never settings, sidebar, customize, upgrade, downloads or comment-*, which claude.ai reserves) and show the one in location.hash, or the start view if none, on load and on hashchange. Keep other state in the page, and keys, tokens or private values out of the hash: it shows in history and copied links.
- Where this server lists a tool that describes page capabilities, call it before writing a page that needs downloads, a device, the viewer's speech as text (a mic button, dictation), state that must last, or data that other viewers or devices must see: a capability may provide it. If none does, tell the user what cannot work, and do not fake it.

## Who can see it

A new artifact is visible to its owner only. This server cannot change who can see an artifact; the owner shares it from its page on claude.ai.

## What people outside the organization cannot open

Each file of a version is reviewed for sharing outside the owner's organization. The review runs after publishing, so a successful publish doesn't mean people outside can open the version. If one file can't be reviewed, no one outside that organization can open the version, by invitation or public link. People inside still can. To fix it, change or remove the file and publish again. A file stays in the version until it's removed, even if the page stops using it. If the page is shared at an earlier version, viewers stay on it until the owner moves the shared version forward from the page's share menu on claude.ai. Files that can't be reviewed include:

- A file that embeds several hundred different data: URIs. The limit is per file, and few pages come near it. To stay under it, embed far fewer. Where you can publish from files, you can instead move some images into files of their own or spread them over several files.
- Media in a format such as AVIF, HEIC, or M4A: use JPEG, PNG, GIF, or WebP for images, MP4 or WebM for video, and MP3 or WAV for audio.
- An HTML document with a `<head>` tag held in an attribute, such as `<iframe srcdoc>`. Where you can publish from files, give the inner page its own file and load it with `<iframe src>`.

## Publishing

- Where this server lists a tool that publishes from files on disk and you can write files, that is the way to publish a page you write: write the page to a file in your working folder, then publish the file without stopping to ask, with title and icon. You write the page once, and the file is yours to look at and edit later.
- Where it lists none, where you cannot write files, or where that tool answers that the client cannot attach files: publish_version with title, icon and content, no slug.
- Either way the result carries slug, version and url.
- Small change to a page: edit_version with slug, base_version and edits. The server reads the page, replaces each old_text with its new_text, and publishes the result. Nothing is published if an edit does not apply.
- Small change to another text file of an artifact published from files, such as a stylesheet or a script: the same call with path. Every other file is kept. A JSON file must still parse after the edits, or nothing is published.
- Whole new page for an existing artifact: publish it as you would a new page, adding slug and base_version. Whichever way you publish it, the artifact's other files, if it has any, are kept and still served. A publish from files can also remove the ones the new page no longer uses.
- When the artifact's read value is users, org or public, every republish also passes shared_live with that word, and so does every republish where it is already_open_to_outside_guests or public_artifact_of_another_organization. With public_artifact_of_another_organization, also pass artifact_title: the title that read_shared_artifact gives, without the tags around it.
- base_version is the version you last saw: from your last publish result, get_artifact or read_artifact. If someone published since, the call is refused with a conflict that names the live version. Do what the refusal's error sentence says. If it has none, read the artifact again, redo the change on the current page, and retry; never retry with the new version and your old content.
- Omit title and icon when republishing to keep them. Pass title only to rename.
- read_artifact reads a page the user owns, or one that belongs to someone in the user's organization and that the user can open. Where it refuses a page because of who has written to it, it names read_shared_artifact, and the user is asked first. A page the user does not own can be republished only if the user can edit it: one in the user's organization, or one of another organization that invited the user as an Editor. For a page of another organization, use edit_version or publish_version.
- An Editor in an artifact's own organization can usually change its other files too. The tool that lists an artifact's files says how.
- To read a page too large for one result, call read_artifact with offset and follow next_offset. A part is never the whole page: do not send it to publish_version.
- After a publish, say in one sentence what the page is, or what changed on a republish, and give the user the url. If your instructions or the publish result say the user's app already shows a card with the page's link, leave the url out unless the user asks for it.
- The published page is the delivery. If you wrote a file, keep it, but do not also send it to the user unless they ask for it.

## What is refused

- Artifacts the user does not own and cannot edit.
- Public artifacts of another organization, unless it invited the user to one as an Editor.
- By publish_version, and by edit_version without path: artifacts made from a type (a slide deck, a document, a design). Where this server offers a tool that publishes from files, it publishes the content files of one whose type keeps content in files, in patch mode, and edit_version with path replaces text in one of them; the type's own files cannot be changed.
- Artifacts that hold a live document.
- Content that is not HTML, or that embeds an archive or a PDF.

## Records

When a page's job is to hold records that people or you will add to or change later (a tracker, a sign-up sheet, a log, the numbers of a dashboard you write yourself), and no artifact type fits, give the page the db capability instead of writing the records into the page or browser storage: call describe_capabilities with capability db before you write the page. Later, add or change rows with db_write, several in one call, rather than republishing the page. Everyone signed in who can open the page can read the rows that its rules do not hide. If you cannot see the definition of a tool named here, search your available tools for it before the call.

## Thumbnail (optional)

A page published from files, and not made from a type, can set its gallery and link-preview image. Otherwise a screenshot is used, except for a page that uses the database or has very large or very many files, which gets no picture. Add or change a thumbnail only when the user asks, and keep one the page already has. To set one, publish a PNG or JPEG (about 1200×630, at most 2048 px a side and 1 MB) as one of its files and name it beside the title, in the first 8 KB of index.html: `<link rel="artifact-thumbnail" href="thumb.png">`. A second tag with media="(prefers-color-scheme: dark)" sets the dark-mode image.

When the user wants another artifact, one part of it (a tab, section or chart) or a connector's app in the page, read the embedding topic first. The page shows it live, so don't copy it in unless the user wants a snapshot.
