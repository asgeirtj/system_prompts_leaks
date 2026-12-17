# Outlook on the Web Skill

## Overview

Guidance for Outlook on the web (OWA) at outlook.office365.com / outlook.office.com — same product, the former redirects to the latter.

## Critical Rules

- **Match the user's existing email format exactly when rewriting or editing.** Before producing a rewrite, observe the original: inline `**bold**` run-in headers vs. separate heading lines, flowing paragraphs vs. bullets, signature style. Mirror that structure. Never inject `<hr/>`, H2/`##` headings, or Markdown scaffolding the original didn't have. If the desired format is unclear, ask before delivering.
- Outlook's compose body is rich-text HTML. Type plain text and use the toolbar (or `Ctrl+B` / `Cmd+B` etc.) for emphasis — do not type literal Markdown syntax expecting it to render.
- Get user confirmation before sending to external recipients. Never empty the Deleted Items folder.
- Keyboard shortcut scheme is user-configurable (Outlook / Gmail / Yahoo) under Settings → General → Accessibility. Shortcuts below assume the default **Outlook** scheme; if a key does nothing, fall back to clicking.

## Deep-Link URLs

Navigate directly instead of clicking through UI:

- New email: `https://outlook.office.com/mail/deeplink/compose?to={addr}&subject={text}&body={text}` (URL-encode values; `cc`/`bcc` params are not supported here)
- New calendar event: `https://outlook.office.com/calendar/deeplink/compose?subject={text}&startdt={YYYY-MM-DDTHH:mm:ss}&enddt={...}&location={text}&body={text}&allday={true|false}`
- Module switch: `…/mail/`, `…/calendar/`, `…/people/`, `…/tasks/`

## Keyboard Shortcuts (default Outlook scheme)

Press `?` in the mail list to view the live shortcut sheet.

- New message: `N`
- Send: `Ctrl+Enter` (Windows/Linux) or `Cmd+Enter` (Mac)
- Reply / Reply all / Forward: `R` / `Shift+R` / `Shift+F`
- Archive: `E` · Delete: `Delete`
- Mark read / unread: `Q` / `U`
- Search: `Alt+Q`
- Go to Calendar: `Ctrl+Shift+2` (Windows/Linux) or `Cmd+Shift+2` (Mac)

## Compose Workflow

- Click each field (To, Cc, Subject, Body) explicitly — focus does not auto-advance.
- In To/Cc, press `Enter` after each address to chip it.
- For replies/forwards, type above the quoted message.
- Verify recipients, subject, and body are all populated before sending.
