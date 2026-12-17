# Shopify Admin Skill

## Navigation

- Deep-link instead of clicking through the left nav: `/store/{name}/products`, `/store/{name}/orders`, `/store/{name}/customers`, `/store/{name}/products/{id}`, `/store/{name}/orders/{id}`, `/store/{name}/discounts`.
- `Ctrl+K` (Windows/Linux) or `Cmd+K` (Mac) opens global admin search — fastest way to find a product, order, or customer by name, SKU, or order number.

## Critical Rules

1. Tables load asynchronously after filtering or navigation — `wait` briefly before screenshotting so the rows are populated.
2. **Do not attempt product-image uploads.** `file_upload` fails almost every time on this site; tell the user to upload the image themselves and continue once they confirm.
3. For bulk reads of a product/order list, prefer `javascript_tool` against the rendered table over a screenshot-and-scroll loop.
