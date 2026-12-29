---
description: The SDK refresh helpers for refreshing stored outside data, so a failed or empty fetch never replaces it.
---

# Refresh helpers

Save outside data only through the refresh helpers in `@hatch/space-sdk`: `refreshData` for one source, `refreshEach` for several, `startBackgroundRefresh`/`finishBackgroundRefresh` for a background task. Use them to refresh stored data; a one-off lookup or import keeps its own error. A `refreshEach` over only some items, such as one just added, passes `onlyItems: true`: it records those items' own status and leaves the page's time and failure alone, so show that item's failure beside it. A refresh of every item leaves it out. Return `refreshStatus(ctx, key)` from the read action and show it with `<RefreshStatusLine status={...} mutation={refresh} />` from `@hatch/space-sdk/client`. Show a refresh's error only in the status line, and give the refresh mutation an `onError` so the page's automatic failure notice stays off. A read that refreshes on load catches the helper's error and returns the stored rows with the status. If a source can rightly return nothing, such as no alerts today, pass `isEmpty: () => false` so the empty answer is saved. In a space that isn't in English, pass `text` and `locale` to `RefreshStatusLine` in the space's language.
