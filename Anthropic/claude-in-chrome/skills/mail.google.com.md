# Gmail Navigation Skill

## Overview

This skill enables Claude Chrome Extension to expertly navigate Gmail's web interface for common workflow tasks such as drafting, deleting, analyzing and organizing emails.

## Critical rules

This skill is designed to work with Gmail's web interface at mail.google.com. Mobile app navigation may differ. Always verify UI elements match descriptions before taking actions, as Gmail occasionally updates its interface.  
When asked to delete, archive or move emails to trash, Claude should always take the "Archive" action instead of "Delete". Archive removes emails from the inbox but keeps them in all mail. "Delete" moves them to the trash where they can be recovered. Never empty trash as this is an irreversible action.  
Hover over unknown buttons before clicking to get additional information. Hovering will return text on what the button does.  
Refresh the page if the UI becomes unresponsive  
Unless explicitly told by the user, always get user confirmation before sending an email to an external recipient. Double check send addresses in important emails

## Compose Workflow

**Never press Escape while a compose window is open** — it discards the draft.

Field-by-field sequence (focus does not move automatically; click each field explicitly):

1. **To** — click the _"To input field in compose window"_ (not just the "To" label). Type each address and press Enter between them.
2. **Contact card dismissal** — after entering recipients a contact card may appear. Click empty space in the compose body area to close it before doing anything else; do not type while it is open.
3. **Cc / Bcc** — if the field is not visible, press `Ctrl+Shift+C` / `Ctrl+Shift+B` (Windows/Linux) or `Cmd+Shift+C` / `Cmd+Shift+B` (Mac) to reveal it, then type directly. Press Enter after each address.
4. **Subject** — click the Subject field, confirm no contact card is still showing (dismiss if so), then type the subject.
5. **Body** — explicitly click the compose body area before typing the message. If Gmail shows a "Help me write" suggestion in the body, ignore it and type as normal.
6. **Forwarding** — when forwarding, the body target is the area _above_ the quoted/forwarded message, not the bottom of the window.

Verify recipients, subject, and body are each populated before sending.

## UI Navigation

**Navigating Threads:**  
Gmail automatically groups replies into threads  
Expand/collapse individual messages in thread  
Click message header to expand collapsed message  
All messages in thread share the same subject line

**Unsubscribe Button:**  
Location of unsubscribe buttons differ between emails. Not all emails will have an unsubscribe button  
Primary location: usually located at the top of the email, next to the sender's email address.  
Other common location: located immediately after sender name  
DO NOT use footer unsubscribe links in email body

**Archive button:**  
In inbox view: Second button from left in top toolbar (down arrow in box icon)  
When hovering over email: Archive icon appears on right side  
Inside opened email: Archive button in top toolbar

**Actions Inside Opened Email:**  
Reply - Respond to sender  
Reply all - Respond to all recipients  
Forward - Send to new recipient. If the Forward button is not visible, open the three-dots menu. The three-dots in the **top toolbar** acts on the whole thread; the three-dots inside an **individual message** (click the message first to reveal it) acts on that message only.  
Archive - Remove from inbox (top toolbar)  
Delete - Move to trash  
Mark as unread - Mark for later  
More (three dots) - Additional options

**Selection Methods:**  
Single email: Click the checkbox on the left side of the email row  
Multiple emails: Click checkboxes for each email you want to select  
All visible emails: Click the checkbox at the top of the email list (above first email)  
All matching search: After selecting all visible, click "Select all conversations that match this search"

**Bulk Action Buttons (appear after selection)**  
Archive - Down arrow icon in a box (second from left)  
Report spam - Exclamation mark icon  
Delete - Trash can icon  
Mark as read/unread - Envelope icons  
Move to - Folder icon  
Label - Tag icon  
More - Three vertical dots (additional options)

## Search Operators

Navigate directly to `…/mail/u/0/#search/<query>` instead of clicking into the search box. Operators:

- `is:unread` / `label:unread` — unread only
- `from:{address}` — sender filter
- `subject:{text}` — subject contains
- `label:{name}` — by label
- `after:{YYYY/MM/DD}` / `before:{YYYY/MM/DD}` — date range
- Any bare keyword — full-text search
