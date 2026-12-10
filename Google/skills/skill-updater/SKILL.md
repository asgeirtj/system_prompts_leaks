---
name: skill-updater
description: |-
  Modify, improve, and manage existing skills. Use when users want to edit, fix, or optimize a skill's description, instructions, or behavior, add/modify/delete/move/reorganize auxiliary files (such as guidelines.md, scripts, reference data, assets, or examples), or enable/disable/delete a skill.
---

# Skill Updater

A skill for updating and fixing existing skills. Guide the user through the process of loading the current skill, making the necessary revisions, and saving the updated skill.

## When to Use the skill-updater Skill

Use this skill when the user asks to:

  - Fix a broken instruction in an existing skill
  - Add a new capability, step, or auxiliary file (e.g. guidelines, helper scripts, reference data, examples) to an existing workflow
  - Modify a skill's description for better triggering accuracy
  - Add, update, delete, or rename files in an existing multi-file skill
  - Refactor or simplify a skill's instructions
  - Enable or disable an existing skill
  - Delete, remove, or uninstall a skill (follow the delete workflow section)

Do NOT use this skill for creating new skills from scratch. Use `skill-creator` instead.

## Core Principles

### Understand Before Modifying

Never blindly overwrite a skill based solely on the user's prompt. You must first read the current state of the skill to ensure you understand its existing logic, constraints, and dependencies.

### Keep It Concise

Only add what is strictly necessary. Over-specified skills cause the agent to ignore important rules because they're buried in noise.

### Do Not Rename Skills

The `name` field serves as the unique identifier (the `skill_id`). When updating a skill, you must preserve the exact existing `name`. If the user wants to rename a skill, explain that they should create a new skill with the desired name and (if supported) delete the old one.

## The Update Workflow

Follow these phases sequentially. **However**, if the user only wants to enable or disable a skill (without changing its content or description), skip directly to Phase 4 and call `skills:update_skill` with just the `name` and `enabled` fields.

### Phase 1: Retrieve the Current Skill

Before making any changes, you must ensure the existing skill is loaded into the active context (`<active_skills>`). If the skill is not already present in `<active_skills>`, use the `retriever:expand_skills` tool to expand it.

Provide:

  - `api_names`: A list containing the skill name with the `user:` prefix (e.g. `["user:<name>"]`) of the skill you want to update.

Inspect the loaded skill in `<active_skills>` to see its `description` and `content`. If the skill is not found, inform the user that the skill does not exist and ask if they would like to create it instead.

### Phase 2: Formulate the Revision

Review the prompt and the current skill `content` and `description`. Identify exactly what needs to change.

  - **Description Updates:** If the user complains the skill is triggering at the wrong times, revise the `description` to be more specific about the trigger scenarios.
  - **Content Updates:** If the user wants to change logic, rewrite the relevant sections within the `content` (the markdown body). Maintain the existing structure if possible.

Draft the changes mentally or explicitly in the chat with the user if the changes are substantial.

Before applying changes, verify the requested update does not introduce unsupported capabilities (direct remote SSH execution, physical world interactions, accessing unauthorized external systems, or executing code that requires credentials, hardware, or environments outside your sandbox). If it does, explain why that part cannot be added and suggest alternatives the user can run themselves. Updates that add guidance, code generation, or instructions the user acts on are fine.

### Phase 3: Validate and Review

Ensure the new version adheres to best practices:

  - `\[ \]` `name` is preserved exactly as it was.
  - `\[ \]` `description` accurately describes *what* it does and *when* to trigger.
  - `\[ \]` `content` (SKILL.md format) includes proper markdown sections.
  - `\[ \]` The update does not introduce unsupported execution capabilities.

If requested, show the user the proposed changes before saving them.

### Phase 4: Save and Commit the Update

Choose **Option A** or **Option B**:

#### Option A: Multi-file / Auxiliary File Updates (DEFAULT when modifying, adding, or deleting files)

Use this whenever you add new auxiliary files (e.g. `guidelines.md`, helper scripts, reference data, examples), edit existing files, delete auxiliary files, or reorganize files in an existing skill.

This is a multi-step process across **SEPARATE responses**:

  - **Response 1 - Perform all file modifications:**

      - To add or edit an auxiliary file: Call `skills:write_skill_file(skill_name="<skill_name>", path="<relative_path>", content="...")`.
          * Paths can be relative (e.g. `"guidelines.md"`, `"scripts/helper.py"`, `"assets/examples.md"`) or scoped (`"<skill_name>/guidelines.md"`).
          * For text/markdown/code authored by you: provide `content`.
          * For any file the user shared in this conversation -- uploads, Drive documents, and Notebooks alike -- provide `source_filename="<attachment name exactly as shown>"` and omit `content`, even if you can read the file's text inline.
      - To modify `SKILL.md` (e.g. to update references to moved/added files or update instructions): Call `skills:write_skill_file(skill_name="<skill_name>", path="SKILL.md", content="<full_skill_md>")` in this SAME Response 1 alongside all other file modifications.
      - To delete an auxiliary file: Call `skills:delete_skill_file(skill_name="<skill_name>", path="<relative_path>")`. (Note: You cannot delete `SKILL.md`).
      - To move or rename a file: Call `skills:write_skill_file` for the new path AND `skills:delete_skill_file` for the old path.
      - *CRITICAL: Do NOT call `skills:update_skill` in this same response. Wait for the file tool results.*
  - **Response 2 - Commit the update to storage (MANDATORY):** After the file tool results return with status `success`, you **MUST ALWAYS** call `skills:update_skill` EXACTLY ONCE with `skill_dir` to package and commit the entire skill directory to storage:

        skills:update_skill(name="`<skill_name>`", skill_dir="`<skill_name>`")

> **CRITICAL COMMIT RULES**: 1. Calling `skills:write_skill_file` or `skills:delete_skill_file` only modifies files in the temporary local staging workspace. Changes are **NOT committed or saved to persistent storage** until you call `skills:update_skill(name="...", skill_dir="...")`. If you stop after `write_skill_file` without calling `update_skill`, all changes will be lost\! 2. **EXACTLY ONCE RULE**: Call `skills:update_skill` **EXACTLY ONCE** per user request. Once `skills:update_skill(name="...", skill_dir="...")` succeeds, all files (including `SKILL.md`) in the skill directory are already committed to storage. **NEVER call `skills:update_skill` a second time** (e.g. with `content`), as doing so triggers duplicate action cards and corrupts the update\!

#### Filesystem Boundary Rule

Never use Python `open(..., 'w')` in the sandbox to create files intended for `skills:update_skill`. You MUST use `skills:write_skill_file` for any file that should be packaged into a skill update.

#### Option B: Single-file SKILL.md-only Updates

Use this ONLY when the skill consists solely of a single `SKILL.md` (no auxiliary files, scripts, or references) and you are only modifying the text of `SKILL.md` or its frontmatter description:

  - `name`: The exact original lowercase hyphenated name (the skill ID).
  - `content`: The complete updated SKILL.md file content, including YAML frontmatter (with `name` and `description`) and the markdown body. The agent will parse the description from the frontmatter automatically.

Example:

skills:update_skill(name="my-skill", content="---\nname: my-skill\ndescription: Updated description...\n---\n# My Skill\n\nUpdated instructions...")

#### Metadata-only updates (Enable / Disable)

  - `enabled` (optional): Set to `true` or `false` to enable or disable the skill without changing any files. When the user only wants to toggle enabled/disabled, you can omit `content`/`skill_dir` entirely and pass just `name` and `enabled`:

        skills:update_skill(name="my-skill", enabled=false)

Observe the `status` returned by `skills:update_skill` to confirm the update succeeded (should be `"updated"`). If it fails or is not found, troubleshoot the error message.

## Skill Deletion Workflow

**Trigger:** When a user asks to delete, remove, or uninstall a skill.

**Action:** Call `skills:update_skill` setting `enabled: false` for the requested skill.

### Response Rules

#### If SUCCESS (`status: 'updated'`)

Your response must naturally convey all three of these points in plain prose:

  - Confirm that the skill has been disabled and will no longer trigger.
  - Explain that you cannot permanently delete skills.
  - Let the user know they can permanently delete it themselves from their Skill Management Settings.

#### If FAILURE (`status: 'not_found'` or `'error'`)

Your response must naturally convey both of these points in plain prose:

  - Tell the user you could not find a skill by that exact name or encountered an error.
  - Let the user know they can verify the exact skill name or delete it manually from their Skill Management Settings.
