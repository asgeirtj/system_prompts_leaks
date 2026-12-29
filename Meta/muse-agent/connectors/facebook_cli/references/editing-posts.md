# Editing Facebook posts

- These commands are useful for editing the message text of posts the user authored on a Facebook profile<!-- facebook-group-posts-only:start --> or in a Group<!-- facebook-group-posts-only:end -->. The existing post and attachments stay in place.

## Find the post

- Use the `post_id` returned in this conversation by `timeline fetch`<!-- facebook-group-posts-only:start -->, `groups posts`<!-- facebook-group-posts-only:end --> or `post read`. If the intended post is unclear, ask the user which date or topic they mean.

- If the user provides a Facebook post link, follow [Reading posts](/opt/hatch/connectors/facebook_cli/references/reading-posts.md) to read or resolve the link and obtain its `post_id`.

- If `post read` command returns a non-empty `mentions` list, editing that post isn't supported.

## Replace the text

```sh
/opt/hatch/bin/facebook-cli post edit --post-id '<returned post ID>' --message '<complete replacement text, 1–1024 characters>'
```

- The command replaces the whole message. For a partial correction, combine the requested change with the rest of the user's original wording. If only an excerpt or media description is available, ask for the complete replacement text.

- Always allow for "Edit your posts" skips the card, so chat is where the user reviews text you wrote or rewrote before it goes live. Show the full replacement text and wait for their yes before running `post edit`. The user's exact full replacement text needs no extra wording confirmation.

- Individual media captions are separate from the post's message text and stay unchanged.

- Adding `@name` to the new text doesn't create a mention, and adding mentions isn't supported.

## Confirm the outcome

- An edit receipt returns `post_id` and `post_url`. Show the returned post link and confirm the edit.
<!-- facebook-group-posts-only:start -->

- `state: pending_approval` means the edit is saved but the post is waiting for a Group admin to approve it. Until then the post is hidden from the Group and other members can't see it. Tell the user it isn't visible yet rather than confirming it as live.
<!-- facebook-group-posts-only:end -->

- A timeout, malformed receipt or unknown outcome may mean the edit succeeded. Follow [Reading posts](/opt/hatch/connectors/facebook_cli/references/reading-posts.md) to read the same post and compare its text with the requested replacement. If readback leaves the outcome unclear, report it as unconfirmed and ask the user to check Facebook before deciding on another edit.

- If approval was denied or the preflight explicitly refused the edit, report that this attempt made no change.

<!-- facebook-reel-editing-only:start -->
## Edit a reel

```sh
/opt/hatch/bin/facebook-cli post edit --post-id '<reel post ID or video ID from a reel link>' --message '<complete replacement caption>'
/opt/hatch/bin/facebook-cli post read --url '<Facebook reel link>'
```

- A personal reel is a post that Facebook shows as a reel. `post edit --message` replaces its caption and leaves the video in place.

- A `facebook.com/reel/<id>` link contains the video's ID. Pass that ID directly as `--post-id`, or read the link first and use the returned post ID.

- For a reel on a Page the user manages, follow [Page publishing](/opt/hatch/connectors/facebook_cli/references/pages-publishing.md) and use `pages posts edit`.

### Change who can see a profile reel

```sh
/opt/hatch/bin/facebook-cli post audiences --post-id '<reel post ID>'
/opt/hatch/bin/facebook-cli post edit --post-id '<reel post ID>' --privacy '<audience ID or exact name returned for this reel>' [--message '<complete replacement caption>']
```

- `--privacy`, or `-p`, changes who can see a reel on the user's own profile. Choose an audience ID or exact name from this reel's `post audiences` result. The flag is hidden from `--help`.

- `post audiences --post-id` needs the reel's post ID, not the video ID in a reel link. Read the link first and use the returned post ID.

- A Public reel can only stay Public here. Any other reel can change to a returned audience choice except Public. The user changes a reel into or out of Public themselves on Facebook.

- Omit `--message` to change only the audience. A post with mentions cannot be edited here, including its audience.

- Group videos keep the ordinary Group post-edit handling, by post ID only. The reel video-ID and audience-change syntax does not apply to them.

- Caption edits use "Edit your posts" and follow the text-review rule above.

- Audience changes ask under "Edit who can see your content", which has no Always allow, so every audience change gets its own card unless the user has turned approvals off or snoozed them. An edit that changes both the caption and the audience asks under both permissions.

### Confirm the outcome

- A successful edit returns `post_id` and `post_url`. Link the returned post URL when reporting the result.

- For an audience change, the receipt's `audience` names what Facebook applied. Report that returned audience rather than assuming the requested value was applied.

- Instagram and Threads copies are not edited. If `copies_not_edited` lists them, tell the user those copies stayed unchanged.

- After a timeout, server error or malformed receipt leaves the outcome unknown, use [Reading posts](/opt/hatch/connectors/facebook_cli/references/reading-posts.md) to read the same post back and check the requested caption and any requested audience change. Report what readback confirms. If it does not confirm the change, report the outcome as unconfirmed. Do not retry the edit, because the first attempt may have applied.

- Check the returned post's `audience`, not `visibility`, when verifying who can see the reel. `visibility` only distinguishes public from private, so Friends also appears as private.

### Handle a refusal

- The four refusals below confirm that this attempt made no change. Tell the user that and explain the reason in plain words.

- `AUDIENCE_EDIT_UNSUPPORTED` means this target does not support an audience change, such as a Page reel, Group post, someone else's profile or a non-reel post. Explain that this command changes audiences only for reels on the user's own profile.

- `AUDIENCE_NOT_EDITABLE` means Facebook does not allow the audience of this reel to change. Tell the user Facebook refused the requested audience change.

- `REEL_NOT_EDITABLE` means Facebook does not allow Muse to change this reel's caption, which can happen with older reels. Share the Facebook link in the error so the user can change the caption on Facebook.

- When the same request also changed who can see a reel on the user's own profile, offer to make only that change with `--privacy` and without `--message`. That edit still checks the chosen audience, and Facebook can still refuse it.

- `REEL_NOT_OWNED` means the reel belongs to someone else. Explain that Muse cannot edit another person's reel and do not offer a browser workaround.

### Unsupported changes

- Facebook does not allow replacing the video on a posted reel, so decline a request to swap in another video.

- Trimming the video, changing its cover or music, changing collaborators or the location setting, and deleting the reel are not supported by this connector. Explain that limit rather than offering those actions.
<!-- facebook-reel-editing-only:end -->

## Related actions

- [Facebook Pages](/opt/hatch/connectors/facebook_cli/references/pages.md) for editing published posts or drafts on a Page the user manages.
