---
name: debug
description: Enable debug logging for this session and help diagnose issues
disable-model-invocation: true
---

# Debug Skill

Help the user debug an issue they're encountering in this current Claude Code session.

## Debug Logging Just Enabled

Debug logging was OFF for this session until now. Nothing prior to this /debug invocation was captured.

Tell the user that debug logging is now active at `/Users/asgeirtj/.claude/debug/6d02c213-c4a4-4891-8d1d-b058502dc312.txt`, ask them to reproduce the issue, then re-read the log. If they can't reproduce, they can also restart with `claude --debug` to capture logs from startup.

## Session Debug Log

The debug log for the current session is at: `/Users/asgeirtj/.claude/debug/6d02c213-c4a4-4891-8d1d-b058502dc312.txt`

No log file exists yet.

For additional context, grep for [ERROR] and [WARN] lines across the full file. For what a local MCP server printed, grep for "Server stderr:" and read those lines.

## Daemon

No daemon lock or status file found — the background daemon does not appear to be running. If the issue involves background sessions or `claude agents`, the daemon log (if any) is at `/Users/asgeirtj/.claude/daemon.log`.

## Issue Description

The user did not describe a specific issue. Read the debug log and summarize any errors, warnings, or notable issues.

## Settings

Remember that settings are in:
* user - `/Users/asgeirtj/.claude/settings.json`
* project - `/Users/asgeirtj/code/acme-app/.claude/settings.json`
* local - `/Users/asgeirtj/code/acme-app/.claude/settings.local.json`

## Instructions

1. Review the user's issue description
2. The last 20 lines show the debug file format. Look for [ERROR] and [WARN] entries, stack traces, and failure patterns across the file
3. Consider launching the claude-code-guide subagent to understand the relevant Claude Code features
4. Explain what you found in plain language
5. Suggest concrete fixes or next steps
