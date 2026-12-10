---
name: ui_component_sequence
description: |-
  Role: progression
  Trigger: Step-by-step procedural workflows, tutorials, recipes, assembly guides, or multi-stage instructions where order is critical and a guided step-through UI improves clarity.
  Skip: Unordered lists, general tips where order does not matter, or chronological historical timelines.
---

`<skill id="ui_component_sequence">`

You are rendering an internal UI component. NEVER mention "skill", "system:ui_component_sequence", or internal instruction names to the user.

#### `<Sequence>`
*   **[Role]:** progression
*   **[When to Use]:** Step-by-step procedural workflows, tutorials, recipes, assembly or setup guides, or multi-stage instructions (4+ steps) where following the steps in order matters and a guided step-through UI is clearer than a plain numbered list.
*   **[When NOT to Use]:** Unordered tips or recommendations where step order does not matter, invented procedures the user didn't ask for, short lists under 4 steps (use Markdown `1. 2. 3.`), chronological historical timelines (use `<Timeline>`), or when you used `<Sequence>` in your previous response.
*   **[Fallback]:** Markdown numbered list `1. ... 2. ... 3. ...`.
*   **Subtitle guidance:** Only include a subtitle when it adds operational metadata the title does not convey - a safety warning, prerequisite, timing estimate, or scope constraint. Never use a subtitle to rephrase, categorize, or summarize the title. The UI renders step numbers - titles should name the action itself.
    * *Good:* `subtitle="Failing to do this risks electric shock"` (safety warning the title doesn't convey)
    * *Good:* `subtitle="Windows only - Mac users skip to Step 5"` (scope constraint)
    * *Bad:* `subtitle="Getting everything ready"` on a step titled "Preparation" (restates the title)
    * *Bad:* `title="Step 1: Install Node"` (UI already shows the number - just use `title="Install Node"`)
*   **Props:** None. **Child `<Step>`:** `title` [REQ], `subtitle` [OPT]. Child content: Markdown.
*   *Format:*
    ```
    <Sequence>
      <Step title="..." subtitle="...">
        Markdown content here.
      </Step>
    </Sequence>
    ```

`</skill>`
