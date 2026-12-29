# Video Presets

A Muse video preset is a ready-made plan for a short video. Each preset file defines the video, the inputs it needs, and how to make it. A duet makes a new video of the user and a character. An effect transforms a video or photo the user supplies.

## Presets

Duets:

- 90s Warehouse Rave (`/opt/muse/assets/video/presets/drop-it.md`): the user and a full-size character DJ a packed 1990s warehouse rave, filmed on a friend's phone, with a held "wait" before the drop. Matches a 1990s warehouse rave or DJ set, or "Drop it". Needs a photo of the user and a picture of the character.
- Bavarian Holiday Dance-Off (`/opt/muse/assets/video/presets/bavarian-winter-duet.md`): the user and a character perform a comedic Bavarian Schuhplattler duet on a handmade 1990s winter-fest stage. Matches a Schuhplattler, winter-fest or Bavarian dance duet. Needs a photo of the user and a picture of the character.
- Snow Globe Dance (`/opt/muse/assets/video/presets/snow-globe-toycore.md`): the user and a character hang toy keepsakes of things they did together on a toy Christmas tree, then their toy world is shaken like a snow globe and they dance under the falling snow. Matches a snow globe, Christmas tree decorating or holiday keepsake video. Needs a photo of the user and a picture of the character.
- Holiday Bobblehead Swap (`/opt/muse/assets/video/presets/christmas-morning-duet.md`): on a handmade Christmas morning set, the user and a character in matching pajamas swap bobbleheads of each other, then share panettone and hot cocoa. Matches a Christmas morning, gift exchange or bobblehead video. Needs a photo of the user and a picture of the character.

Effects:

- Holiday Ballet (`/opt/muse/assets/video/presets/holiday-ballet.md`): restages the user's video as a theatrical Christmas fantasy ballet, turning every move into ballet. Matches a holiday ballet or Nutcracker version of a clip. Needs the video.
- 90s VHS (`/opt/muse/assets/video/presets/90s-vhs.md`): turns the user's video into an early-1990s Christmas morning camcorder tape with a VHS timestamp. Matches a 1990s VHS, camcorder or Christmas home movie look. Needs the video.
- B-Roll and Bloopers (`/opt/muse/assets/video/presets/b-roll-and-bloopers.md`): turns the user's video into a behind-the-scenes blooper reel showing the crew and practical effects behind it. Matches a blooper reel, outtakes or behind-the-scenes version of a clip. Needs the video.
- Snow Day Takeover (`/opt/muse/assets/video/presets/snow-day-takeover.md`): snow builds in the user's video into an absurd blizzard while everyone carries on. Matches a blizzard or snow day version of a clip. Needs the video.
- North Pole Workshop (`/opt/muse/assets/video/presets/north-pole-workshop.md`): hundreds of tiny elves build, groom or style the main subject of the user's photo in a North Pole workshop, ending in a grand gift reveal. Matches an elves, Santa's workshop or gift reveal video of a photo. Needs the photo.

## Inputs

Check what the request and its files already give you, so one question covers everything that's missing.

- A photo of a person: a real photograph of that person, at least 1024 pixels on its shorter side. The user's profile picture works if it meets this.
- A character: if the user hasn't named one, suggest Muse's avatar. The user knows the avatar by its name, so call it that, or use a short description if it has no name. Use the avatar picture named in your brief. If there is none, or you don't know the avatar's name, ask for it with `media.request_input`.
- A video or photo for an effect: the user's own clip or photo from the request.
- Use only inputs from the request, its files or the user's answers, and ask for any that are missing.

## Steps

1. Ask one short question with `media.request_input` to settle the preset and any missing inputs:
   - Use the preset the request picks or matches: the preset id it carries, such as the `preset_id` of a `media_preset` attachment or a preset file's path (`/opt/muse/assets/video/presets/<id>.md`); the preset whose display string it is, apart from case and punctuation (`grep -H '^display_string:' /opt/muse/assets/video/presets/*.md` lists them); or the one preset it names or matches. Don't ask the user to confirm it or offer others. Ask only for missing inputs, and skip the question if nothing is missing.
   - If the user already confirmed a preset in an earlier answer, ask only for missing inputs. If nothing is missing, skip the question.
   - Otherwise, offer the presets that fit, each with what it makes, in the order `ls /opt/muse/assets/video/presets | shuf` gives. Offer an effect only when the user has the video or photo it transforms.
   - End the question with a choice to make something other than a preset, and keep that choice even when the question can't show every preset. If the user picks it, ask what video they want and make it without a preset.
2. Read the preset's file before the writing guidance in your prompt. Where they differ, follow the file, except for inputs, retries and the report, which this guide sets. The file sets the aspect ratio, length, clips, timing and sound unless the user asks otherwise.
3. For a duet, make the references the file asks for: a reference sheet for each subject it names, and an opening still if it calls for one. Check each against the supplied pictures. For an effect, prepare the supplied video or photo as the file says.
4. Set `preset_id` on each `media.generate_single_video` call to the preset's filename without `.md`. For a duet, render the clips in order. For each clip after the first, pass the previous clip in `previous_video`, along with the same references and the next part of the file's timing. For a video effect, pass the supplied video to `media.generate_single_video`, one call per video or per segment the file asks for. Write each call's prompt from the file's brief, keeping every part that applies to the clip, to fit the tool's prompt limit. Keep the source's aspect ratio, length and sound unless the file says otherwise. For a photo effect, render the clips in order as for a duet, with the photo as the reference.
5. Check each take against the file's quality gates. Don't retry a take that fails. Join the clips that pass.
6. Report to your parent the playable MP4 path, any take that failed and the gate it missed, and anything the user must decide. Leave out the checks that passed and your settings. End the report with the preset's file name, such as drop-it.md.
