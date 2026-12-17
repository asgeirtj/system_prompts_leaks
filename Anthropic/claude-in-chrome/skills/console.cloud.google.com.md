# Google Cloud Console Skill

## Critical Rules

1. **Confirm every security-sensitive action individually.** Before executing org policy changes, IAM role grants/revocations, service account key creation, firewall edits, or any security/compliance configuration, ask the user explicitly (e.g., "Should I enable org policy X on project Y?"). Never batch or silently apply these — each one needs its own confirmation even if the user gave a general go-ahead earlier.

2. **Diagnose network isolation early.** Sandboxed/agent browser environments frequently cannot reach Cloud SQL, private VPC endpoints, or run DDL against managed databases from the Console. If a SQL/DDL execution or connection fails once with a network/timeout error, do not retry variations — tell the user the environment is network-isolated and hand them the exact script/command to run locally (or via their own Cloud Shell).

3. **Verify the active project before acting.** The project picker (top bar) governs almost every page. Resources created in the wrong project are hard to undo. Check it matches the user's intent before any create/delete.

4. **Destructive ops need explicit confirmation.** Deleting projects, buckets, instances, datasets, or disabling APIs requires the user to say yes to that specific resource by name.

## Navigation

Keyboard shortcuts (press `?` to see all):

- `/` — search products, pages, and resources (fastest way to reach any service)
- `.` — open the main navigation menu
- `Ctrl+O` (Windows/Linux) or `Cmd+O` (Mac) — open project picker
- `G` then `S` — activate Cloud Shell
- `G` then `N` — open notifications panel
- `G` then `H` — open help menu

Prefer `/` search over clicking through the hamburger menu — type the service name (e.g., "BigQuery", "IAM", "Cloud Run") and press Enter.

## URL Patterns

Append `?project=PROJECT_ID` to any Console URL to deep-link into a specific project:

```
https://console.cloud.google.com/iam-admin/iam?project=PROJECT_ID
https://console.cloud.google.com/apis/credentials?project=PROJECT_ID
```

Storage browser:

```
https://console.cloud.google.com/storage/browser/BUCKET_NAME
https://console.cloud.google.com/storage/browser/_details/BUCKET_NAME/OBJECT_NAME
```

## Cloud Shell

`G` then `S` opens an in-browser terminal with `gcloud` pre-authenticated. For multi-step CLI work (gcloud, bq, gsutil, kubectl), prefer Cloud Shell over clicking through wizard UIs — it is faster and the commands are reviewable. If Cloud Shell itself cannot reach the target (private IP / VPC-SC), fall back to giving the user a local script per Rule 2.
