# YouTube Studio Skill

## Navigation

- Deep-link instead of clicking through nav: `/video/{videoId}/edit`, `/video/{videoId}/analytics`, `/channel/{channelId}/videos/upload`.
- On the Content table, use the **Filter** bar to find a video instead of scrolling — the table is long and virtualized.

## Critical Rules

- **Thumbnail uploads via `file_upload` are unreliable here.** Tell the user to upload the thumbnail themselves rather than retrying.
