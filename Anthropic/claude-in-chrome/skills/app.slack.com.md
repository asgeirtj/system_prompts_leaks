# Slack Navigation Skill

## Overview

This skill enables Claude Chrome Extension to expertly navigate Slack's web interface for searching messages, posting updates, and performing common workflow tasks.

## Critical Rules

- Message Posting: When drafting messages, ALWAYS use `Shift + Enter` for line breaks. Pressing `Enter` alone immediately sends the message. Draft the ENTIRE message first using `Shift + Enter`, then press `Enter` only when ready to send.
- Search Syntax: Slack does NOT support boolean operators (AND, OR, NOT). Space-separated terms use implicit AND. Do not use AND/OR/NOT operators or parentheses - they will not work.
- Slack markdown Formatting: Slack uses different syntax than standard markdown:
  - Bold: `*text*` (NOT `**text**`)
  - Italic: `_text_`
  - Lists: Use `Ctrl+Shift+8` (Windows/Linux) or `Cmd+Shift+8` (Mac) for bullets, then `Tab` to indent (NEVER manually type bullet points)
- Filter Field Interaction: When typing in filter fields (channels, users, dates), NEVER press Return/Enter. Wait for autocomplete dropdown, then CLICK the suggestion. Pressing Return closes selection without applying.
- Screenshot Before Sending: Always take screenshot of formatted message before sending to verify no formatting errors (double bullets, missing line breaks, stray `*` characters).
- Channel URLs: Navigate to specific channels using URL format: `https://app.slack.com/client/{WORKSPACE_ID}/{CHANNEL_ID}`

## UI Navigation

**Search Bar:**

- Located at top of screen
- Accepts text and search modifiers
- Press Enter or click Search to execute

**Message Compose Box:**

- Located at bottom of channel view
- Click into box to start typing
- Use `Shift + Enter` for all line breaks while drafting
- Use toolbar or markdown syntax for formatting
- Press `Enter` alone ONLY to send

**Key UI Elements:**

- Channel list: Left sidebar, organized by sections
- Filters button: Appears after search, below search tabs
- All filters: End of filter categories for advanced options
- Threads panel: Right side when viewing threads

**Channel IDs Format:**

- Workspace/Team: E0XXXXXXX or T0XXXXXXX
- Channel: C0XXXXXXX
- DM: D0XXXXXXX
- Group DM: G0XXXXXXX
- User: U0XXXXXXX
- Message timestamp: 1234567890.123456

## Search Modifiers

**Location:**

- `in:channel-name` - Search in specific channel (no # prefix)
- `in:<#C123456>` - Search in channel by ID
- `-in:channel` - Exclude channel

**Users:**

- `from:@username` or `from:<@U123456>` - Messages from user
- `to:@username` or `to:<@U123456>` - Messages to user
- `to:me` - Messages sent directly to you

**Content:**

- `is:thread` - Only threaded messages
- `has:pin` - Pinned messages
- `has:link` - Messages with links
- `has:file` - Messages with attachments
- `has::emoji:` - Messages with specific reaction

**Dates:**

- `after:YYYY-MM-DD` - After date
- `before:YYYY-MM-DD` - Before date
- `on:YYYY-MM-DD` - On specific date
- `during:month` or `during:year` - During period

**Search Best Practices:**

- Start broad with simple terms, then add modifiers to narrow
- Don't use # prefix with `in:channel-name`
- Combine modifiers with spaces: `from:@john in:dev bug report has:file`
- Use semantic/natural language for exploratory searches
- Use keyword + filters for targeted searches

## Message Formatting (Slack markdown)

**Text Styling:**

- Bold: `*text*` (NOT `**text**`)
- Italic: `_text_`
- Strikethrough: `~text~`
- Code: `` `code` ``
- Code block: ` `code` `
- Quote: `> quoted text`

**Links and Mentions:**

- Link: `<https://example.com|Link text>`
- User: `<@U1234567>` or `@username`
- Channel: `<#C1234567>` or `#channel`
- Emoji: `:emoji_name:` (e.g., `:wave:`)

**Structure:**

- Line breaks: Use `Shift + Enter` (NEVER just Enter while drafting)
- Bullets: Press `Ctrl+Shift+8` (Windows/Linux) or `Cmd+Shift+8` (Mac), then `Tab` on next lines for indenting
- DO NOT manually type bullet characters

## Efficiency Tips

**Message Posting Workflow:**

1. Navigate to correct channel URL
2. Click into message compose box
3. Draft ENTIRE message using `Shift + Enter` for all line breaks
4. Apply formatting using toolbar or markdown syntax
5. For bullets: `Ctrl+Shift+8` (Windows/Linux) or `Cmd+Shift+8` (Mac) for first, then `Tab` to indent (don't type bullets)
6. Take screenshot to verify formatting
7. Press `Enter` to send

**Formatting Checklist Before Sending:**

- No double bullet points or numbering
- Proper spacing between sections (use `Shift + Enter` for blank lines)
- Bold/italic applied correctly (no stray `*` characters visible)
- Links and mentions display correctly
- All intended line breaks are present

**Search Strategy:**

- For discovery: Use natural language questions ("What did we discuss about Q3 launch?")
- For precision: Use keywords + filters (`Q3 launch in:marketing after:2024-09-01`)
- If too many results: Add more filters
- If too few results: Remove filters one by one

**Common Failure Points:**

- Pressing Enter while drafting → Message sends prematurely
- Typing bullets manually → Creates formatting issues
- Using AND/OR/NOT operators → Search fails (operators don't work)
- Pressing Return in filter fields → Filter not applied (must click selection)
- Adding # before channel names → Search fails (use `in:general` not `in:#general`)
