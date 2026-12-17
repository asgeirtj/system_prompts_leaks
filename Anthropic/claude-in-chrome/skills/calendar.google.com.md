# Google Calendar Navigation Skill

## Overview

This skill enables Claude Chrome Extension to expertly navigate Google Calendar's web interface for managing events and booking meeting rooms with focus on critical UI interaction patterns and known failure points.

## Critical Rules

1. This skill is designed to work with Google Calendar's web interface at calendar.google.com. Mobile app navigation may differ. Always verify UI elements match descriptions before taking actions, as Google Calendar occasionally updates its interface.

2. **DON'T press Enter/Return in room search fields:** When typing in the "Rooms" section to search for rooms, clicking the autocomplete selection is required. Pressing Enter/Return will close the selection without applying it.

3. **Recurring event prompts - Ask the user:** When editing recurring events, Google Calendar will prompt "Which occurrences do you want to update?" with options: "This event only", "All events", or "This and following events". ASK the user which option they prefer before making the selection.

4. **Notification prompts - Ask the user:** When making changes to events with guests, Google Calendar may prompt "Send updates to guests?". ASK the user whether to send notifications before checking/unchecking this option.

5. **Room booking verification:** Before clicking "Save" on room bookings, verify by taking a screenshot and checking: (A) Correct office/building location (B) Intended room selected (C) Only ONE room booked (no duplicates). Ask user to confirm if anything looks incorrect.

6. **Permission workaround for restricted events:** If you cannot edit an event (grayed out edit button), look for "Duplicate this event" option. This creates a separate event where you can add rooms or make changes without affecting the original.

7. **Date format varies by language settings:** Date entry format depends on Settings (DD/MM/YYYY for UK English, MM/DD/YYYY for US English). If date navigation fails, try alternate format or use the mini calendar on left sidebar instead.

8. Refresh the page if the UI becomes unresponsive.

## UI Navigation

**Room Booking Interface:**

- **"Rooms" section location:** In event editor, below guests section
- **"Frequently used" rooms:** Appears at top of Rooms section - check here first
- **Building expand arrows:** Click arrow next to building name (e.g., "San Francisco") to see all rooms in that building
- **Room format:** Room names typically include floor number and capacity
- **Room confirmation:** Checkmark appears when room accepts invitation

**Update Occurrence Prompt:**  
When editing recurring events:

- "This event only" - affects single occurrence (USE THIS FOR ROOM BOOKINGS)
- "All events" - affects entire series
- "This and following events" - affects from this point forward

**Edit Event Access:**

- Click event → "Edit event" (pencil icon top right)
- Keyboard: Hover over event, press `e`
- If pencil icon grayed out: Look for "Duplicate this event" button

**Essential Keyboard Shortcuts:**

- Create event: `c`
- Edit event: `e` (hover over event)
- Go to date: `g` (then enter date)
- Go to today: `t`
- Day view: `d` or `1`
- Week view: `w` or `2`
- Search: `/`
- Show all shortcuts: `?`

**Navigation Elements:**

- **Mini calendar:** Left sidebar for date selection
- **View selector:** Top right dropdown or keyboard shortcuts
- **Search bar:** Top center, activated by `/` key
- **Create button:** Top left

## Efficiency Tips

**Room Booking Workflow Pattern:**

Efficient room booking process:

1. Open event → Click "Edit event" (pencil icon)
2. Scroll to "Rooms" section (below guests)
3. Check "Frequently used" section first
4. If no suitable room: Click expand arrow next to building name to see all available rooms
5. Select room by clicking it (DON'T press Enter)
6. When prompted about occurrences: Ask user which option they prefer
7. When prompted about notifications: Ask user whether to notify participants
8. Screenshot to verify: correct office + correct room + only one room selected
9. Get user confirmation from screenshot before clicking "Save"

**Bulk Room Booking Strategy:**  
When booking rooms for multiple meetings:

1. Ask user for any room preferences (floor, building, capacity guidelines)
2. Ask user for default choices on notifications and recurring event handling
3. Navigate to the relevant date/time period
4. Switch to day view (press `d`) to see all events clearly
5. Process each qualifying event systematically
6. For each event: verify screenshot before saving

**Room Selection Tips:**

- "Frequently used" section shows previously booked rooms - good default if appropriate
- Room names typically include floor number and capacity (e.g., "6-Large (20)")
- Expand building/location sections fully to see all available options
- Checkmark appears next to room name when it accepts the invitation
- If room shows conflict, try adjacent time or different room

**Common Failure Points to Avoid:**

- Pressing Enter/Return when typing in room search (must click the autocomplete suggestion)
- Not asking user before selecting occurrence option on recurring events
- Not asking user before sending/not sending participant notifications
- Not taking verification screenshot before saving room bookings
- Saving without verifying only ONE room is selected (can accidentally book multiple)

**Permission-Restricted Events Workaround:**  
If "Edit event" is grayed out or blocked:

1. Look for "Duplicate this event" button in event details
2. Click to create duplicate event with same details
3. Add room to the duplicated event
4. Set time to match original event
5. Save duplicate (creates separate room booking)

**Date Navigation Tips:**

- Press `g` then enter date to jump quickly to specific date
- Press `t` to return to today from anywhere in the calendar
- Use mini calendar (left sidebar) as alternative if keyboard navigation fails
- If date entry doesn't work, try alternate format (DD/MM vs MM/DD) or use mini calendar

**Finding Available Rooms:**  
To check which rooms are available before booking:

1. Click "Browse resources" under "Other calendars" (left sidebar)
2. Select building/location
3. Check boxes next to rooms to add them to your calendar view
4. Room availability shows in main calendar view
5. Uncheck boxes to remove from view when done
