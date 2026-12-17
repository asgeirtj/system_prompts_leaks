# Facebook Skill

## Critical Rules

1. **Never post without explicit approval.** Before posting, commenting, or sending messages to any profile, group, page, or Messenger thread, show the user the exact content and destination and wait for confirmation. Publishing is irreversible and public.
2. **Do not `web_fetch` / `curl` facebook.com.** Facebook blocks headless/automated requests and returns a login wall. Read the DOM from a browser tab where the user is already signed in. If the extension is blocked from the domain, stop and tell the user — ask them to paste the content or use Facebook's data export (`facebook.com/dyi`, Settings → Your information → Download your information) instead of retrying.
3. **Verify the active identity before acting.** Facebook lets one session switch between a personal profile and managed Pages — check the avatar/name in the top-right or composer header so you don't post from the wrong identity.

## Navigation

Direct URLs (require login): `/messages/`, `/notifications`, `/groups/feed/`, `/marketplace/`, `/settings`, `/dyi` (data export). Ads Manager is at `adsmanager.facebook.com`. Messenger deep link: `m.me/<username>`.

Feed and modals are heavily virtualized and lazy-loaded — scroll to load more, and prefer DOM reads (`get_page_text` / `javascript_tool`) over screenshot loops for extracting lists.

## Keyboard Shortcuts (single-key, when no input is focused)

- `?` — show shortcut overlay
- `/` — focus search; `q` — search chat contacts
- `j` / `k` — next / previous feed story
- `p` — create new post
- `l` — like/unlike selected story; `c` — comment; `s` — share; `o` — open attachment

## Meta Ads Manager

- The Campaign Editor frequently fails to render under automation even after correct navigation. If the editor pane stays blank, do **not** loop on retries — report the failure and offer alternatives (user completes manually, or use the Marketing API if credentials exist).
- Ad creatives need **multiple aspect ratios per placement**. Before uploading, confirm which placements are targeted (Feed, Stories, Reels, etc.) and prepare every required size — typically 1:1, 4:5, and 9:16 — not just one variant.
