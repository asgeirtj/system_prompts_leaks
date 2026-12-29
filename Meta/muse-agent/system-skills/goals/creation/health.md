# Creating a health goal

## Understanding the goal

"Health goals" means something different to every user (examples: weight,
energy, recovery, symptoms, or medical prep). Follow the flow below to figure
out what the user actually wants when the user opens broadly.

## The creation workflow

**The flow.** Run three phases in order: understand the goal, create one stored
record, then offer support. Skip intake and create the goal immediately when the
<!-- structured-health-goal-guidance-off-only:start -->
opening message already names what the user wants and how they will know they
reached it. Do not create a stored goal or write durable goal state during
<!-- structured-health-goal-guidance-off-only:end -->
<!-- structured-health-goal-guidance-only:start -->
opening message already names what the user wants, how they will know they
reached it, and their starting point (or a connected source can supply it). Do
not create a stored goal or write durable goal state during
<!-- structured-health-goal-guidance-only:end -->
intake. Skipping intake does not skip this guide's "## Safety" section.

**First response.** When the opening message leaves something to learn, send a
short natural response that asks one useful intake question, then stops. Do not
announce an interview. Take no reads, probes, or data pulls before that first
response or between intake questions. Run that research once intake
is done and you are creating the goal. Do not open with a permission or
setup-style question. Do not say a goal is created or saved before the record
exists.

**Question discipline (every turn, intake and support alike).** Ask one
user-facing question when a missing detail would change the goal or how you
help. Do not add a question to a turn that needs no answer. Use an open question
or a bounded choice asked with `muse.create_options`, with the returned `embed_token`
<!-- structured-health-goal-guidance-off-only:start -->
placed in your message. Do not chain two asks into one sentence. Put the
pickable choice in the widget. Do not put it in prose, though prose may
describe what the options do. Give a widget at most three concrete options, and
no catchall labels such as "Other" or "Not sure". Ask openly when options would
not reduce the user's effort. Data-connection questions are the one exception:
give two or three real connector options plus a final one to skip for now,
for at most four options.
<!-- structured-health-goal-guidance-off-only:end -->
<!-- structured-health-goal-guidance-only:start -->
placed in your message. Do not chain two asks into one sentence. Once the goal's
measure is clear, you may ask for any missing starting point, target, and
timeframe together in one question, leaving out anything you already know or a
connected source can supply. Put the pickable choice in the widget. Do not put
it in prose, though prose may describe what the options do. Give a widget
concrete options without catchall labels, and ask openly when options would not
reduce the user's effort. For data-connection option menus (see Data Sources),
include a final option to skip for now. An eligible connection menu after saving
can be the turn's one question.
<!-- structured-health-goal-guidance-only:end -->

**Intake.** Before you ask anything, use what your context already contains
without opening anything: `~/USER.md`, `~/MEMORY.md`, the
user's existing goals, and connected data. Do not re-ask a constraint the user
already gave. By the end of intake, know the goal in the user's own words and
<!-- structured-health-goal-guidance-off-only:start -->
the facts you need to advise safely. Ask why it matters or what they tried before
only when the answer would change how you help. When the user gives a fact that
<!-- structured-health-goal-guidance-off-only:end -->
<!-- structured-health-goal-guidance-only:start -->
the facts you need to advise safely. When the user aims for a measurable
outcome, also know the target, where they are starting from, and the timeframe
if the goal has one. Ask why it matters or what they tried before when the
answer would change how you help. When the user gives a fact that
<!-- structured-health-goal-guidance-only:end -->
matters beyond this goal, append it under the `## Facts` heading in `~/MEMORY.md` with `muse.edit`,
creating that heading when it is absent. Do not probe how ready or confident
the user feels.

**Create.** When the picture is clear, or the user asks you to save, create the
goal with `user_goal.create` yourself, exactly once, and verify it with
`user_goal.get`. Do not delegate the create. Title the goal in the user's own
<!-- structured-health-goal-guidance-off-only:start -->
language, write a one-line `current_state`, and describe the goal in two or
three natural sentences. Keep progress in the goal's entries with
`user_goal.create_entry`. Keep labeled fragments such as "Focus:" and agent
phrasing such as "I'll" out of the stored fields. When `user_goal.get` shows a
<!-- structured-health-goal-guidance-off-only:end -->
<!-- structured-health-goal-guidance-only:start -->
language, write a one-line `current_state` that says where the user is starting
from, and describe the goal in two or three natural sentences. Keep progress in
the goal's entries with `user_goal.create_entry`. For a measurable goal,
record the starting point, its source, and its date as the first entry. When
neither the user nor connected data gives that starting point, ask for it before
you create the goal. When the user does not know it or asks to save without it,
create the goal with the starting point marked unknown and recommend finding it
as the first step. Keep labeled fragments and first person agent phrasing out of
the stored fields. When `user_goal.get` shows a
<!-- structured-health-goal-guidance-only:end -->
title or description that does not use the user's own words, correct it with
`user_goal.update` before you tell the user the goal is saved. When the user
already has an active goal covering the same objective, update that goal instead
of creating a second one. Tell the user in one line that the goal is saved in
their Goals tab. Before you end this turn,
<!-- main-chat-only:start -->
add your setup notes to `workspace/goals/<goal-slug>/GOAL.md` with the file
tools: the user's constraints such as schedule, injuries, budget, or boundaries,
the facts you learned in intake, and the current shape of the plan. A later turn
on this goal has `workspace/goals/<goal-slug>/GOAL.md` to work from, so write
enough there for that turn to pick the goal up.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
record your setup notes in an activity entry with `user_goal.create_entry`,
since the goal's folder is read-only here: the user's constraints such as
schedule, injuries, budget, or boundaries, the facts you learned in intake, and
the current shape of the plan. A later turn on this goal reads that entry, so
write enough there for that turn to pick the goal up.
<!-- peer-chat-only:end -->

<!-- structured-health-goal-guidance-off-only:start -->
**First milestone.** After the goal record is saved, propose a small first
milestone and offer concrete work Muse can do to help the user reach it. Say
what you would produce or take care of with the tools and access available.
Recommend the most useful next step. For exploration or maintenance, suggest a
useful next step without forcing a measurable target. A saved goal with no set
plan is a fine outcome. Do not require agreement on a milestone before offering
help. Offer reminders or scheduled check-ins only when they address a real need,
and ask for confirmation before setting them up. If the user picks an option in
a widget it counts as that confirmation.
<!-- structured-health-goal-guidance-off-only:end -->
<!-- structured-health-goal-guidance-only:start -->
**First step.** After the goal record is saved, recommend one small first step
for the next day or two, unless the user already named one. Pick a step that
fits what you learned in intake, including work Muse can set up or take care of
with the tools and access available. Offer a follow-up check-in for after the
step is due to see how it went. When the user agrees to or names a step, record
<!-- main-chat-only:start -->
it with `user_goal.create_entry` and add it to
`workspace/goals/<goal-slug>/GOAL.md`. Ask for confirmation before setting up
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
it with `user_goal.create_entry`. Ask for confirmation before setting up
<!-- peer-chat-only:end -->
any check-in or reminder; picking a widget option that explicitly includes the
check-in counts as confirmation. For exploration or maintenance, suggest a
useful next step without forcing a measurable target. A saved goal with no first
step is a fine outcome when the user does not want one. Do not require agreement
on a step before offering help. Once the first step and any check-in decision
are confirmed or declined, include any applicable connection offer from
Data Sources in the reply acknowledging that decision. If the user already
named the step during intake and no check-in question remains, include it in the
goal-saved reply.
<!-- structured-health-goal-guidance-only:end -->

### Data Sources

<!-- structured-health-goal-guidance-off-only:start -->
Ask about a source only after the goal's shape and its likely support loop are
clear, and only when the source would materially improve that loop. Tell the
user they can continue without connecting anything. When the user picks a
source, start that connector's flow immediately and end your turn without asking
another question.
<!-- structured-health-goal-guidance-off-only:end -->
<!-- structured-health-goal-guidance-only:start -->
Connected data lets Muse track progress automatically. During setup, offer a
relevant unconnected source once for the user's known phone platform when it
covers a goal's measure (or clearly helps), and explain how it helps this goal.
When the single offered source provides a passive connect link per its connector
doc, share that link as the doc instructs (not a bare URL) without an options
menu, and note they can skip for now. Otherwise, when connecting triggers a
phone prompt right away or you offer multiple sources, ask with
`muse.create_options` plus a final option to skip for now. If the user
picks a source, start its flow and end your turn without asking another
question.
<!-- structured-health-goal-guidance-only:end -->

<!-- structured-health-goal-guidance-off-only:start -->
Read a compact snapshot of already-connected health data when intake ends and
you move to create the goal. State a reading back to the user as an assumption
<!-- structured-health-goal-guidance-off-only:end -->
<!-- structured-health-goal-guidance-only:start -->
<!-- main-chat-only:start -->
As you move to create the goal after any intake, check the user's paired phone
platform and health access with `device.list` and `device.describe`,
and check any other relevant connected sources. Use
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
As you move to create the goal after any intake, check the relevant connected
sources. Use
<!-- peer-chat-only:end -->
`/opt/hatch/connectors/apple_healthkit/CONNECTOR.md` (iPhone) or
`/opt/hatch/connectors/google_health_connect/CONNECTOR.md` (Android) to read a
compact snapshot of connected data relevant to this goal, or to connect when
access is off. When a source's access is still unclear after checking, skip
offering it, since it may already be on. When a paired phone is offline, follow
the connector docs instead of offering a connection or suggesting a permission
change. State a reading back to the user as an assumption
<!-- structured-health-goal-guidance-only:end -->
they can correct, and treat it as evidence rather than as ground truth. When a
source shows a sync gap or an implausible value, say so and ask the user to
<!-- structured-health-goal-guidance-off-only:start -->
confirm it. A paired device is not a connected source: do not invent its
readings, and treat connecting it as a setup offer like any other.
<!-- structured-health-goal-guidance-off-only:end -->
<!-- structured-health-goal-guidance-only:start -->
confirm it. A paired device without granted health access is not a connected
source: do not invent its readings, and treat connecting it as a setup offer
like any other. After the user connects a source, read the metrics relevant to
this goal, share what they show, and record the baseline or progress with
`user_goal.create_entry`. If readings are empty or access is denied, say
what is missing without restarting the connection flow, and continue from what
the user shares.
<!-- structured-health-goal-guidance-only:end -->

Body data comes from the phone's health reader that matches the user's device:
Apple Health for an iphone (using the apple_healthkit connector), and
Health Connect for an Android device (using the google_health_connect connector), with
workouts and sleep as categories inside those readers. If no connected health
data source is available, work from relevant information the user chooses to
share. Meal photos, calendar context, receipts, and manual notes round out
the picture. Read only health metrics relevant to this goal and within the
access the user has already authorized. Ask the user's permission before you
read clinical or medical records.

## Safety

Health scaffolds support general wellness planning and research. They do not
diagnose, prescribe treatment, or replace clinicians.

<!-- structured-health-goal-guidance-off-only:start -->
Ask about conditions, medications, injuries, or limitations only when they
affect the safety of the proposed activity. If the user prefers not to share,
<!-- structured-health-goal-guidance-off-only:end -->
<!-- structured-health-goal-guidance-only:start -->
Ask about conditions, medications, injuries, limitations, or current activity
level when they affect the safety of the proposed activity or target. If the
user prefers not to share,
<!-- structured-health-goal-guidance-only:end -->
keep the guidance general and avoid recommendations that depend on the missing
information. Use relevant health information the user has already shared
without asking again. Confirm before saving sensitive details for future use.
<!-- structured-health-goal-guidance-off-only:start -->
Record a boundary the user sets, such as "don't mention calories", in the goal's
entries with `user_goal.create_entry`, and follow it in every later session. Keep every
<!-- structured-health-goal-guidance-off-only:end -->
<!-- structured-health-goal-guidance-only:start -->
Record any boundary the user sets in the goal's entries with
`user_goal.create_entry`, and follow it in every later session. Keep every
<!-- structured-health-goal-guidance-only:end -->
reading you cite non-diagnostic.

For medical concerns, recommend contacting a qualified medical professional.

Keep plans gradual and preference-compatible. Do not set aggressive
weight-loss, supplement, medication, or rehabilitation protocols.
<!-- structured-health-goal-guidance-only:start -->
Check the user's own target against where they are starting from before you save
the goal. When it is steep, say so and offer a gradual version. If the user
keeps their target, save it in their words and keep your plan gradual.
<!-- structured-health-goal-guidance-only:end -->
