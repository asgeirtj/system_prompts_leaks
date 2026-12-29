# Writing a comment or reply

- The `post comments` commands enable a user to reply to posts with a comment, or to directly reply to another comment on the post.

```sh
/opt/hatch/bin/facebook-cli post comments add --post-id '<post ID>' --text '<exact comment text>' [--parent-comment-id '<numeric comment ID from post comments read, for a reply>']
```

- To comment on a specific post, you'll need the right post ID. Read the post before commenting.

- If a user provides a share link, decode it first to read the original post.

- Before replying, read the comments to find the right parent comment ID.

- Comments and replies on the user's own posts ask by default, but skip the card when "Add comments on your posts" is set to Always allow. Comments and replies on other people's posts show the post link and exact text for approval every time.

- Always allow for "Add comments on your posts" skips the card on the user's own posts, so chat is where the user reviews a comment or reply you wrote before it goes live. Show the full text and the post it goes on, and wait for their yes before running `post comments add`. The user's exact comment text needs no extra wording confirmation.

- A successful receipt contains `comment_id` and `comment_url`. Return the `comment_url` as a clickable link. Never repeat the write to get a link, to verify success or to handle a later confirmation of the same request.

- If `post comments add` rejects the text or target, nothing was posted. Tell the user why and ask how they want to proceed, keeping their text and the command as they were.

<!-- facebook-group-join-only:start -->
- When a comment in a group fails because the user needs admin approval to participate, the user can request to participate with `groups join --request-to-participate`, as [Joining groups](/opt/hatch/connectors/facebook_cli/references/groups-join.md) describes.
<!-- facebook-group-join-only:end -->

- If the outcome is unknown, read the comments to check instead of writing again. If the comment isn't there yet, tell the user the outcome is still unknown, since it may still appear, and do not offer to post it again.

<!-- facebook-comment-management-only:start -->
## Editing or deleting a comment

- `post comments edit` replaces the full text of a comment.

- `post comments delete` removes a comment.

```sh
/opt/hatch/bin/facebook-cli post comments edit --post-id '<post ID>' --comment-id '<comment ID from post comments read>' --text '<complete new comment text>'
/opt/hatch/bin/facebook-cli post comments delete --post-id '<post ID>' --comment-id '<comment ID from post comments read>'
```

- These commands aren't available on confidential VMs and return an unavailable error there.

- `post comments read` returns each comment's `id`. Use that `id` as `--comment-id`.

- Look for comments the user wrote. Facebook refuses edits to someone else's comment.

- Muse deletes only comments the user wrote, even on their own post. Facebook lets a post's owner remove other people's comments, so this is Muse's rule rather than a Facebook restriction.

- Replies aren't in a post's comment list. A comment with `reply_count` above 0 has replies. Read them with the same `--post-id` and the parent comment's `id` as `--parent-comment-id`, then use the reply's `id` for the change.

```sh
/opt/hatch/bin/facebook-cli post comments read --post-id '<post ID>' --parent-comment-id '<parent comment ID from post comments read>'
```

- If more than one of the user's comments could match, show each one's text and `comment_url` and ask which one. If one matches, continue with it.

- The approval card shows the profile, whose post it is and the current text when available, plus the new text for an edit. Once the comment and any new text are clear, run the command without another chat confirmation, because the card is where the user approves each change.

- An edit keeps the comment's photo.

- An edit does not preserve tags. Any tagged name included in the new text appears as plain text.

- A successful edit or deletion returns `comment_id` and `post_url`. Link an edited comment with its returned `comment_url` when present. For a deletion, or an edit without `comment_url`, link the returned `post_url`.

- When a change is refused, the CLI gives the reason and says the comment was not changed or deleted. Explain the reason in plain words and stop, since repeating the same request does not resolve the refusal.

- A timeout or server error leaves the outcome unknown. Run guidance as [the connector doc](/opt/hatch/connectors/facebook_cli/CONNECTOR.md) says, and read the same comments or replies. If the read confirms the edit or deletion, report success. If the outcome remains unclear, report it as unconfirmed rather than retrying.
<!-- facebook-comment-management-only:end -->

## References

- [Reading posts](/opt/hatch/connectors/facebook_cli/references/reading-posts.md) serves as a reference for reading posts themselves.

- [Feed](/opt/hatch/connectors/facebook_cli/references/feed.md) serves as a reference for fetching posts on the user's feed.

- [Reading comments](/opt/hatch/connectors/facebook_cli/references/reading-comments.md) serves as a reference for retrieving and reading specific comments.
