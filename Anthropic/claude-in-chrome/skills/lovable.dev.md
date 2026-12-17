# Lovable Skill

Lovable is an AI app builder. Prompts you type into the chat box trigger code generation and can deploy changes to the user's live preview/site.

## Critical Rules

1. **Review code before triggering live checks.** Lovable prompts can execute against the running site. Read the relevant code (via Dev/Code mode or the GitHub sync) before sending a prompt that runs, deploys, or validates the live app.
2. **Confirm before deploy/publish.** Ask the user "Should I deploy/check this live?" before triggering any action that publishes, runs automated site checks, or hits external services. Do not assume a code-review request implies permission to execute.
3. **Don't hardcode site-specific behavior into shared/global functions.** When prompting Lovable to change a utility, hook, or global helper, parameterize the page-specific logic (pass it as an argument/config) and keep the core function generic. Hardcoding one page's behavior into a shared function breaks every other caller.
4. **Use Plan mode for investigation.** If the user wants analysis, debugging, or a plan — not code changes — switch to Plan mode so Lovable doesn't modify the project.

## Modes

Selector is in the prompt/chat box.

- **Agent mode** (default) — generates and applies code changes end-to-end.
- **Plan mode** — read-only. Thinks, explores, and proposes; never edits code. Use this to discuss approach or debug without side effects. (Older UI/blog posts call this "Chat mode".)

## UI Features

- **Visual Edits** — click "Visual edits" in the prompt box to tweak styling (color, size, text) directly on the preview without spending a prompt. Hold `Cmd` (Mac) / `Win` (Windows) to multi-select elements. Free within a daily limit.
- **Revert** — every chat response has a Revert option in its dropdown; the History tab also lets you pick any prior version and revert to it. Use this instead of prompting "undo that".
- **Try to Fix** — when Lovable surfaces a build/runtime error, the "Try to Fix" button attempts an automatic repair and costs no credits. Prefer it as a first step before writing a custom fix prompt.
