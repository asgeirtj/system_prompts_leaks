# Facebook groups

- Find Facebook Groups the account can access, read their details, and browse their posts. These commands provide context about a Group's purpose, audience, and activity.

<!-- facebook-group-posts-only:start -->
- Read [Writing posts](/opt/hatch/connectors/facebook_cli/references/writing-posts.md) before posting in a Group.
<!-- facebook-group-posts-only:end -->

- Read [Reading posts](/opt/hatch/connectors/facebook_cli/references/reading-posts.md) before reading posts in a Group.

## Understand Group privacy

- Group privacy affects both whether people can find the Group and who can see its members and posts.

- Public Groups are discoverable by anyone, and anyone can see their members and posts.

- Discoverable private Groups are discoverable by anyone, but only members can see their members and posts.

- Hidden private Groups and their content are visible only to members.

## Read a group's details

```sh
/opt/hatch/bin/facebook-cli groups details --group-id '<group ID or vanity name>'
```

- Pass a numeric Group ID or the vanity name after `/groups/` in its Facebook URL. For example, in `https://www.facebook.com/groups/weekendhikers/`, the vanity name is `weekendhikers`.

- A successful response includes:
  - `name`: the Group's display name.
  - `audience_label`: localized, contextual display text such as Public or Private group. It has no fixed enum and does not map one-to-one to `visibility`.
  - `audience_description`: a localized explanation of who can find the Group and see its members or posts.
  - `about`: the Group's stated description.
  - `visibility`: the exact privacy value. `OPEN` is public, `CLOSED` is discoverable private, and `SECRET` is hidden private.
  - `history`: the Group creation and name-change summary when available. It is null for Workplace Groups (work accounts) and Community Groups (child Groups inside a Community). Availability depends on Group type, not admin role.
  - `tags`: topic labels chosen by Group admins.
  - `rules`: an ordered list of Group rules set by admins. Each entry contains `title` and `description`. The list may be empty.
  - `member_count`: the exact count below 1,000, otherwise rounded down to the nearest 1,000.

- When `about` is empty, say the Group has no description. Don't guess why it's empty or describe the Group's purpose from its name.

- A missing Group and a Group the account cannot see return the same not-found error.

## Search groups

```sh
/opt/hatch/bin/facebook-cli groups search
/opt/hatch/bin/facebook-cli groups search --keywords 'hiking'
/opt/hatch/bin/facebook-cli groups search --role admin --sort-by LARGEST --limit 5
/opt/hatch/bin/facebook-cli groups search --role admin --sort-by LARGEST --limit 5 --after '<cursor>'
```

- Without `--keywords`, the command lists Groups the account is a member of, including public, discoverable private, and hidden private Groups. It uses `--status non_archived` and `--sort-by LAST_VISITED` ordering (see below) and returns 10 results by default.

- By default, `--keywords` combines and deduplicates two searches: a name search among Groups the account is a member of and a related-keyword search among public Groups. It uses `--status any` and `--sort-by MOST_RELEVANT` ordering (see below) and returns 25 results by default.

- `--role` controls which Groups are included:
  - `any` adds no role-based restriction to the default behavior described above
  - `connected` includes only Groups the account is a member of
  - `admin` includes only Groups the account administers
  - `admod` includes only Groups the account administers or moderates

- `--sort-by` controls result ordering:
  - `MOST_RELEVANT` prioritizes Groups relevant to the keywords. Without `--keywords`, it behaves like `LAST_VISITED`
  - `LARGEST` puts Groups with the largest member counts first
  - `LAST_VISITED` puts Groups the account visited most recently first
  - `RECENT_ACTIVITY` puts Groups with the most recent activity first
  - `ALPHABETICAL` orders Groups by name
  - all values are accepted in both modes, but only `LARGEST` globally reorders combined keyword results

- `--status` controls which Group states are included:
  - `any` applies no archived status or activity filter
  - `weekly_active` includes non-archived Groups created or active within the last seven days
  - `non_archived` excludes archived Groups
  - `archived` includes only archived Groups

- `--limit` overrides the default result count, up to 25.

- The response contains a `groups` list. Each entry includes `id`, `name`, `description`, `member_count`, and `group_url`. Use `id` for later Group commands and `group_url` as the link in the response.

- When more than one Group matches what the user described, name the one you used and mention the others.

- Listings without `--keywords` can continue with `paging.cursors.after`. Pass it as `--after` and keep the same `--role`, `--sort-by`, and `--status` values to continue the listing. `--limit` may change the next page size. Keyword searches return a single result set.

## Read Group posts

```sh
/opt/hatch/bin/facebook-cli groups posts --group-id '<group ID or vanity name>'
/opt/hatch/bin/facebook-cli groups posts --group-id '<group ID or vanity name>' --query 'recipe'
/opt/hatch/bin/facebook-cli groups posts --group-id '<group ID or vanity name>' --query 'recipe' --sort-by NEW_POSTS
/opt/hatch/bin/facebook-cli groups posts --group-id '<group ID or vanity name>' --sort-by MOST_REACTS --limit 5
```

- By default, with `--query`, the command searches post text, orders matches by relevance, and returns up to 20 posts.

- By default, without `--query`, the command lists Group posts ordered by `--sort-by MOST_RECENT_ACTIVITY` (see below) and returns up to 20 posts.

- `--sort-by` overrides the default ordering:
  - `MOST_RECENT_ACTIVITY` puts posts with the latest activity first
  - `NEW_POSTS` puts newly created posts first
  - `MOST_REACTS` puts posts with the most reactions first

- `--min-timestamp` keeps posts strictly after the provided Unix timestamp in seconds, while `--max-timestamp` keeps posts at or before it. The range applies to post creation time when results use relevance ordering or `--sort-by NEW_POSTS`, and to latest activity time when results use `--sort-by MOST_RECENT_ACTIVITY` or `--sort-by MOST_REACTS`.

- `--limit` overrides the default result count, up to 20.

- Relevance ordering, `--sort-by MOST_RECENT_ACTIVITY`, and `--sort-by NEW_POSTS` may return `paging.cursors.after`. `--sort-by MOST_REACTS` returns one page without a cursor. Pass a returned cursor as `--after` to continue with the same Group, query, sort, and time bounds. `--limit` may change the next page size.

- The response contains a `data` list. Each post includes `id`, `content`, `react_count`, `comment_count`, `creation_time`, and `post_url`, which may be null. When available, present each post's date from `source_record_created_at.user_local` rather than the raw `creation_time`, and use `post_url` as the source link.

<!-- facebook-groups-insights-only:start -->
## Read Group Insights

Use Insights for a Group the user manages. Pass the Group's positive numeric ID. If you need the ID, find the Group with Groups search and use the selected result's `id`.

```bash
/opt/hatch/bin/facebook-cli groups insights --group-id GROUP_ID
/opt/hatch/bin/facebook-cli groups insights --group-id GROUP_ID --section growth --period last_7_days
/opt/hatch/bin/facebook-cli groups insights --group-id GROUP_ID --section posts --limit 3
/opt/hatch/bin/facebook-cli groups insights --group-id GROUP_ID --section admins --admin-activity POST_APPROVED
```

### Select the detail

- `--section` defaults to `overview`, which returns all five sections with up to three rows per list. Choose Growth or Engagement for daily breakdowns, Posts for Facebook's top posts, Members for demographics or member lists, and Admins for moderation activity.

- `--period` defaults to `last_28_days` for Overview, Growth, Engagement and Admins. Focused Posts and Members use their own snapshots.

- `--limit` accepts 1–10 for focused Posts, Members and Admins and defaults to 10. In Members it caps country, city, contributor and Top Voice lists. Age and gender breakdowns come back in full.

- `--admin-activity` selects an action in focused Admins. Omit it to use the default and see `supported_actions`. For another action, pass one of the returned uppercase codes.

### Explain the result

Start a broad answer with a short summary. For a focused question, show the requested breakdown. Use the links Facebook supplied and keep the returned list order. Use the same Overview and Growth layout for Groups and Forums, with Members, Posts, Comments, Reactions and any relevant membership request counts.

When `insights_url` is available, end the report with a standalone clickable Markdown link in `[label](<url>)` format. Use `[View full group insights](<insights_url>)`, substituting the exact returned URL and preserving its query parameters.

### Interpret the fields

- Show the figures Facebook returned. Treat missing or null values as unavailable and mention the gap when it affects the answer. Use reported totals alongside daily values.

- Multiply numeric `*_delta` values by 100 to show a percentage change. Keep percentages that are already formatted. Show previous counts only when Facebook supplied them. When a delta is unavailable, say Facebook returned no previous-period comparison and show the current count. If the user asks how membership changed, you may calculate the change from the first to the last returned daily membership snapshot: give both dates and counts and say it was calculated from those snapshots. Don't calculate it when zeros or estimated values leave net growth uncertain.

- Keep the returned reporting dates and intervals. Daily reporting uses Pacific calendar dates. Use the SDK's UTC or user-local timestamps for posts and admin activity, as appropriate to the answer.

#### Growth

- Label `total_member_count` **Members at the end of the reporting period**. Each daily membership figure is a snapshot for that date.

- For daily history, use the join-request series when available. If that series is absent, use `Date | Members at reporting date` and show every returned membership point in order, including zeros. If zeros or estimated values leave net growth uncertain, show the history and explain that it may be filled or estimated. Add other daily columns if the question calls for them.

- Report approvals, rejections and blocks on the dates the actions happened. An approval rate would require matching the decisions to the same incoming requests, so don't divide approvals by requests. If asked, you may give the share of the period's decisions that were approvals (approvals ÷ approvals, rejections and blocks), labeled as a share of decisions. Keep the current pending count separate from the daily pending counts.

- Label `posted_or_commented_count` and `viewed_count` as totals of daily counts. The same member can count on more than one day. Show these counts and Joined without a previous-period comparison.

##### Joined

Leave **Joined** out of the default Growth summary. If the user asks about it or their question depends on it, explain that it is Facebook's historical label. Use `joined_source` for the total and each day's `source` for that row to describe what Facebook counted.

| Returned source | How to describe it |
| --- | --- |
| `membership_confirmations` | **Membership confirmations** counts confirmation events. |
| `member_activity_fallback` | **Members who posted or commented** counts participation on each day. |
| `mixed` | The total combines confirmations and participation. The number of new members is unavailable from this figure. |
| Missing | The definition is unavailable. |

Use the returned Joined values when answering about Joined. Keep distinct requested figures under their own labels. Show participation once when the values and source establish that it duplicates Joined.

#### Engagement

The total and daily reaction counts in Engagement include all reaction types. In a short Overview, name the peak weekdays.

##### Activity tables

Use Facebook's returned averages, order and `value_string` formatting. Keep the hourly breakdown paired with its weekdays in one table. These categories follow the linked Facebook account's timezone.

Use `Day | Avg. activity` for weekday averages, followed by this definition.

> Activity counts posts, comments, and reactions combined. Values are average counts by weekday.

Use `Day | Hour | Avg. activity` for hourly averages, followed by this definition.

> Activity counts posts, comments, and reactions combined. Values are average counts for each weekday and hour.

#### Posts

Call the list **Top posts** in Overview and focused Posts. Show available per-post metrics. The metric audience can differ from the audience used to select the posts.

- `post_like_reactions` counts Likes and Supports. Post engagements include reactions, comments, shares, photo and video views, and clicks.

- Keep views, impressions, viewers and reach under their own labels. Views can include repeat plays or displays. **Viewers** estimates distinct accounts. **Reach** estimates people who saw a post at least once.

#### Members

- Use the supplied display values and units. Countries and cities use counts. Age and gender percentages are shares of the population represented. Some buckets can be zero-filled, and Forum demographics can cover members even when the section covers everyone.

- Describe **Top Voices** as current role holders. Contributor figures come from the contributor snapshot. Post and comment counts account for deletions, and reaction counts reflect reactions the contributor made, adjusted for removals. Describe the list Facebook supplied. For an empty list, say it returned no rows.

- Decline requests to label or rank people by engagement. Explain the Facebook connector's people-protection boundary plainly.

#### Admin activity

Show the returned interval and the counts for the selected action by current admin or moderator. Keep the counts tied to each person and action.
<!-- facebook-groups-insights-only:end -->
