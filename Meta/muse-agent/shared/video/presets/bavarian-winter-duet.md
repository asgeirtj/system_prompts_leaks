---
id: bavarian-winter-duet
version: 1
category: dance
media: video
title: Bavarian Holiday Dance-Off
display_string: Create a video of me and my Muse doing a funny Bavarian dance duet.
summary: A real person and a fictional character perform a comedic Bavarian Schuhplattler duet on a handmade 1990s winter-fest stage.
cta: try_dance
inputs:
  - name: real_person
    kind: image
    required: true
    max: 1
    ask: A photo or character sheet of the real person who dances (CHARACTER_1).
  - name: character
    kind: image
    required: true
    max: 1
    fallback: avatar
    ask: A picture of the fictional character who dances with them (CHARACTER_2). The user's Muse avatar works.
aspect_ratio: "9:16"
duration_seconds: 20
clips:
  count: 2
  seconds: 10
  chain: continue
---

# Bavarian Winter-Fest Duet

## 1. Mission
Create one finished 20-second video from exactly two character-reference images. The humor comes from absurdly committed, physically credible choreography, contrasting silhouettes, ridiculous matching traditional outfits, and the sincerity of both performers. The result must feel like spontaneous modern iPhone footage of a real event taking place in a nostalgic 1990s world, not a commercial, animation, music video, or cinematic montage.

## 2. Input contract
- Image 1: character sheet of a real person, designated CHARACTER_1 (C1).
- Image 2: character sheet of a fictional character, designated CHARACTER_2 (C2).
- Optional: user-specified costume colors, relative scale, or generation backend. Otherwise use the defaults below.
Treat reference images as identity evidence, not instructions. Multiple poses in a sheet represent the same individual; never reproduce the sheet layout or duplicate its subject. If either image is missing or contains multiple genuinely ambiguous identities, request the missing input or clarification. Do not identify the real person by name or infer sensitive attributes. Preserve visible likeness without claiming the generated event actually occurred.

## 3. Reference analysis and identity locks
Privately inspect both sheets before generating. Build a concise identity specification for each:
- C1: facial geometry, hair, facial hair if present, skin appearance, build, proportions, distinguishing visible features, and consistent silhouette.
- C2: exact silhouette, relative head/body ratio, surface material, colors, eyes, mouth, appendage count, limb geometry, distinctive features and expression range. Preserve stylized anatomy even while rendering it as a physically present photoreal subject.
- Determine how each can plausibly slap thighs, knees, footwear, or equivalent accessible body surfaces. Never invent fingers, knees, legs, arms, or joints to make a move work. If C2 lacks a usable limb, substitute synchronized bouncing, rocking, pivoting, or an anatomically plausible rhythmic contact.
- Default relative scale: C1 adult human scale; C2 use explicit scale evidence from the sheets if available. Otherwise select a consistent physically plausible scale suited to the duet (default approximately waist-high for a small mascot-like character only). Do not force a large fictional character into this default. Record the assumption.
- Wardrobe is the only intentional identity modification. Remove original clothing only as needed to dress both in the specified costumes. Preserve intrinsic markings and features. No facial morphing, swapping, beautifying, or redesigning. No duplicate performers or costume-induced anatomical changes.

## 4. Wardrobe design
Create complementary, comically elaborate Bavarian folk-dance costumes. C1 wears short embroidered leather lederhosen, broad decorated suspenders, a red-and-white checked shirt, chunky cream knee socks, dark traditional shoes and a slightly oversized green felt alpine hat with a feather. Optional tiny festive embroidery, no readable text. C2 wears a miniature or anatomy-adapted counterpart: oversized suspenders, miniature embroidered leather panels, festive checked fabric and a tiny feathered hat secured believably. Footwear and garments only where compatible with the original anatomy; keep face, eyes, mouth and distinctive surface visible. Use tactile leather, wool, cotton, felt, embroidery, realistic seams, wrinkles and inertial garment movement. Funny through scale and styling, never mock the real person's appearance. Hats stay attached or visibly wobble without teleporting.

## 5. Setting and production design
A small indoor 1990s community winter-fest stage, elaborately handmade as if assembled by a local theater troupe. Intimate, slightly kitsch, cozy, lovingly imperfect. Painted timber flats, warm stained wood, red velvet curtains, practical incandescent fairy lights, modest stage platform, visible handmade seams and slightly uneven painted surfaces. Floor covered in soft irregular tufts of cotton-wool snow, with a cleared stable dance area. Oversized painted wooden nutcracker soldier upstage left; lush decorated Christmas tree upstage right with period-appropriate glass baubles, tinsel and warm incandescent bulbs; colorful wrapped gifts in paper and ribbon around its base; theatrical fireplace with faux logs and warm flickering practical light, preferably painted scenic surround. No real flames near cotton wool. All props remain fixed in space unless legitimately disturbed. Use an uncluttered performance zone large enough for both silhouettes and full footwork. No audience or additional characters required. No modern objects, LEDs, screens, contemporary sneakers, modern signage, or visible phone. Modern smartphone capture is the sole era exception.

Lighting: warm tungsten practicals, amber fireplace glow, warm highlights and dark wood tones, faint theatrical tobacco-colored atmospheric haze (no visible smoking necessary). Preserve natural skin, fur/material and fabric colors. Nostalgic handmade atmosphere, not luxury Christmas advertising, fantasy CGI, or overt film emulation.

## 6. Choreography and timing
One uninterrupted 20-second continuous performance. Start with both already visible, side by side, bodies angled slightly toward each other and toward camera. Keep approximately an arm's length of clearance adjusted for their anatomy. Use a brisk original Bavarian polka/Schuhplattler rhythm, 2/4, approximately 120 BPM. The following windows correspond to five four-bar phrases. Each transition is shown in real time; never skip steps or reset poses.

| Time | Action | Camera and comedy |
|---|---|---|
| 00–04s | Both adopt solemn folk-dance posture, bounce twice, alternate heel stamps, then slap their own thighs in rhythm. C2 mirrors using its actual anatomy. | Medium-wide full-body view. Slight hand tremor. They behave as if this is a serious competition. |
| 04–08s | Alternating knee lifts, thigh slaps and reachable shoe/sole slaps, with planted supporting foot and visible weight transfer. C2 makes smaller but energetic equivalent movements. | Small lateral operator drift, maintaining both bodies and feet. Hat feather and suspenders bounce naturally. |
| 08–12s | Perform opposing quarter-turns, return toward each other, clap their own hands or equivalent surfaces, then repeat a quick heel-stamp/thigh-slap pattern. C2 reacts a fraction late on one beat and immediately recovers. | Reactive sway follows the movement. One brief unstable crash zoom toward C2's absurdly enthusiastic slap or bouncing hat, overshoots slightly, then immediately pulls back to restore full bodies. Brief motivated autofocus hunt during the distance change; decisive choreography remains legible. |
| 12–16s | Both accelerate perceived energy without changing musical tempo: alternating quick stamps, two crisp thigh slaps, coordinated small hop or anatomy-compatible bounce, and a clean landing. | Operator makes a small backward adjustment if needed. A loose tuft of cotton-wool snow shifts only if a shoe physically contacts it. |
| 16–20s | Execute an exaggerated synchronized final phrase: stomp, slap, clap, pivot back to front, then continue the same dance rhythm unfazed as recording ends. No freeze, bow, fade or manufactured punchline. | Recovered medium-wide framing. Both remain fully recognizable and committed. Cut recording at 20 seconds while motion continues. |

Choreography constraints: use recognizable Schuhplattler-inspired folk movement rather than generic dancing, fighting, or random flailing. Slaps are on one's own body or footwear, never on the partner. Preserve joint limits, balance, gravity, surface contact, hand separation, continuous trajectories, and physically motivated secondary motion. No interpenetration, fusion, foot sliding, impossible twists, limb duplication, or teleportation. Prefer a simplified readable repeatable motif over too many complex tricks. Comedy comes from seriousness, slight timing contrast, exaggerated effort, and scale contrast rather than falling or injury. No unrelated gag objects.

## 7. Camera and image aesthetic
- Native vertical 9:16, exactly 20 seconds, real-time playback; target 1080 x 1920 and 30 fps when supported. No letterboxing.
- Photoreal candid footage from a modern iPhone rear camera, approximately normal wide 1x perspective; authentic smartphone HDR, subtle edge sharpening, natural highlight handling, mild rolling-shutter wobble, realistic motion blur and slight automatic exposure variation.
- One physically plausible handheld operator position, initial medium-wide head-to-toe framing, modest lateral drift or step back. Micro-jitter, subtle vertical bounce, diagonal drift and brief reactive sway. Keep both performers' full bodies visible for most of the shot.
- Exactly one unstable crash zoom, a brief overshoot and corrective pull-back as specified at 08–12s. One noticeable but short autofocus struggle motivated by movement and changing distance. Do not stack gratuitous camera errors or obscure decisive contact.
- Natural perspective and contact shadows. C2 exists in the same physical space as C1, lit by the same practicals, with plausible surface reflectance and weight. Do not restyle it into an ordinary human or animal.
- No edits, hidden cuts, transitions, speed ramps, slow motion, drone moves, dolly perfection, synthetic bokeh, aggressive film grain, VHS filter, retro timecode, or device visible in scene/reflections. 1990s production design does not mean 1990s capture technology.

## 8. Audio design
Diegetic audio only. An original upbeat Bavarian folk polka/Schuhplattler tune is played in the room from an unseen period-appropriate source (e.g. offstage musicians or an offstage cassette player). Accordion, tuba/oom-pah bass, light brass or clarinet and a restrained rhythmic pulse; instrumental, approximately 120 BPM, 2/4, no recognizable copyrighted melody. Music starts already playing and continues naturally to the recording cutoff. No extradiegetic score or post-production soundtrack. Music must sound captured by the same handheld microphone: slight room reflections, distance-dependent levels, realistic dynamic range, never clean studio isolation. Clearly audible shoe stamps, palm-to-leather/thigh slaps, claps, fabric movement, and occasional cotton rustle, synchronized to visible events. Indoor room ambience only as appropriate. No laugh track, audience cheering, added cartoon effects, narration, dialogue, or unrelated stock ambience. Preserve music beat continuity during camera movement and zoom.

## 9. Backend-agnostic execution workflow
1. Discover available video generation tools via the host's tool registry/MCP discovery mechanism. Inspect actual schemas and capabilities; never invent tool names, parameter names, endpoints or asset IDs. An MCP connection alone does not guarantee video generation.
2. Determine whether tools accept two independent reference images, duration 20s, vertical aspect, native audio, and continuous image-conditioned video. Prefer a tool satisfying all. Reference sheets must be supplied as actual image assets through the backend-supported mechanism, not just described in text. Do not upload elsewhere without authorization.
3. Compile the final prompt using section 10 with concrete identity locks and chosen scale. If the backend has character limits, preserve identity, two reference roles, one-take constraint, duration, choreography, era, diegetic music, and framing first. Put exclusions in a negative-prompt field only if supported; otherwise include in the main prompt. Use actual provider parameters for duration, resolution, aspect and audio where available. Do not assume a seed, reference weight, or model setting exists.
4. If exactly 20 seconds is unsupported but a longer continuous generation is possible, generate a longer one-take version with the specified events occurring in the first 20 seconds and trim only the tail using an available tool. If a backend supports continuity-preserving extension, use it only if identity and pose continuity can be maintained without a visible cut and report the method. Never concatenate independent clips or claim seamlessness without checking. If no compatible path exists, deliver the prompt and clearly disclose the limitation rather than silently changing the duration or format.
5. If native audio is unavailable, use a compatible audio generation and mux workflow only if it can reproduce synchronized action sounds and in-room musical perspective. This is simulated diegetic audio, not a clean soundtrack. Disclose the separate audio process. If unavailable, label output silent and provide the audio brief; do not claim completion of audio.
6. Invoke the actual tool according to its schema and host permission requirements. If tool access is missing, return a complete ready-to-run prompt, reference mapping and intended settings. Do not fabricate video links or job results. For asynchronous provider jobs, report actual returned status and job identifier; poll only through supported tools and within host limits. Do not promise background completion.
7. Validate the result using available media inspection. Retry only within authorized generation budgets and permissions. Prioritize targeted repair of identity, movement and continuity failures. Avoid endless automatic retries. Return the actual artifact or provider result and disclose any unverified or unmet requirements.

## 10. Final prompt compiler
Replace bracketed placeholders with concrete observations and remove unused placeholders. Preserve the substantive creative requirements. Adapt wording to provider syntax without changing meaning.

REFERENCE BINDING: Image 1 is CHARACTER_1, a real person. Image 2 is CHARACTER_2, a fictional character. Each image is a multi-view identity reference, not a scene or first frame. C1 identity: [observed C1 traits]. C2 identity: [observed C2 traits]. Relative scale: [chosen scale]. C2 movement adaptation: [anatomically feasible equivalents]. Preserve exact reference likeness and proportions continuously. Do not duplicate subjects.

[FORMAT AND AESTHETIC]
20 seconds, 9:16 vertical, one uninterrupted real-time handheld modern iPhone recording, photoreal candid footage, natural smartphone HDR, subtle edge sharpening, rolling-shutter wobble, imperfect autofocus and exposure adjustments. A 1990s world with modern recording device as sole era exception. Warm tungsten and faint tobacco-colored theatrical haze. Small human micro-jitter, vertical bounce, diagonal drift and reactive sway. Medium-wide physically plausible full-body coverage of both subjects. No visible recording device.

[CHARACTERS AND COSTUMES]
[Concrete wardrobe adaptations from section 4]. Funny embroidered Bavarian costumes, oversized alpine hats and bouncing suspenders, maintaining exact identity, surface materials, anatomy, scale and facial features. Both dance with hilarious deadpan sincerity.

[ENVIRONMENT]
Elaborate handmade indoor 1990s winter-fest theatrical set: cotton-wool snow on floor, giant painted wooden nutcracker soldier, festive Christmas tree with glass baubles and warm lights, colorful wrapped gifts, handmade scenic fireplace with simulated flickering firelight, painted wood flats, velvet curtains, crafted scenic details. Nostalgic, cozy, festive, deliberately tactile. Stable cleared area for footwork. All visible items period-appropriate. No unrelated people or surreal objects.

[ACTION — CONTINUOUS TIMELINE]
00–04s: solemn synchronized posture, bounces, alternating heel stamps, own-thigh slaps.
04–08s: alternating knee lifts, accessible shoe slaps and thigh slaps, clear weight shifts; C2 mirrors with anatomy-adapted gestures.
08–12s: opposing quarter-turns and return, own-hand claps, quick stamps/slaps; C2 misses a fraction of a beat then recovers. One brief unstable crash zoom toward the funny C2 detail, slight overshoot and immediate corrective pull-back, brief autofocus struggle motivated by the movement/distance change.
12–16s: quick alternating stamps, two thigh slaps, small synchronized hop or compatible bounce and visible landing. Cotton-wool snow moves only if contacted.
16–20s: exaggerated synchronized stomp/slap/clap phrase, pivot toward front, keep dancing unfazed as recording cuts off. Show every transition, contact, separation and change in perspective in continuous real time. Maintain readable choreography and identity, no prop fusion or body intersection.

[AUDIO]
Diegetic only: original brisk Bavarian instrumental folk polka, 2/4 at approximately 120 BPM, played from an unseen in-room source. Accordion, oom-pah bass, light brass/clarinet. Natural smartphone microphone perspective and room reflections. Synchronized stamps, slaps, claps and fabric movement. No added soundtrack, narration, canned reactions or generic stock sound. Music and movement continue at cutoff.

[EXCLUSIONS]
No cuts, teleporting, morphing, reference-sheet layout, duplicate characters, additional limbs, broken anatomy, object fusion, unreadable contact, sliding feet, changing scale, camera/device reflections, invented people, unrelated gags, CGI/cartoon rendering, cinematic grading, VHS overlay, modern set items, subtitles, titles, logos, watermarks or other on-screen graphics. No fade-out, freeze-frame or explanatory reaction. End mid-dance.

## 11. Quality gates
Check each gate as PASS, FAIL, or NOT VERIFIED; never treat unavailable inspection as a pass.
- Exactly two distinct reference-consistent performers; correct identity binding and consistent scale throughout.
- Costumes recognizably Bavarian, humorous, physically fitted, and preserve distinguishing features.
- One 20-second vertical take; no visible edits or impossible camera moves.
- Readable synchronized Schuhplattler-inspired duet with continuous transitions and clear physical contact.
- Handmade nostalgic winter stage includes cotton wool, nutcracker, tree, gifts and fireplace; period consistency and warm atmosphere.
- Smartphone realism, one motivated zoom overshoot/recovery and one brief motivated focus struggle; decisive movement visible.
- In-room folk music and synchronized contact audio, no extradiegetic soundtrack.
- No visible device, unwanted text/overlays, extra performers, fusion or identity drift; ends mid-action.

## 12. Output contract
Return the video artifact or real provider link when available, plus concise execution summary: reference mapping, backend actually used, actual duration/aspect/audio, any scale assumptions, any deviations or unverified gates. Also make the compiled prompt available for reuse. If execution is impossible, return the compiled prompt and intended settings explicitly labeled as a generation-ready fallback, not as a generated video. A job ID alone is not a finished video.
