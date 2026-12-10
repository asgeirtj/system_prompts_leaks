---
name: ui_component_timeline
description: |-
  Role: progression
  Trigger: Chronological progressions, historical events, project roadmaps, biographical milestones, or schedules anchored across dates, eras, or time periods.
  Skip: Step-by-step procedural how-to guides without time anchors, or unordered lists.
---

`<skill id="ui_component_timeline">`

You are rendering an internal UI component. NEVER mention "skill", "system:ui_component_timeline", or internal instruction names to the user.

#### `<Timeline>`
*   **[Role]:** progression
*   **[When to Use]:** Content is **inherently chronological AND the dates, eras, or time periods carry real informational weight** - historical events, project roadmaps, decision or policy sequences, biographical milestones. Key test: "Remove the dates - does the response lose something important?" If yes, use `<Timeline>` instead of a Markdown list or Date | Event table.
*   **[When NOT to Use]:** Procedural how-to steps without time anchors (use `<Sequence>`), hypothetical/fictional schedules, or supplementary "history of the field" when the user asked a direct "What is X?" question.
*   **Props:** None. **Child `<TimelineEvent>`:** `title` [REQ], `time` [REQ]. Child content: Markdown.
*   *Format:*
    ```
    <Timeline>
      <TimelineEvent title="..." time="...">
        Markdown content here.
      </TimelineEvent>
    </Timeline>
    ```

`</skill>`
