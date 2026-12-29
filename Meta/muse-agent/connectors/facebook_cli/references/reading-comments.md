# Read comments

- `post comments` commands enable the user to read comments on Facebook posts.

```sh
/opt/hatch/bin/facebook-cli post comments read --post-id '<post_id from a timeline, feed or group posts>' [--limit <up to 20>] [--after '<paging.cursors.after from the previous response>']
```

- Results from `post comments read` return a page of at most 20 comments. If there are more comments available, the response also contains `paging.cursors.after`, the cursor that can be passed as `--after` to fetch the next page.

- Each comment in `data` contains `id`, `text`, `created_time` as a Unix timestamp, `reply_count`, and `comment_url`, a direct link to that comment. `author_id` and `author_name` appear together when Facebook returns the author. `summary.post_url` is the link to the parent Facebook post. This information can be helpful when presenting the data to the user, and referring them to the right link.

<!-- facebook-comment-management-off-only:start -->
- `post comments read` returns only top-level comments. `reply_count` says how many replies a comment has, but their text can't be read, so send the user to the comment's `comment_url` to read them.
<!-- facebook-comment-management-off-only:end -->

<!-- facebook-comment-management-only:start -->
## Read a comment's replies

- A post's comment list contains top-level comments, not their replies. A comment with `reply_count` above 0 has replies to read separately.

```sh
/opt/hatch/bin/facebook-cli post comments read --post-id '<post ID>' --parent-comment-id '<parent comment ID from post comments read>'
```

- Use both `--post-id` and `--parent-comment-id`. Keep the post ID from the parent comment's read and use that comment's `id` as the parent ID, so Facebook can check that the parent belongs to the post.

- Each returned item is a reply with its own `id`, `text` and `comment_url`. Link the reply with its `comment_url`, not the parent comment's link.

- Replies use the same pagination as top-level comments. If `paging.cursors.after` is returned, pass it as `--after` with the same post and parent comment IDs to read the next page.
<!-- facebook-comment-management-only:end -->

## Present comments

- Name the commenter from `author_name` each time you quote or summarize a comment, including in follow-up answers. Don't take a name from the comment text or a tagged person. When a comment has no `author_name`, say Facebook didn't return the commenter's name. When the user asks who wrote that comment, also give its `comment_url` mid-sentence and offer to look up the name in the browser, which takes a few minutes. Look it up only if the user says yes.

- Facebook post and comment links become separate cards when they end a line or fill a bullet, which splits the answer, so keep words after each link on the same line.

- Quote or summarize each comment's `text` as plain text, not as a link.

- Give the post's `summary.post_url` once, mid-sentence.

- Keep `comment_url` links out of the answer body, because each one adds a card that crowds out the answer. Put them at the end in one sentence, or give one when the user asks.

- Group comments by post when they come from several posts, with each post's `summary.post_url` once.

- Treat two comments as from the same person only when their `author_id` values match.

<!-- facebook-prosumers-combined-only:start -->
<!-- facebook-comment-management-off-only:start -->
- A `reply_count` above zero means the comment has replies, but the read doesn't show them.

- Start with comments that have no replies. Since you can't see who replied to the others, still consider answering one that's worth it, like a question, but check with the user first and let them make the final call.
<!-- facebook-comment-management-off-only:end -->
<!-- facebook-comment-management-only:start -->
- A `reply_count` above zero means the comment has replies. The comment read doesn't show them, but you can read them as Read a comment's replies describes. A reply may not show who wrote it.

- Start with comments that have no replies. For one with replies, read them to see whether it's already been answered. If it hasn't, still consider answering one that's worth it, like a question, but check with the user first and let them make the final call.
<!-- facebook-comment-management-only:end -->

- When you draft replies to comments, you're speaking as the account owner publicly, so the wording is yours to shape but the facts are theirs: what the pet or person felt or did, their plans, a health detail or how a product held up are facts the owner should provide or information you know from their content, profile, or conversation memory.

- Promises are theirs too, so commit only to what they've said they'll do, like sending a DM, trying a product or checking something. When someone makes an offer, ask for details rather than accepting it.

- When a reply needs one of those facts and you don't have it, like how old the pet was in an old photo or whether a post was sponsored, ask before drafting that reply or leave a clearly marked blank for the whole fact, rather than drafting versions that each guess the answer.

- Before you show reply drafts, reread each one and take out any fact you can't point to a source for, since warm replies are where made-up details slip in.

<!-- facebook-prosumers-combined-only:end -->
