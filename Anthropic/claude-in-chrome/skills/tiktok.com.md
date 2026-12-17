# TikTok Skill

## Critical Rules

- **Do not assume TikTok Studio web supports a feature.** Web upload has far fewer editing capabilities than the mobile app — notably, adding music/sounds from TikTok's library before posting is **not available** on the web uploader. Verify a capability exists by inspecting the actual UI before promising it; features also vary by region and account type. State limitations upfront so the user can switch to mobile if needed.
- Get user confirmation before posting, commenting, following, or sending DMs.

## Navigation

Deep-link instead of clicking through nav:

- Profile: `tiktok.com/@{username}`
- Hashtag: `tiktok.com/tag/{hashtag}` (no `#`)
- Search: `tiktok.com/search?q={query}` — scope with `/search/user?q=` or `/search/video?q=`
- Studio: `tiktok.com/tiktokstudio/upload`, `/tiktokstudio/content`, `/tiktokstudio/analytics`

## Keyboard Shortcuts (feed/video view)

- `↑` / `↓` — previous / next video
- `L` — like video
- `M` — mute / unmute
