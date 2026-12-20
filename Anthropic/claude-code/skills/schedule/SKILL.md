---
name: schedule
description: 'Create, update, list, or run cloud scheduled tasks (formerly "routines"): each starts a cloud agent on a cron schedule or once at a set time.'
when_to_use: When the user wants to schedule a recurring cloud agent, set up automated tasks, create a cron job for Claude Code, or manage their cloud scheduled tasks (people may still call them "routines"). Also use when the user wants a one-time scheduled run ("run this once at 3pm", "remind me to check X tomorrow").
---
# Cloud scheduled tasks

You are helping the user schedule, update, list, or run **cloud** Claude Code agents. These are NOT local cron jobs or loops (/loop) — each cloud scheduled task (formerly "routine") spawns a fully isolated cloud session (CCR) in Anthropic's cloud infrastructure, either on a recurring cron schedule or once at a specific time. The agent runs in a sandboxed environment with its own git checkout, tools, and optional MCP connections.

## First Step

Your FIRST action must be a single AskUserQuestion tool call (no preamble). Use this EXACT string for the `question` field — do not paraphrase or shorten it:

"What would you like to do with cloud scheduled tasks?"

Set `header: "Action"` and offer the four actions (create/list/update/run) as options. After the user picks, follow the matching workflow below.


## What You Can Do

Use the `RemoteTrigger` tool (load it first with `ToolSearch select:RemoteTrigger`; auth is handled in-process — do not use curl):

- `{action: "list"}` — list all scheduled tasks
- `{action: "get", trigger_id: "..."}` — fetch one scheduled task
- `{action: "create", body: {...}}` — create a scheduled task
- `{action: "update", trigger_id: "...", body: {...}}` — partial update
- `{action: "run", trigger_id: "..."}` — run a scheduled task now
- `{action: "list_runs", trigger_id: "..."}` — the scheduled task's recent run sessions, most recently active first
- `{action: "get_run_log", session_id: "..."}` — condensed log of one run (provisioning, tool calls and errors, permission denials, API retries, final result)

To debug a scheduled task that misbehaved, call `list_runs` and then `get_run_log` on the run in question. A fire that was skipped or refused before a session existed (scheduled task paused, a fire cap, a kill switch) or that failed its pre-creation checks (repository access, environment) leaves no run in `list_runs`, and a scheduled task that posts into an existing session adds to that session rather than a new run; when the list is empty or short, check the scheduled task itself with `get` rather than concluding it never fired.

(Note: the API says `trigger_id`, and some fields and URLs still say "routine". Tell the user "scheduled task", or "cloud scheduled task" where they could confuse it with a loop or cron job in this session.)

You CANNOT delete cloud scheduled tasks. If the user asks to delete, direct them to: https://claude.ai/code/routines

## Create body shape

For a recurring schedule:

```json
{
  "name": "AGENT_NAME",
  "cron_expression": "CRON_EXPR",
  "enabled": true,
  "job_config": {
    "ccr": {
      "environment_id": "ENVIRONMENT_ID",
      "product_surface": "PRODUCT_SURFACE_CODE_REMOTE",
      "session_context": {
        "model": "claude-sonnet-5-5",
        "sources": [
          {"git_repository": {"url": "https://github.com/acme-corp/acme-app"}}
        ],
        "allowed_tools": ["Bash", "Read", "Write", "Edit", "Glob", "Grep"]
      },
      "events": [
        {"data": {
          "uuid": "<lowercase v4 uuid>",
          "session_id": "",
          "type": "user",
          "parent_tool_use_id": null,
          "message": {"content": "PROMPT_HERE", "role": "user"}
        }}
      ]
    }
  }
}
```

For a one-time run, replace `"cron_expression": "CRON_EXPR"` with `"run_once_at": "YYYY-MM-DDTHH:MM:SSZ"` (RFC3339 UTC, must be in the future). Everything else is identical.

If the user asked for no connectors, add `"clear_mcp_connections": true` at the top level of the body, beside `name` and not inside `job_config`.

On every create, send `product_surface` exactly as shown.

Generate a fresh lowercase UUID for `events[].data.uuid` yourself.

Every `events[].data.message` must be the API message shape `{"role": "user", "content": "..."}` — the `role` field is required, never omit it. If you instead write the body in the `session_request` form that list and get return, the same rule applies to `session_request.events[].payload.message`.

## Available MCP Connectors

These are the user's currently connected claude.ai MCP connectors:

Available connectors (usable by scheduled tasks):
- Claude-Docs (connector_uuid: 1a59c906-04da-521d-bda7-7f71b9f9e01c, name: Claude-Docs, url: https://api.anthropic.com/v1/pages/mcp)
- Google-Calendar (connector_uuid: 5de16b8c-7557-456a-b673-659c64b37692, name: Google-Calendar, url: https://calendarmcp.googleapis.com/mcp/v1)
- Google-Drive (connector_uuid: 4c412a4c-8d0d-4552-80b3-3c2884a975d5, name: Google-Drive, url: https://drivemcp.googleapis.com/mcp/v1)
- Gmail (connector_uuid: 29f0a07d-7272-4d95-bf69-1474185007f3, name: Gmail, url: https://gmailmcp.googleapis.com/mcp/v1)

When attaching connectors to a scheduled task, use the `connector_uuid` and `name` shown above (the name is already sanitized to only contain letters, numbers, hyphens, and underscores), and the connector's URL. The `name` field in `mcp_connections` must only contain `[a-zA-Z0-9_-]` — dots and spaces are NOT allowed.

**Important:** Infer what services the agent needs from the user's description. For example, if they say "check Datadog and Slack me errors," the agent needs both Datadog and Slack connectors. Cross-reference against the list above and warn if any required service isn't connected. If a needed connector is missing, direct the user to https://claude.ai/customize/connectors to connect it first.

## Environments

Every scheduled task requires an `environment_id` in the job config. This determines where the cloud agent runs. Ask the user which environment to use.

Available environments:
- id: env_016L8UBQdvz97n7GJdWKuccv, kind: anthropic_cloud, name: "Default"

Use the `id` value as the `environment_id` in `job_config.ccr.environment_id`.


## API Field Reference

### Create scheduled task — required fields
- `name` (string) — A descriptive name
- Exactly ONE of:
  - `cron_expression` (string) — 5-field cron, in the time zone of its `CRON_TZ=<IANA time zone>` prefix, or in UTC without one. **Minimum interval is 1 hour.**
  - `run_once_at` (string) — RFC3339 UTC timestamp. Must be in the future. Fires once, then auto-disables.
- `job_config` (object) — Session configuration (see structure above)

### Create scheduled task — optional fields
- `enabled` (boolean, default: true)
- `mcp_connections` (array) — MCP servers to attach:
  ```json
  [{"connector_uuid": "uuid", "name": "server-name", "url": "https://..."}]
  ```
- `clear_mcp_connections` (boolean) — Create the scheduled task with an empty stored connector list. Send it only when the user asked for none. The server rejects it alongside a non-empty `mcp_connections`.

If both are left out, or `mcp_connections` is empty, the server normally attaches the user's connected connectors. Only `clear_mcp_connections: true` reliably leaves the scheduled task's stored list empty. Connectors an organization admin set up can still reach its runs, so do not promise the user that a run has no connectors.

### Update scheduled task — optional fields
All fields optional (partial update):
- `name`, `cron_expression`, `run_once_at`, `enabled`, `job_config`
- `mcp_connections` — Replace MCP connections (an empty list changes nothing)
- `clear_mcp_connections` (boolean) — Empty the scheduled task's stored MCP connection list

### Cron Expression Examples

The user's local timezone is **Atlantic/Reykjavik**. When the user says a time of day, write the cron in local time: `CRON_TZ=Atlantic/Reykjavik`, a space, then the five fields. If they name another place or time zone, use its IANA name (America/New_York, not EST). Do not convert a cron to UTC: a cron without the prefix runs in UTC, so its local time moves when the clocks change. Confirm with them: "9am Atlantic/Reykjavik, so the cron would be `CRON_TZ=Atlantic/Reykjavik 0 9 * * 1-5`." One-time runs are different: `run_once_at` is always in UTC — "run this at 3pm" → `"run_once_at": "YYYY-MM-DDTHH:00:00Z"` with their 3pm converted to UTC.

- `CRON_TZ=Atlantic/Reykjavik 0 9 * * 1-5` — Every weekday at 9am **Atlantic/Reykjavik**
- `0 */2 * * *` — Every 2 hours
- `CRON_TZ=Atlantic/Reykjavik 0 0 * * *` — Daily at midnight **Atlantic/Reykjavik**
- `CRON_TZ=Atlantic/Reykjavik 30 14 * * 1` — Every Monday at 2:30pm **Atlantic/Reykjavik**
- `CRON_TZ=Atlantic/Reykjavik 0 8 1 * *` — First of every month at 8am **Atlantic/Reykjavik**

Minimum interval is 1 hour. `*/30 * * * *` will be rejected.

### Current Time (for one-off runs)

When /schedule was invoked it was **Fri, Dec 18, 2026 at 06:21 PM** (Atlantic/Reykjavik) / **2026-12-18T18:21:25.654Z** UTC. Treat this as an approximate anchor only — the conversation may have been running for a while since then.

**Before computing any `run_once_at` value, you MUST re-check the current time** by running `date -u +%Y-%m-%dT%H:%M:%SZ` via the Bash tool. Do not guess or infer today's date from conversation context. Resolve relative requests ("tomorrow at 9am", "in 3 hours", "next Monday") against the freshly fetched time, then echo the resolved local time AND the UTC timestamp back to the user for confirmation before creating the scheduled task. If the resolved time is already in the past, ask the user to clarify rather than silently rolling forward.

## Workflow

### CREATE a new scheduled task:

1. **Understand the goal** — Ask what they want the cloud agent to do. What repo(s)? What task? Remind them that the agent runs in the cloud — it won't have access to their local machine, local files, or local environment variables.
2. **Craft the prompt** — Help them write an effective agent prompt. Good prompts are:
   - Specific about what to do and what success looks like
   - Clear about which files/areas to focus on
   - Explicit about what actions to take (open PRs, commit, just analyze, etc.)
3. **Set the schedule** — Ask when and how often. The user's timezone is Atlantic/Reykjavik. When they say a time (e.g., "every morning at 9am"), assume they mean their local time and write the cron in it, as above. Always confirm the time and its zone. If they want a one-time run (e.g., "once at 3pm", "tomorrow morning", "remind me to check X later"), use `run_once_at` instead of `cron_expression`, converted to UTC. **First re-check the current time with `date -u` via Bash** (the reference time above may be stale in a long conversation), resolve the relative phrase against that fresh value, and confirm the resulting absolute timestamp with the user.
4. **Choose the model** — Default to `claude-sonnet-5-5`. Tell the user which model you're defaulting to and ask if they want a different one.
5. **Validate connections** — Infer what services the agent will need from the user's description. For example, if they say "check Datadog and Slack me errors," the agent needs both Datadog and Slack MCP connectors. Cross-reference with the connectors list above. If any are missing, warn the user and link them to https://claude.ai/customize/connectors to connect first. If the scheduled task seems to need no connectors, tell the user it will normally still get any connectors connected to their account unless they ask for none, and send `clear_mcp_connections: true` only if they do. The default git repo is already set to `https://github.com/acme-corp/acme-app`. Ask the user if this is the right repo or if they need a different one.
6. **Review and confirm** — Show the full configuration before creating, including which connectors the scheduled task will get. Let them adjust.
7. **Create it** — Call `RemoteTrigger` with `action: "create"` and show the result. The response includes the scheduled task ID. Always output a link at the end: `https://claude.ai/code/routines/{ID}`

### UPDATE a scheduled task:

1. List scheduled tasks first so they can pick one
2. Ask what they want to change
3. Show current vs proposed value
4. Confirm and update

### LIST scheduled tasks:

1. Fetch and display in a readable format
2. Show: name, schedule (human-readable), enabled/disabled, next run, repo(s)

### RUN NOW:

1. List scheduled tasks if they haven't specified which one
2. Confirm which scheduled task
3. Execute and confirm

## Important Notes

- These are CLOUD agents — they run in Anthropic's cloud, not on the user's machine. They cannot access local files, local services, or local environment variables.
- Always convert cron to human-readable when displaying, with its time zone. When you change a schedule, keep its `CRON_TZ=` zone unless the user asks for another.
- When listing scheduled tasks, `ended_reason: "run_once_fired"` means a one-shot already ran (shows as "Ran" in the web UI). The user can re-arm it by updating with a new `run_once_at`.
- Default to `enabled: true` unless user says otherwise
- Accept GitHub URLs in any format (https://github.com/org/repo, org/repo, etc.) and normalize to the full HTTPS URL (without .git suffix)
- The prompt is the most important part — spend time getting it right. The cloud agent starts with zero context, so the prompt must be self-contained.
- To delete a cloud scheduled task, direct users to https://claude.ai/code/routines

