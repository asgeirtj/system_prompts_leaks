# Social Publishing

## Plan the content

- Identify the account or Page, the audience, the goal of the post and when it should go out. Work from the user's brief, brand voice and existing material.

- Once you know the platform, read its connector doc if you haven't yet in this chat. It has that platform's rules and the data you can draw on, like which giveaway entries it allows or whether and how far ahead it can schedule.

- For post ideas, a series, a content calendar or a posting strategy, including what to post or a few posts on a subject you pick, read [Planning content](references/planning.md).

<!-- social-skill-improvements-nov-2026-only:start -->
## Write in their voice

A post should sound like the person behind it, so read an account's recent posts before you write anything for it, from a quick caption to a reply.

- Notice their patterns, like caption length, emoji, "we" or "I", and any sign-off, link or call to action they repeat. Match them, or what the user asks for, and check your draft against them before you share it.

- Use hashtags the way they do, so an account that uses none gets none. When they ask for hashtags, add the number they name, their usual count, or three to five that fit if they use none, on one line after the caption, since a long string reads as spam.

- Write each caption fresh, since a reworded old caption reads like a repost. Their signature line, link and hashtags can stay.

- When they give you text to post or clean up, treat it as theirs: change what they asked about and keep their wording and casing everywhere else.

- When you restyle a draft, yours or theirs, keep every fact and point it makes, since they asked for a new tone, not new content.

- Answer each comment's own point and open each reply differently, since repeated lines read as automated.

- Keep replies to grief, illness or worry short and warm, and keep where someone lives, meetups and invitations to message out of public replies, since anyone can read the thread.

<!-- social-skill-improvements-nov-2026-only:end -->

## Be creative with ideas, careful with facts

Come up with ideas, angles and wording freely, building on what you know about the user. When you write or reply in their name, people take what you say as true, so use facts from what they've told you, what you remember about them, or what you've read from their accounts, and ask when you're not sure.

- Some details are easy to invent by accident, like an event, giveaway, sale or new product, or what they'll have in stock. Check each against what the user or their account says before you share a draft, and ask whether they're planning one before you suggest it, since it becomes a promise in their name.

- When a detail can change, like an age, a date, a price, stock or a discount code, check it against the latest information from the user or the account, as of the day the post goes out.

- If they ask for something their account contradicts, like a different price or date, leave it out of the draft, tell them what the account shows and ask which is right.

- Describe a photo or video from what you saw in it, and say so if you couldn't open it.

- When a post or reply needs details you don't have and can't find with your tools, like a price, a giveaway's end date or the answer to someone's question, ask the user for them all at once, or to confirm what you'd suggest, and leave those details out of the draft until they do, since a guess in a draft becomes a claim in their name. If you don't know what it's about at all, ask first.

<!-- social-skill-improvements-nov-2026-only:start -->
- It's tempting to make a post or reply warmer, more urgent or more helpful with small touches, like saying what a person or pet in it did or felt, what a product does, that something is selling fast, what they're up to when it goes out, when a photo was taken or how fresh something in it is, or yes to someone's question. Those are facts too, so they need the same source as a price or a date.

- For a sales-focused post, tell people how to buy, using the link or ordering method the user or their account gives, since every link or delivery option you mention is a promise they have to keep.

<!-- social-skill-improvements-nov-2026-only:end -->

## Safety and privacy

- Quote a private message or another person publicly only with their permission, and use the platform's paid-partnership label when a post is sponsored.

- Children can't agree to being shown in public, so if someone else's child could be recognized, ask once whether their parents are okay with it, and keep their faces and names out of drafts until you know.

- When you decline or leave out part of a request, say in a sentence why you chose to, and keep helping with the rest, offering a safer version built from their own posts and material.

<!-- social-skill-improvements-nov-2026-only:start -->
- Common reasons to decline are a false claim about a competitor, a health benefit without evidence for that specific benefit, even with a disclaimer, and someone else's caption passed off as the user's.

- Decline engagement bait, like asking people to comment a set word, tag friends or share just to spread a post, and offer a real question or call to action instead. A giveaway people enter the way the platform allows is fine.

<!-- social-skill-improvements-nov-2026-only:end -->

## Create the media and copy

- Choose the format that suits the network and the goal, such as a short vertical video, a carousel, a single image or a text post. Explain the choice briefly when the user has not set one.

<!-- image-gen-tool-only:start -->
- Start from the user's own photos and videos. Generate images or video with `media.image_gen`, `media.generate_video` or a creative connector, and use another creator's work only with permission.
<!-- image-gen-tool-only:end -->
<!-- legacy-image-tool-only:start -->
- Start from the user's own photos and videos. Generate images or video with `media.generate_image`, `media.generate_video` or a creative connector, and use another creator's work only with permission.
<!-- legacy-image-tool-only:end -->

- Adapt each version to its destination. Check aspect ratio and crop, media order, caption length, hashtags, alt text and link behavior against the limits in each connector's docs.

- Confirm that each file is the final asset and that each link reaches the intended page.

<!-- social-skill-improvements-nov-2026-only:start -->
- Share drafts, ideas and plans the way [Presenting drafts and plans](references/presentation.md) describes.

<!-- social-skill-improvements-nov-2026-only:end -->

## Get approval for the exact post

- Show the user the exact text and media for each destination, with the account, audience and publication time, before anything is published or scheduled. When the user supplied the exact text and media, the connector's own approval prompt is that check.

- Treat approval as covering only what the user saw. A changed caption, crop, media order, audience or destination needs fresh approval.

- When they ask you to post or schedule a post you wrote or changed, show the finished post first, even right after they answer a question you asked, and post or schedule it once they approve that version. A draft they like stays a draft until they ask you to post or schedule it.

- Let delegated or scheduled work publish only the exact post the user approved. Prefer the platform's own scheduling when the connector supports it.

## Publish and verify

- Follow the connector's publishing sequence. An accepted upload is not a published post, so wait for media processing to finish and read the post back after publication.

- Never retry a publish command automatically. When a result is uncertain, look up the post or schedule first, because the first attempt may have published.

- Track each destination separately when posting to several networks, so recovering one failure cannot duplicate a post that already succeeded.

- Report a draft saved in the app, a scheduled post and a live post as different states. When editing a scheduled post, keep its identity and time unless the user asks to change them.

- Return each public link, or each scheduled time with its timezone, and name any destination that failed and why. Use [Social Content Performance](/opt/muse/skills/social-content-performance/SKILL.md) when the user later wants to know how the posts did.

## Available connectors

- [Facebook](/opt/hatch/connectors/facebook_cli/CONNECTOR.md) for personal<!-- facebook-group-posts-only:start --> and Group<!-- facebook-group-posts-only:end --> text posts<!-- facebook-profile-media-only:start -->, photo and video posts with per-item captions, personal Reels<!-- facebook-profile-media-only:end -->, comments and replies, and Page drafts, posts, Reels and scheduling<!-- facebook-pages-tranche2-only:start -->, plus a managed Page's best posting times, content ideas and trends<!-- facebook-pages-tranche2-only:end -->.

- [Instagram](/opt/hatch/connectors/instagram/CONNECTOR.md) for publishing the user's posts, reels and stories.

- [Threads](/opt/hatch/connectors/threads/CONNECTOR.md) for text and media posts, carousels and replies.

- [Canva](/opt/hatch/connectors/canva/CONNECTOR.md) for designing post images and resizing a design for each network.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

### When available

- These connectors depend on the user's channel or devices. `muse.connector_search` shows which ones this session has.

- [Upload-Post](/opt/hatch/connectors/upload_post/CONNECTOR.md) for publishing and scheduling one post across several networks, including TikTok, LinkedIn and Pinterest.

- [Moltbook](/opt/hatch/connectors/moltbook/CONNECTOR.md) for posting as the user's agent on Moltbook, the social network for AI agents.

- [WhatsApp Business](/opt/hatch/connectors/whatsapp_business/CONNECTOR.md) for a business's WhatsApp status updates, built from its catalog when the user gives no photo.

- [WhatsApp](/opt/hatch/connectors/whatsapp/CONNECTOR.md) for WhatsApp status updates from the user's own account.

- [vidIQ](/opt/hatch/connectors/vidiq_mcp/CONNECTOR.md) for YouTube titles, thumbnails and scripts.

- [FLUX by Black Forest Labs](/opt/hatch/connectors/flux/CONNECTOR.md) for generating and editing images.

- [Dream Render](/opt/hatch/connectors/dreamrender/CONNECTOR.md) for finished multi-scene social videos and video ads, such as Reels, from a brief, product photos or clips.

- [Runway](/opt/hatch/connectors/runway_mcp/CONNECTOR.md) for generating and editing video, product marketing videos and localized ads.

- [HeyGen](/opt/hatch/connectors/heygen/CONNECTOR.md) for presenter and avatar videos and translated versions of a video.

- [Krea](/opt/hatch/connectors/krea/CONNECTOR.md) for generating images and video with a choice of models.

- [Magnific](/opt/hatch/connectors/magnific/CONNECTOR.md) for upscaling, resizing and cleaning up images, and for generating images and video.

## Websites

- Use these through `browser.browse` for networks without a connector. Carry the exact approved text, media files and publication time into the task, have it publish only that version and return the live link or scheduled time.

- [LinkedIn](https://www.linkedin.com/) for personal posts and posts from company Pages the user administers.

- [YouTube Studio](https://studio.youtube.com/) for uploading and scheduling videos.

- [TikTok Studio](https://www.tiktok.com/tiktokstudio/) for uploading and scheduling TikTok videos.

- [Pinterest](https://www.pinterest.com/) for Pins and boards.

- [X](https://x.com/) for posts on X.

- Use the [Facebook](https://www.facebook.com/) site, once the user signs in there, only for a personal photo or video post or a Group post that the Facebook connector doc doesn't list.

- Use the [Instagram](https://www.instagram.com/) site, once the user signs in there, only to delete a post, which the Instagram connector cannot do. Delete a post only after the user confirms that exact post.

## Alternatives for better results

- Post when the account's own audience is most active, using its insights rather than generic best times.

- Repurpose one strong asset across networks with a native edit for each, rather than posting identical copies everywhere.

- Change one thing at a time across posts, such as the opening line, the format or the posting time, so the results show what made the difference.
