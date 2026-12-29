# Describing the Source for a Remake

Use this to write the timed description of a clip's source span that goes into the remake prompt. The video model follows the motion clip, and it reads actions, gestures and timing from words as well. A concrete, timed description of what happens keeps the performance on track; a vague one lets it drift.

## What to look at first

- Open the span at full size, not as a contact sheet. Step through it at least every 0.5 seconds, and every frame around fast moves, gestures and expressions.
- Find every cut and every change in what the replaced person does: a new move, a turn, a gesture, a look, a change of expression, the start or end of a line or lyric.
- Note what the other people do and what the camera does in each moment.
- Count all times from the start of the clip, not the start of the source.

## Rules for the words

- **Describe the action, not the original's look.** Call each replaced person by the name the remake prompt's Who changes part gives them: CHARACTER 1, CHARACTER 2 and so on. Don't mention their face, hair, beard, skin, build or outfit: what the model reads, it rebuilds. Describe each other person only by where they are in the frame and the clothing that tells them apart from everyone else in the shot.
- **Be physical and specific.** Name the body part, the side, the direction, the size and the speed, instead of a general word such as "gestures". Name who looks at whom and when.
- **Give every part of the description a time span holding one main action.** Cover the whole clip without gaps, in windows of about 2 to 4 seconds. Split a window wherever a move, a cut or a line of speech starts.
- **Give each action its start, its end and its speed.** Say where the body starts, what it does, and where it ends up, with a speed word, such as quickly, slowly or suddenly. The end of one window is the start of the next. Without speed words the model tends to freeze or soften the move.
- **Name common gestures by their common names,** such as thumbs up, heart hands, hands on hips, finger guns, shrug or facepalm: video models perform well-known gestures far more reliably than invented descriptions.
- **Use reliable camera words.** Static ("locked-off camera, no movement"), handheld sway, push in, pull back, pan, tilt, tracking and orbit are followed most reliably; zooms and crane moves less so. If the camera doesn't move, say so explicitly, or the model may add movement.
- **Add physical follow-through where it shows,** such as the new character's hair swinging after a head turn or a jacket lagging behind a spin.
- **Keep it to what happens.** No interpretation, no mood words in place of actions, nothing that isn't in the source.

## Template

Fill every brace and drop the sections that don't apply.

**[SHOTS]**
One line per shot in the clip:
`<start>–<end> s · <shot size>, <camera angle> · <camera movement> · <who is in frame and where>`
If the clip is one shot, write one line and add "No cuts: one continuous shot."

**[BEAT BY BEAT]**
One line per window, in order, covering the whole clip:
`<start>–<end> s — CHARACTER 1 <body and feet>, <arms and hands>, <head, face and gaze>. <Each other person's action>. <Camera move, if any>.`
Mark each cut where it happens: `<time> s — CUT to <shot from [SHOTS]>.`

**[SPEECH AND SINGING]**
One line per phrase CHARACTER 1 speaks, sings or lip-syncs, so the mouth can follow it:
`<start>–<end> s — CHARACTER 1 <says / sings / lip-syncs>: "<exact words>"`
If CHARACTER 1 says nothing, write "CHARACTER 1 doesn't speak in this clip."

**[CAMERA]**
`<device feel, such as handheld phone or locked-off tripod> · <steady parts and moving parts with times> · <zoom, focus or exposure events with times>`

**[CONTINUITY]**
For a clip that continues from the previous one: `Starts exactly where the previous clip ends: CHARACTER 1 <pose and position>, camera <framing>.` Otherwise leave this out.

**[NOT IN THE VIDEO]**
One line of what must not appear: `No cuts, people, props, text or camera moves beyond those described; no added gestures or expressions.` Adjust it to the clip.

**[ON-SCREEN TEXT]**
One line per caption, title, lyric or overlay, as the remake guide describes:
`<start>–<end> s: "<exact text>" (<position on screen>, <style>)`
If there is none, write "No on-screen text; add none."

## Check before you use it

- Every window has a time, one main action, a start and end position and a speed word, and the windows run from 0 to the end of the clip without gaps.
- Every cut in the clip appears in both [SHOTS] and [BEAT BY BEAT] at the same time.
- No word describes the original person's look.
- Open three frames at times you described and confirm the description matches them.
