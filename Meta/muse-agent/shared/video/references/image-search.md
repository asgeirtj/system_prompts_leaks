# Image Search for Video

Use this for a real person, product, character, or place the request names without a photo.

## Search for the right version

- If the user names a date, season, model year, or event, search for that version.
- If they don't, search for the current version. Add the current year from `date` to the query. For a person, search for what they're doing now, such as their current role, team, or company, not what they're best known for, even when the request describes them by an earlier role.

## Find reference photos

- Search and stage photos as /opt/muse/skills/image-search/SKILL.md says.
- Person: search for their latest public appearances, such as a keynote, talk, or interview, not for a portrait. Pick a sharp, front-facing photo, and a full-body photo if the video shows more than the face, so the face, build, and usual clothing match how the person looks now.
- If the user names a date, match how the person looked then.
- If the scene calls for a specific outfit, search for photos of them in that outfit instead of their everyday clothes.
- Object: find a clean product photo of the whole object on a plain background, and a side or three-quarter view if it turns in the video.
- Place: find a wide shot of the whole setting at the time of day the scene needs.
- Search with `--max-results 10` and compare titles, descriptions, and source pages. Prefer official, press, and retailer pages. Skip fan art, renders, collages, memes, and screenshots. When the date matters and a result doesn't show one, open its `page_url`.
- For a person, pick results whose title or description names them. Favor the more recent event or date.
- Reuse a photo from an earlier project only if a clip there rendered with it.
- Stage the best two or three. Keep a photo only if stage reports a short side of at least 1024 px and `muse.read` shows the subject filling most of the frame, in focus and unobstructed, with no watermark or overlaid text, in the version asked for.

## Ask about open choices

- If the scene might call for a different look than the subject's latest photos, and the request doesn't say which look to use, ask the user with `media.request_input` and list the options. For example, if a current athlete is placed in a game from years ago, ask whether they should look the way they do now or the way they did at that game.

## Use the photos

- Draw a new reference sheet from the chosen photos, including on a retry with new photos.
- If a sheet is refused, don't pass the source photos to a clip.
- Pass the photo, the reference sheet, and the same description of the subject to every clip.
- When the video recreates a real moment, use photos of that moment to plan the setting and composition, but describe the moment in the prompt rather than passing a photo that shows someone the request replaces.
- If no photo meets this bar, ask with `media.request_input`: let the user supply their own photo, or confirm that you may proceed without one.
