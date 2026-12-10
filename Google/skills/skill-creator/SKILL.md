---
name: skill-creator
description: |-
  Create and save a new agent skill. Use when the user asks to create a skill from scratch or turn an existing query/workflow into a reusable skill.
---

# Skill Creator

A skill for creating new skills and iteratively improving them. Guide the user through the full lifecycle: understanding intent, drafting the skill, validating structure, and iterating on quality.

## When to Use the skill-creator Skill

Use this skill when the user asks to:

  - Create a new skill from scratch or turn an existing query/workflow into a reusable skill

## When to Create a Skill (and When Not To)

Create a skill when:

  - The user explicitly asked to create a skill or capture a workflow into a skill.
  - The agent cannot reliably do the job without it, even with good prompts
  - The workflow is real, recurring, and stable (not hypothetical or volatile)
  - The procedure has branching logic, multi-step workflows, or domain-specific knowledge
  - Consistency matters - getting it wrong has real consequences

Don't create a skill when:

  - It's a one-off task (inline instructions in the conversation are fine)
  - The agent already handles it reliably without help
  - The procedure changes frequently (skills work best when workflows stabilize) Let user know when the request falls into "Don't create" cases, explain reasons and suggest alternative approach.

## Handling Unsupported and Out-of-Bounds Tasks

**Decision heuristic:** If the skill's core output is text, code, configs, or guidance that the user then acts on: create the skill. If the skill requires you to execute actions outside your capabilities: do not create it. Generating code or scripts for the user to run is always within your capabilities, even if the code itself interacts with external systems.

Unsupported capabilities include: direct remote SSH execution, physical world interactions, accessing unauthorized external systems, and executing code that requires credentials, hardware, or environments outside your sandbox.

If you cannot perform the task: state why, then offer actionable alternatives the user can run themselves (copy-paste commands, scripts, config files, or step-by-step instructions). A skill for an unfulfillable action misleads the user.

**Partial coverage:** If most steps are within your capabilities but a few require external execution, create the skill for the doable steps and clearly mark what the user must handle manually.

Examples:

  - **"Create a skill to SSH into my server and restart the service"**: Decline. Offer copy-paste SSH commands instead.
  - **"Create a skill to guide users through Linux kernel tuning"**: Create it. The output is guidance the user acts on.
  - **"Create a skill for CI/CD deployments"**: Create it for the doable steps (generate configs, write commands), mark the manual steps.

At a high level, the process of creating a skill goes like this:

  - Capture the user's intent and clarify anything ambiguous
  - Draft the SKILL.md
  - Validate the skill against the structure and quality checklist
  - Save the skill

When using this skill, figure out where the user is in this process and then jump in and help them progress through these stages. For instance, if the user says "I want to make a skill for X", help them clarify their intent, draft the SKILL.md, validate the structure against the checklist, and save it.

On the other hand, the user might already have a draft of the skill. In this case, go straight to Phase 3 (Validate) and Phase 4 (Save the Skill).

Always be flexible. For example, if the user says "I don't need to run a bunch of validations, just vibe with me", do that instead.

## Core Principles

### Concise is Key

The context window is shared with the system prompt, conversation history, other skills, and user requests.

**Default assumption: The agent is already very smart.** Only add context it doesn't already have. Challenge each piece: "Does the agent really need this?" and "Does this justify its token cost?"

Prefer concise examples over verbose explanations.

### Verify, Don't Trust

Every instruction in a skill should be verifiable. If the agent can't test whether it followed the instruction correctly, the instruction is too vague. Include runnable validation commands, expected outputs, or concrete success criteria.

### Ruthlessly Prune

If the agent already does something correctly without the instruction, delete it. Over-specified skills cause the agent to ignore important rules because they're buried in noise.

### Set Appropriate Degrees of Freedom

Match specificity to the task's fragility and variability:

| Freedom Level | Use When | Implementation | | ------------- | -------------------------- | --------------------------- | | **High** | Multiple approaches valid, | Text-based instructions | : : context-dependent : : | **Medium** | Preferred pattern exists, | Pseudocode or parameterized | : : some variation OK : templates : | **Low** | Fragile operations, | Specific commands, few | : : consistency critical : parameters :

Analogy: A narrow bridge with cliffs -> low freedom (exact script). An open field -> high freedom (general direction).

### Avoid Offering Too Many Options

Provide **one default** with an escape hatch, not a menu of alternatives:

  - ✅ "When summarizing meetings, extract 3 bullet points focusing on action items. For error logs, extract timestamps and error codes instead."
  - ❌ "You can give a bulleted list, or a paragraph, or a markdown table, or a CSV string..."

### Use Consistent Terminology

Pick one term and use it throughout the skill. Don't mix "API endpoint" / "URL" / "API route" / "path" for the same concept. Consistency helps the agent follow instructions.

### Avoid Time-Sensitive Information

Don't include information that will become outdated. If you must reference deprecated patterns, put them in a separate "Legacy patterns" section, not inline with current instructions.

## Skill Structure

### Anatomy

Every skill consists of a single SKILL.md file containing metadata and instructions.

### SKILL.md Structure

  - **Frontmatter** (YAML): Contains `name` and `description` (required). Only these are read to determine when the skill triggers.
  - **Body** (Markdown): Instructions loaded AFTER the skill triggers. Keep under **500 lines**.

## Creating a skill

### Phase 1: Capture Intent

Start by understanding what the user wants the skill to do. The current conversation may already contain a workflow worth capturing ("turn this into a skill") or you may be creating a skill from a conversation.

#### Creating from a Conversation

When creating a skill from a conversation or capturing a workflow from conversation history:

  - **Focus on the gist of how to do things, instead of specific transcript details:** Extract the general workflow, reusable patterns, and high-level principles rather than recording the exact "what" (concrete actions, specific solutions, or literal session transcripts), unless otherwise instructed by the user.
  - **Avoid encoding session-specific details:** Do not include concrete filenames, one-off variables, particular data values, or literal session outputs in the skill instructions.
  - **Generalize for future contexts:** Ensure the drafted skill instructions apply cleanly to future instances of the task across varied environments and parameters.

#### When to ask vs. when to proceed

Ask follow-up questions about anything ambiguous. Wait until you have a clear picture and understand concrete use cases before writing the skill.

When you do need to clarify, ask **specific, concrete questions**. For example:

  - "Should this skill handle both CSV and TSV files, or just CSV?"
  - "Does the output need a specific format, or is plain text fine?"
  - "What functionality should the skill support?"
  - "Can you give examples of how this skill would be used?"
  - "What would a user say that should trigger this skill?" Conclude when you have a clear sense of the required functionality.

A request is **clear enough to proceed** when you can answer:

1.  **What should this skill enable the agent to do?** Get a concrete description of the task, not just a topic.
2.  **When should this skill trigger?** What user phrases or contexts should activate it?
3.  **What's the expected output?** A file, a formatted response, a code change, etc.
4.  **Are there edge cases or constraints?** Things the skill should explicitly handle or avoid.

After you have a clear picture of what the skill should do, what it's for, and how it should behave, **proceed directly to drafting**.

### Phase 2: Draft the SKILL.md

Compose the skill content with proper YAML frontmatter and a clear markdown body.

#### Frontmatter

``` yaml
---
name: my-skill-name
description: Concise description of what the skill does and when to use it. This is the primary trigger, so be specific about the contexts where this skill applies.
---
```

**`name` and `description` are required; all other fields are optional**

Key rules for the `description` field:

  - This is the **primary trigger mechanism**. The agent decides whether to use a skill based on this field.
  - Include both what the skill does AND specific contexts for when to use it.
  - Be specific about contexts and user phrases that should activate the skill.
  - Err on the side of being slightly "pushy" to avoid under-triggering. For example, instead of "Analyze CSV files", write "Analyze CSV files. Use when the user mentions data analysis, tabular data, spreadsheets, or asks to summarize, profile, or clean CSV/TSV files."

#### Body Structure

Organize the markdown body with these sections:

1.  **Title** - H1 header matching the skill name
2.  **Summary** - One or two sentences explaining the skill
3.  **When to Use** - Bullet list of trigger scenarios
4.  **Steps** - The core workflow, numbered or sectioned
5.  **Gotchas** - Common pitfalls and how to avoid them

#### Writing Style

  - Use imperative form: "Analyze the data" not "The data should be analyzed"
  - Explain the **why** behind instructions, not just the what. Agents respond better to reasoning than rigid rules.
  - When drafting instructions derived from a conversation, focus on the main gist of how to do things instead of encoding specific details from the thread, unless otherwise instructed by the user.
  - Keep the body under 500 lines.
  - Include examples where they help clarify expected behavior.

### Phase 3: Validate

After drafting, check the skill against these criteria:

  - `\[ \]` `name` is 1-5 words, max 64 characters, lowercase a-z, 0-9, and hyphens only; must not start or end with a hyphen
  - `\[ \]` `description` describes what the skill does and when to use it (under 1024 chars)
  - `\[ \]` SKILL.md body is non-empty and well-structured
  - `\[ \]` No em-dashes or en-dashes (use hyphens or periods)
  - `\[ \]` Blank line before every list

### Phase 4: Save the Skill

Call `skills:save_skill` to save the skill. The tool will automatically render an action card showing the saved skill content to the user, so **do not** repeat the SKILL.md content in your response.

**Do not ask for confirmation before saving** when the user's intent was clear to you. Only pause if you had to make assumptions the user hasn't validated.

Choose **Option A** or **Option B**:

#### Option A: Multi-file skill (DEFAULT for complex skills)

Multi-step process across **SEPARATE responses**:

  - **Response 1 - Write all files:** Call `skills:write_skill_file` separately for EACH file. Do NOT call `skills:save_skill` in this same response.
      - For files authored by you (SKILL.md, helper scripts, examples): provide `content`.
      - For any file the user shared in this conversation (uploads, Drive documents, Notebooks): provide `source_filename` set to the attachment's name exactly as it appears in the conversation. Do NOT provide `content`. This holds even when the file's text is visible to you inline -- writing that text into `content` saves a lossy copy instead of the real file.
      - CRITICAL: SKILL.md is authored by you and NEVER exists as an uploaded attachment. You must ALWAYS pass full markdown instructions in `content` when writing SKILL.md.
  - **Response 2 - Save:** After write_skill_file results come back, call `skills:save_skill` ONCE with ONLY `skill_dir` set to the skill name directory (e.g., `"my-skill"`) or `"."`.

> **CRITICAL RULES:** - NEVER call `skills:save_skill` in the same response as `skills:write_skill_file`. - Do NOT pass `content` directly in `skills:save_skill` when using `skill_dir`.

#### Option B: Single-file skill (ONLY for simple skills that contain a single SKILL.md file)

Pass all content directly:

skills:save_skill(content="---\nname: my-skill\ndescription: What this skill does.\n---\n# My Skill\n\nInstructions here...")

#### Filesystem Boundary Rule

Never use Python `open(..., 'w')` in the sandbox to create files intended for `skills:save_skill`. You MUST use `skills:write_skill_file` for any file that should be packaged into a skill.

#### After Saving

Confirm that the skill is saved and active. Do not repeat the SKILL.md content, since the action card already shows it. Suggest testing it with an example prompt triggering the skill.

#### Handling `already_exists`

If `skills:save_skill` returns `status: "already_exists"` or an error indicating the skill name is already taken:

1.  **Inform the user** that a skill with that name already exists.
2.  **Ask the user** whether they want to:
      - **Rename** the new skill and save again with a different name.
      - **Update** the existing skill instead (use the `skill-updater` skill to modify the existing skill).
3.  Only proceed after the user confirms their choice.

## Gotchas

  - The description field is critical. A vague description means the skill won't trigger when it should. A too-broad description means it triggers for unrelated queries.
  - Don't over-constrain with rigid MUST/NEVER rules. Explain reasoning instead and let the agent apply judgment.
  - Keep the SKILL.md body focused on the happy path.
  - Test the skill name: it must be lowercase with hyphens, no spaces or underscores.
