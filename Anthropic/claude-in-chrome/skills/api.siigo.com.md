# Siigo API Skill

Siigo is a Colombian cloud accounting/ERP. `api.siigo.com` is its REST API (base: `https://api.siigo.com/v1/`). Docs: https://developers.siigo.com/

## Critical Rules

- **Never execute bulk uploads (invoices, products, customers, journal entries) without explicit user approval in the current session.** Ask "Should I proceed with uploading N items?" and wait for a yes before each batch.
- **When the API rejects a payload, do not iterate on payload variations first.** The most common cause is missing prerequisite master data in Siigo Nube (the web app), which cannot be fixed via API. Diagnose prerequisites before retrying.

## Prerequisite Master Data

Creating invoices/documents via API requires these to **already exist and be active in Siigo Nube** (configured by the user in the web UI at siigo.com — most are not creatable via API):

- Document types — lookup: `GET /v1/document-types`
- Payment methods — lookup: `GET /v1/payment-types`
- Customers / third parties — must exist and be active
- Sellers / users — lookup: `GET /v1/users`
- Products / item codes — must be active
- Cost centers, warehouses, taxes, global discounts — if referenced

## Diagnosis Pattern

When a `POST /v1/invoices` (or similar) fails:

1. Call the relevant catalog lookup endpoint(s) above and confirm the IDs in your payload exist and are active.
2. If a required ID is missing from the catalog, stop and tell the user it must be created in the Siigo Nube web interface first — do not keep retrying the POST.
3. Only after catalogs are verified should you adjust payload shape.
