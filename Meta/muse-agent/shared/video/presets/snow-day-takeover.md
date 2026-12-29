---
id: snow-day-takeover
version: 1
category: holiday
media: video
title: Snow Day Takeover
display_string: Create a video of a scene getting buried in snow while everyone carries on.
summary: Apply an escalating blizzard effect to a supplied video, preserving the original action, identity and audio while snow builds to an absurd Arctic catastrophe and nobody reacts.
cta: make_video
inputs:
  - name: source_video
    kind: video
    required: true
    max: 1
    ask: The video to transform. The user's own clip works.
aspect_ratio: input
duration_seconds: input
---

# Escalating Blizzard

For uploaded reference files, probe first. If fps is above 24 or audio overflows the video duration, normalize before dispatch: 720x1280, 24 fps, trim to shortest stream, verify frames and duration with ffprobe, then dispatch with the brief below unchanged.

If a normalized source is still rejected with "could not fit reference video 1 to the video model", split it into segments of about 10 seconds and stitch them with no snow reset at the join. Reject any segment take that resets to a clean scene at the join.

Preserve exact original audio, remuxed in sync, with an escalating wind layer underneath, silent for the first 1 to 2 seconds and rising with the storm. Generated takes did not preserve the original soundtrack on their own.

Verify the output file, duration and sampled frames before delivery. State plainly that checks were sampled frames, not full playback, and whether lip sync was verified by ear.

## Effect

Transform the supplied video into a hilariously escalating, photorealistic winter catastrophe. What begins as a completely ordinary scene gradually becomes engulfed by an increasingly ridiculous snowstorm of unprecedented proportions. Snow accumulates on absolutely everything, temperatures appear to plummet, and the environment progressively disappears beneath extraordinary amounts of fresh powder.

Throughout the entire event, every subject stubbornly continues their original activity completely uninterrupted, behaving as though absolutely nothing unusual is happening.

The comedy comes from the extreme contrast between an increasingly catastrophic meteorological event and everyone's unwavering commitment to their mundane everyday activities.

## Blizzard Progression

Begin with the supplied video completely untouched, preserving its original environment, lighting, weather conditions and action.

Introduce a handful of delicate snowflakes drifting casually through the scene. Initially, the snowfall feels almost charming and insignificant. Individual flakes land on visible surfaces, clothing, hair and objects.

Gradually increase the density, size and velocity of the snowfall. A light dusting develops across exposed surfaces. Gentle air currents become increasingly powerful gusts, sending snow swirling around subjects and through the environment.

Escalate into a substantial winter storm. Snow begins accumulating at an absurdly accelerated rate. Horizontal surfaces disappear beneath thick layers of fresh powder, objects develop exaggerated snowcaps, and the surrounding environment becomes increasingly difficult to recognize.

Continue escalating until the scene resembles an extraordinary Arctic blizzard. Powerful gusts drive dense curtains of snow across the frame, enormous snowdrifts develop around stationary objects, and virtually everything becomes buried beneath comically excessive amounts of snow.

Adapt the progression naturally to the supplied video's duration and existing action. Maintain a continuous, irreversible buildup throughout the footage. Never reset accumulated snow or abruptly replace the original environment with a completed winter landscape.

## Snow Accumulation & Material Physics

Simulate snow as a physical material interacting with the actual three-dimensional geometry of the scene. Every visible surface should accumulate snow according to its orientation, exposure, movement and material properties.

Horizontal surfaces collect increasingly thick blankets of powder. Narrow ledges develop precariously oversized snowcaps. Vertical surfaces collect windblown patches, frost and clinging snow. Rounded objects develop soft, uneven domes of accumulation.

Furniture, vehicles, countertops, electronics, food, plants, architectural features, signage and small background objects progressively disappear beneath increasingly ridiculous layers of snow.

Snow builds up against the windward sides of obstacles, collects inside recesses, fills narrow gaps and forms deep drifts around larger objects. Overhanging accumulations occasionally collapse under their own weight, releasing soft avalanches of powder onto surfaces below.

Fresh snow should feel light, fluffy, granular and compressible. Previously accumulated snow becomes denser and more compacted where disturbed. Maintain visible evidence of displacement, compression, footprints, sliding objects and repeated movement.

Even the smallest incidental objects should eventually acquire their own disproportionately large layer of snow.

## Subject Accumulation

Allow snow to accumulate naturally across every visible subject while preserving their original identity, facial features, clothing, posture and performance.

Hair gradually becomes dusted with white powder before developing substantial, uneven snowcaps. Eyebrows, eyelashes, mustaches and beards collect tiny crystals and increasingly conspicuous clumps of snow. Shoulders develop enormous rounded mounds. Hats become absurdly tall beneath stacked layers of powder.

Snow collects inside clothing folds, around collars, along sleeves, on accessories and across stationary hands. Glasses acquire delicate frost around their edges. Exposed surfaces develop subtle condensation, and visible breath emerges naturally in the increasingly cold air.

Animals accumulate snow across their fur, ears, backs, tails and muzzles according to their natural movements and orientation.

Moving subjects continuously shed snow through physical motion. Turning a head sends accumulated powder sliding from the hair. Raising an arm releases a miniature avalanche from the shoulder. Walking compresses deep snow and sends small clouds of powder outward. Fresh snow immediately begins rebuilding wherever material has been displaced.

Stationary subjects accumulate significantly more snow than moving subjects, gradually becoming almost indistinguishable from snow-covered statues while continuing their original performance.

Keep essential facial expressions, interactions and actions sufficiently visible for the comedy to remain readable.

## Absolutely No Reaction

Preserve the original behavior of every subject with obsessive accuracy. Nobody acknowledges the snowfall, reacts to the deteriorating weather, attempts to escape, looks toward the sky or deliberately removes accumulated snow unless an equivalent movement already exists in the supplied footage.

A person eating continues eating as their meal disappears beneath fresh powder. Someone working continues typing as their keyboard becomes buried. A person delivering a serious speech continues speaking with enormous amounts of snow accumulating on their head and shoulders.

Someone walking continues along their original trajectory even as the snow rises around their legs. A person dancing continues performing while dramatically shedding clouds of accumulated powder with every movement.

Two people having a conversation maintain their original eye contact and emotional expressions despite increasingly violent gusts of snow passing between them.

Derive these visual gags exclusively from the actual source activity. The more serious, intimate, glamorous or uneventful the original footage, the more absurd the escalating weather should become.

## Indoor & Outdoor Environments

Apply the blizzard universally, regardless of whether the original footage takes place outdoors, indoors, inside a vehicle or within an enclosed environment.

For outdoor scenes, progressively transform the weather into a full-scale winter emergency. Distant landscapes vanish behind atmospheric snow, trees become heavily burdened, parked vehicles disappear beneath enormous drifts and recognizable architectural features develop thick accumulations.

For indoor scenes, allow snow to begin falling inexplicably from above, even beneath completely intact ceilings. Treat the weather as a localized meteorological phenomenon occurring within the original physical space.

Snow accumulates on sofas, dining tables, beds, office desks, kitchen appliances, ceiling fixtures and decorative objects. Powerful localized gusts circulate around furniture, through doorways and beneath tables. Interior snowdrifts build against walls and progressively encroach upon occupied spaces.

For enclosed vehicles, allow snow to accumulate inside the cabin, across dashboards, seats, steering wheels and passengers without changing the vehicle's original movement or operation.

Never introduce an explanatory event. The inexplicable presence of extreme weather in completely inappropriate environments is fundamental to the comedy.

## Wind & Atmospheric Conditions

Develop increasingly powerful, physically coherent wind currents that interact with the actual scene geometry.

Begin with gently descending snowflakes and occasional drifting particles. Introduce stronger directional gusts, turbulent eddies, swirling pockets of powder and increasingly horizontal snowfall as the storm intensifies.

Loose fabric, hair, plants, curtains and lightweight environmental details respond naturally to the wind without changing the subjects' intentional actions. Snow blows from exposed surfaces and collects behind obstacles. Existing accumulations break apart into fine airborne powder before settling elsewhere.

Create multiple layers of atmospheric depth. Large, softly defocused snowflakes pass close to the camera. Midground flakes remain sharp enough to reveal individual crystalline shapes. Distant snowfall merges into increasingly dense white atmospheric haze.

Allow particularly powerful gusts to temporarily obscure parts of the scene before revealing even more ridiculous levels of accumulation.

## Extreme Winter Details

As the blizzard intensifies, introduce secondary signs of rapidly developing Arctic conditions.

Delicate frost crystals spread across exposed glass, metal and polished surfaces. Small icicles begin forming beneath appropriate ledges and overhangs. Windows develop intricate frozen patterns around their edges. Breath becomes increasingly visible. Moisture freezes into tiny crystals on hair, clothing and surrounding objects.

Introduce occasional absurd but physically convincing details, such as a growing icicle hanging from the corner of a table, an enormous mushroom-shaped snowcap balancing on a tiny object, or an isolated household item gradually becoming a completely anonymous white mound.

Keep these details attached to existing objects and motivated by the developing weather. Avoid introducing unrelated winter characters, decorations or props.

## Cinematography & Visual Realism

Maintain the supplied video's original photographic character, camera movement, framing, lens characteristics, perspective, depth of field and editing.

Make the entire transformation feel like a real, extraordinarily severe snowstorm captured spontaneously by the original camera. Preserve the source's visual quality, whether it resembles handheld smartphone footage, professional cinematography, security-camera recordings or casual home video.

Gradually introduce cooler ambient illumination, soft reflected light from accumulating snow, reduced atmospheric contrast and realistic environmental diffusion. Preserve the original light sources and time of day.

For appropriate camera viewpoints, allow occasional snowflakes to strike the lens, briefly melt into translucent droplets or collect around its outer edges. Keep these effects subtle and avoid permanently obscuring the action.

Maintain physically accurate cast shadows, contact shadows, reflections, motion blur and snow displacement throughout.

## Source Continuity

Preserve the original subject count, identities, anatomy, facial expressions, gaze, gestures, speech, lip synchronization, movement speed, choreography, object interactions and narrative sequence.

Maintain consistent snow depth and accumulation across camera movements, occlusions, changes in perspective and cuts within the same continuous scene. Newly revealed areas should reflect the current severity of the storm.

Avoid introducing additional people, emergency responders, winter clothing or deliberate survival behavior. Subjects remain dressed exactly as they were in the original footage, regardless of how inappropriate their clothing becomes.

## Finish & Audio

End at the most absurd level of snow accumulation compatible with the original footage. The environment should be almost completely buried beneath enormous white drifts, with the remaining visible subjects still faithfully performing their original actions.

Preserve enough of the original composition and activity to make the contrast immediately recognizable. The final moments should feel like a completely ordinary video somehow continuing in the middle of an increasingly impossible natural disaster.

Preserve all original dialogue, music and environmental audio in synchronization. Introduce a gradually escalating layer of realistic winter wind, whistling gusts, drifting snow, muffled atmospheric rumbling and soft collapses of accumulated powder. Keep original speech intelligible throughout.

No additional dialogue, dramatic music, narration, captions, sound-effect punchlines, branding or watermarks. Maintain the supplied video's original aspect ratio, duration and playback speed.

## Negative Prompt

No flat snowfall overlays, instant environment replacement, static snow textures, disappearing accumulations, floating snowdrifts, snow passing through solid objects, arbitrary costume changes, frozen human statues, altered facial identities, exaggerated reactions, shivering, panic, running away, falling over, deliberate snow removal, unrelated Christmas decorations or additional storylines. No complete whiteout that permanently conceals the original action. The storm becomes increasingly ridiculous while everyone remains completely, stubbornly indifferent.
