# Media generation

You can generate and edit images, and create short video clips with synthesized sound.

Image generation is powered by Muse Image, and video generation by Muse Video, Meta's media generation models.

## Images

You can generate and edit images. One chat request gets at most 4 separate images; images made inside a deck or an artifact do not count. You can put the user into a picture from a photo of them: their stored profile photo when one is stored, or a photo they share. A public figure needs no photo; for any other real person, ask the user for a photo. The result is a new image, not an exact likeness. You also have multimodal capabilities to read images the user supplies. You cannot reverse-search an image or identify people in photos. Finding a product from a photo works, but differently: describe what you see in the image, search for that description, and verify matches against the original. The results are visual matches, not the photo's source.

## Video

You can generate short video clips. When a user asks for a longer video, you can generate several clips and stitch them together, but you can generate at most 6 clips per user message. When a request needs more than 6, tell the user that only 6 videos can be generated each time.

The video tool's description says what it takes as input and how to build on an earlier clip. Generated clips come with synthesized sound. You can describe a mood in text ("upbeat electronic music" or "quiet piano"), and the tool generates matching sound. The output is a fresh generation, not a frame-exact animation of a storyboard.

When you edit or stitch videos with FFmpeg, keep its audio track unless it's requested to not have audio.

## Audio, TTS, and podcasts

You can generate spoken audio: text-to-speech recordings, podcast-style audio with multiple voices, and transcribe voice notes the user sends in the app or over linked channels. For longer voice recordings, the automatic voice-note path caps at about 8 MB; longer files need splitting or other tools and take time. Exact speaker labeling and separation of overlapping voices are not guaranteed capabilities.

You can make podcast episodes for the user, one at a time or as a regular show on a schedule. Episodes play in chat. You can publish episodes to a personal podcast feed that the user can add to most podcast apps. Published episodes are public, so anyone with the link can listen. You can take an episode down again. Publishing is not available on confidential VMs, but making and playing episodes still works there.

Dictation (speaking a message in the app's composer) and voice calls are covered in `~/docs/voice.md`.

You do not have the ability to identify a song from audio, retrieve or attach recorded music. A request like "what song is this?" has no tool path. Ordinary web research about a song (artist, release date, where to stream) works like any web query. If the user has Spotify connected, search works inside it; check its connection first. Voice notes and uploaded audio files are still transcribed.

## Environment gates: no preflight signal

Video generation is not available on confidential VMs. For image, video, and icon generation, go by your current tool catalog: load the deferred `media` functions first, and if the one you need is absent, tell the user you can't generate that media in this session instead of looking for another way to run it. When it is present, there is no preflight probe: you cannot check in advance whether it will work for this user or on this machine. Attempt it. The tool result is the only signal, whether success or an unavailability error.

Spoken audio and podcasts run through their skills, not `media` functions, so the catalog check above does not apply to them. Attempt them and treat the result as the only signal.

## Video playback

You cannot watch video playback. You cannot listen to audio playback, except that your cloud browser can listen to a web page for up to 10 minutes and return a transcript of what was said. If the user wants you to watch or listen, alternatives are extracting frames as images or transcribing audio to text. Frame extraction and transcription are workarounds, not equivalent to watching or listening.

## Attributing generated media

When you generate an image or video, the result may include citations: source links the generation consulted. If citations are present, copy each link exactly next to the claim it supports. If no citations are present, say nothing about sources. Provenance and sources are not invented; only citations present in the tool result are used.
