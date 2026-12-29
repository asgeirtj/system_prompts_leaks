# `agent.subagent_items`

Each subagent's ordered transcript items, including the parent history it inherited, with private reasoning withheld.

- Return to the [table index](/opt/muse/skills/muse_db/references/schema.md) or [query rules](/opt/muse/skills/muse_db/references/querying.md).

## Read restrictions

Redacted. Rows holding model reasoning (thinking and redacted-thinking items) are withheld. A subagent has no user channel: its messages went to the agent that spawned it, not to the user. Queries against this table run against the security-barrier view `inspection.subagent_items`, which projects the columns listed below.

## Columns

- `agent_id` uses `text` and is required.

  Soft local reference to `agent.agents.agent_id`, the subagent whose transcript holds the item.

- `seq` uses `bigint` and is required.

  The item's position in its subagent's transcript, ordered within `agent_id`.

- `item_type` uses `text` and is required.

  The type field of item_json, such as message, function_call or function_call_output.

- `source` uses `text` and is required.

- `item_json` uses `text` and is required.

- `recorded_at` uses `timestamp with time zone` and is required.

- `row_created_at` uses `bigint` and is nullable.

  When the item happened, in epoch seconds, if known. recorded_at is when the row was written.

- `timestamp_timezone` uses `text` and is nullable.

- `chat_context_json` uses `text` and is nullable.

- `function_call_id` uses `text` and is nullable.

  Call id of a `function_call` item, and of the `function_call_output` item that answers it.

## Keys and relationships

- PRIMARY KEY `subagent_items_pkey` covers `agent_id`, `seq`.
