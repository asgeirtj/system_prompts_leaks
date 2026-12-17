# Netlify Skill

Netlify is a hosting/deployment platform. The dashboard at app.netlify.com manages sites linked to Git repos.

## Critical Rules

1. **Source of truth is the live config, not docs.** When diagnosing a deployment, verify against the connected Git repo and the site's actual configuration in the dashboard — not Netlify's general documentation. If docs and observed config disagree, state the discrepancy and defer to the live system.
2. **Check the linked repo first.** Before offering build/deploy guidance, confirm which repo and branch are connected at **Project configuration > Build & deploy > Continuous deployment > Build settings**. Do not assume from a README or stale doc.
3. **`netlify.toml` overrides UI settings.** If a build setting in the dashboard doesn't match behavior, read `netlify.toml` in the repo root — file-based config takes precedence over the UI.

## Navigation

- **Command Palette** — `Ctrl+K` (Windows/Linux) or `Cmd+K` (Mac). Fastest way to jump to any project, setting, or docs page. Context-aware: site-level commands (Functions, Forms, env vars) only appear once you've navigated into a site.
- **Deploy log deep link** — `app.netlify.com/projects/{site}/deploys/{deploy-id}`. Append `#L5-L10` to highlight specific log lines.
- **Build settings** — `app.netlify.com/projects/{site}/configuration/deploys` for branch config, build command, publish dir.
- Netlify renamed "sites" → "projects" in URLs; older `/sites/{name}/...` paths still redirect.

## Reading Deploy State

- Each deploy has a permalink: `{deploy-id}--{site}.netlify.app` (immutable, never changes).
- PR previews live at `deploy-preview-{pr-number}--{site}.netlify.app`.
- To debug a failed build, open the deploy detail page and read the log there — don't infer the cause from generic error documentation.
