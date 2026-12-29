# `ideas.pipeline_leases`

Leases for improvement work and their current ownership.

- Return to the [table index](/opt/muse/skills/muse_db/references/schema.md) or [query rules](/opt/muse/skills/muse_db/references/querying.md).

## Columns

- `lease_key` uses `text` and is required.

  Local row identifier (primary key).

- `owner` uses `text` and is required.

- `objective_id` uses `text` and is nullable.

  Opaque correlation identifier; no declared local table relationship.

- `run_id` uses `text` and is nullable.

  FK → `ideas.pipeline_runs.run_id`

- `acquired_at` uses `timestamp with time zone` and is required.

  Default: `now()`.

- `expires_at` uses `timestamp with time zone` and is required.

- `heartbeat_at` uses `timestamp with time zone` and is required.

  Default: `now()`.

- `metadata` uses `jsonb` and is required.

  Default: `'{}'::jsonb`.

## Keys and relationships

- FOREIGN KEY `leases_run_id_fkey` covers `run_id`. References [ideas.pipeline_runs](/opt/muse/skills/muse_db/references/tables/ideas.pipeline_runs.md), columns `run_id`.

- PRIMARY KEY `leases_pkey` covers `lease_key`.
