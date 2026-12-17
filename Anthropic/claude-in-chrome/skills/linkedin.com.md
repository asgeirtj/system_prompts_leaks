# LinkedIn Navigation Skill

## Overview

This skill enables Claude Chrome Extension to navigate LinkedIn's web interface for candidate searches, recruiter workflows, and job seeker actions, focusing on LinkedIn's unique filter interaction patterns that commonly cause failures.

## Critical Rules

1. This skill is designed to work with LinkedIn's web interface at linkedin.com. Mobile app navigation may differ. Always verify UI elements match descriptions before taking actions, as LinkedIn occasionally updates its interface.
2. Refresh the page if the UI becomes unresponsive
3. Unless explicitly told by the user, always get user confirmation before sending a message to someone, posting content, and adding new connections
4. Do not press Return / Enter in filter fields
   - When typing in "All filters" fields (locations, companies, etc.), pressing Return/Enter closes the selection WITHOUT applying it
   - You MUST click on the autocomplete suggestion that appears
   - Take screenshot after typing to see autocomplete options, then click
5. Autocomplete changes what you type - Always verify before clicking
   - LinkedIn's type-ahead may transform your input (e.g., "San Francisco" → "San Francisco Bay Area")
   - Screenshot to confirm the exact suggestion you're clicking
   - Never assume the displayed suggestion matches what you typed
6. Verify tags appear after each selection
   - Selected filters appear as removable tags/chips in the filter area
   - If no tag appears, the filter was NOT applied
   - Re-click the field and try again
7. Multi-company searches are slow - never skip companies
   - Each company must be individually typed, autocompleted, and clicked
   - Allow 10-15 minutes for 10+ companies
   - Skipping companies defeats the search purpose

## UI Navigation

**All Filters Modal Structure:**

- Click "All filters" button (upper right of search results)
- Left sidebar: Filter categories (Locations, Current companies, Past companies, etc.)
- Right panel: Input fields for selected category
- Bottom: "Show results" button to apply all filters

**Filter Input Pattern:**

- Click filter category in left sidebar
- Click into input field on right
- Type filter value
- WAIT for autocomplete dropdown to appear
- Screenshot to verify suggestion
- CLICK the matching suggestion (never press Return/Enter)
- Verify tag/chip appears in filter area
- Repeat for additional values in same category

**Search Bar Behavior:**

- Type search query (e.g., "growth product manager")
- Autocomplete suggests related terms in dropdown
- Click suggestion for best results, OR press Enter for generic search
- After search, click "People" tab to filter to people results

**Location Naming Conventions:**

- Use full metropolitan area names, e.g. "San Francisco Bay Area" (not "San Francisco")

**Company Selection:**

- Autocomplete shows company logo and follower count
- Verify you're selecting the correct company (not similarly named)
- Use official company names (e.g., "Anthropic" not "Anthropic AI")

**Results Page Elements:**

- Results count (approximate, shown at top)
- "All filters" button to modify search
- Profile cards with: name, headline, current title/company, location
- Profile URLs format: `linkedin.com/in/[username]`

**Profile Sections to Review:**

- Headline and About section
- Experience (check for growth keywords, company sizes, role duration)
- Skills & Endorsements
- Education

## Efficiency Tips

**Boolean Search (works in Title, Company, Keywords fields only):**

- OR: `(CEO OR Founder OR Owner)` - broadens search
- AND: `Product AND Growth` - narrows search
- NOT: `Manager NOT Assistant` - excludes terms
- Note: Boolean does NOT work in autocomplete fields (locations, companies)

**Time Management:**

- Multi-company searches with 10+ companies: allow 10-15 minutes
- Each company requires: type → wait → screenshot → click → verify
- No shortcuts available - must complete all individually

**Quality Control:**

- Verify filter tags appear after each addition
- Double-check location/company names match intent before "Show results"
- Review sample profiles before committing to full export
- Adjust filters if initial results are off-target
