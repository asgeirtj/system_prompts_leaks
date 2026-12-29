# Recurring brief runs

- Script: `python3 /opt/muse/skills/business-brief/scripts/brief_diff.py`. Below, `brief_diff.py <verb>` means that command with `--job-id <id>` (or `--state <path>`).
- Proceed only when the schedule's pinned business is in context: the pinned exact reference, plus one concrete fact about the business. Otherwise, stop before reading sources and record the run as failed, not quiet.
- Autonomous mode: no user present. Ask nothing, present no options, wait for nobody. A question that needs the user stops the run.

## Each run

- Run only from the schedule's pinned choices: exact reference, sources, cadence, time, time zone, days, and delivery. Use the pinned reference even if the business in focus changed: the user approved that business and account, so re-resolving it from the current focus or a name match could brief one they didn't choose.
- Check current access first, then read fresh evidence; the preview's reads describe an earlier day. Follow [brief sources](sources.md) and [Business Brief](../SKILL.md). Check the brief history before choosing the finding by running `brief_diff.py diff` (see Brief history below). Report a change only if the script marks it comparable and it changes the next step or decision; give both values and windows. A missing figure is not zero. Hand the finding to the main agent through the normal handoff. It checks the chat for what the owner already heard and honors their notification choices. When reporting `since_earliest`, use that baseline's own reporting window. `previous_window` describes the last read, which may cover a different period. `since_earliest` uses its own comparable flag. The comparison with the latest read can be incomparable even when the earlier baseline is valid.

- At most one brief per job and local reporting period.
- Keep quiet only when every required source was checked, nothing useful changed (weigh `since_earliest`, the change since the earliest record), and the user chose quiet days. A required source that could not be checked is not a quiet success: say what could not be checked, without implying all is well. When a required connection is missing or needs reconnecting, report the run as blocked on that connector, so the owner hears what could not be checked and the brief pauses until it is reconnected.
- Change nothing about the schedule during a run. A request to change time, cadence, or days follows [setting up a recurring brief](setup.md) and updates the same schedule. Save no live results to memory.

## Brief history

- JSON state, one file per job: `~/workspace/scheduled_state/{job_id}.json`. Only the script reads or writes it. Run `brief_diff.py read` at the start of each run. A missing file is an empty baseline: create nothing until a read succeeds. History covers autonomous runs only; do not record interactive previews or briefs.
- Before choosing, run `brief_diff.py diff --input -` with observations in JSON on stdin. It returns one JSON object with a top-level `ok` field: per-figure statuses (`new`, `unchanged`, `changed`, `incomparable`, `recorded`) and deltas for comparable numeric figures. Use its deltas; judge yourself whether a change is meaningful. If it returns `ok: false`, say the history was unavailable and do not treat a missing figure as no change.
- After diff, once the source reads succeed, run `brief_diff.py record --input - --business-ref <pinned reference>` with the date, source, window, figures, `called_at`, `data_through`, and last-seen ids in JSON on stdin. The script caps the history at 7 entries, drops the oldest, and updates the watermarks. A run whose reads failed makes no `record` call. If `record` returns `ok: false`, exits nonzero or prints no JSON, say it failed in the handoff.
