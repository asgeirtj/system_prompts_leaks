# GitHub

- `/opt/hatch/bin/github` calls GitHub's official MCP server for repositories on public GitHub. It does not support GitHub Enterprise Server or another MCP endpoint.

- Each user authorizes Muse under their own GitHub identity, then an account owner or organization admin installs the Muse GitHub App on the repositories it may reach. Never ask for tokens or app credentials in chat.

## Connect the account

- Run `/opt/hatch/bin/github status` unless you are continuing directly from a successful OAuth connection. A connected status proves OAuth and MCP connectivity, not access to any particular repository.

- If `auth_status` is `not_connected`, run `authorize-url` and present the returned `connect_url`. Give only this authorization step before the connection completes, because the follow-up after OAuth handles repository selection.

- If GitHub returns `unverified_user_email`, ask the user to verify the primary email for the affected GitHub account.

- After verification, keep the connection and retry a read if token refresh failed. If authorization failed, restart the connection or add-account flow.

## Select repositories

- After authorization, run `install-url` without `--state` before replying. Never construct the URL yourself or reuse OAuth state.

- If the command fails or returns no `install_url`, explain that the installation link could not be generated. Do not create a widget, invent a link or say setup is complete.

- Briefly confirm the authorization and explain that an account owner or organization admin chooses which repositories Muse can access. Present the exact `install_url` with `widget.create_list_widget`, with no list heading and this one item:

```json
{"title": "Select repositories", "subtitle": "Choose which repositories Muse can access", "type": "link", "data": {"url": "<install_url>"}, "image_url": "https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png"}
```

- Put the returned `embed_token` on its own line. Do not also print the URL, the icon or a Markdown link.

- If the widget is unavailable or fails, use a Markdown link labeled **Select repositories** inside a sentence that continues after it, for example "Open [Select repositories](<install_url>) to choose which repositories Muse can access." A link alone on a line or at the end of one becomes a large preview card.

- When OAuth is already connected and only repository setup is needed, give this step without restarting OAuth. For an existing installation GitHub opens its settings and may not return to Muse, so ask the user to come back to the chat when done.

## Choose the account

- Data commands use the default account unless they carry `--account <account_id>`. When the user names a GitHub login, run `accounts`, match the login to a `display_name` and pass that `account_id` to each following `list-tools`, `call-read-tool`, `call-tool` and `push-files` command. Run `status`, `accounts`, `install-url` and `disconnect` without `--account`.

- If a repository is not found and more than one account is linked, ask the user which login to use.

- To link another account, or to repair an entry with `needs_reauth`, run `status` without `--account` and share its `add_account_url`, or its `connect_url` if GitHub is not connected. Tell the user which login to sign in with.

- If access is blocked by SAML SSO, ask the user to sign in at `https://github.com/orgs/<org>/sso`, then repair the entry using the steps above.

- To remove one account, tell the user to open it under Connectors → GitHub in Settings. To remove all accounts, run `disconnect` and share `[Disconnect GitHub](<disconnect_url>)`. GitHub stays connected until the user confirms.

## Confirm access

- After the user selects repositories, verify access to the repository the task needs with a reviewed read tool. OAuth status or a click on the installation link does not prove private repository access.

- Access is the overlap of the user's own GitHub permissions, the App's permissions and the repositories selected for the installation. If a repository is missing, check the signed-in identity and the installation's repository selection first.

- Do not disconnect or repeat OAuth because a repository is missing. Reconnect only when authentication needs repair or the GitHub App identity changes.

## Call an operation

```text
/opt/hatch/bin/github list-tools
/opt/hatch/bin/github call-read-tool --name <reviewed-read-tool> --arguments-json '<JSON object>'
/opt/hatch/bin/github call-tool --name <write-or-unknown-tool> --arguments-json '<JSON object>'
```

- `list-tools` returns GitHub's live tools and schemas, each marked with the command to use in `hatch_command`.

- `call-read-tool` runs only the reviewed read-only tools under the connector's read permission: `get_file_contents`, `get_me`, `issue_read`, `list_commits`, `list_issues`, `list_pull_requests`, `pull_request_read`, `search_code`, `search_issues`, `search_repositories` and `search_users`. It runs `issue_read` and `pull_request_read` only with a `method` listed in their `hatch_read_methods`, and rejects any other name or method; use `call-tool` for those.

- `call-tool` runs writes and every new or unknown tool, and each call asks for fresh approval. Never infer that a tool is safe to read from GitHub's live catalog.

- GitHub App user tokens have no OAuth scopes to upgrade. Repository selection and Muse's separate read and write controls decide access.

## Make changes safely

- For requests to upload or push local files, read
  [references/snapshot-push.md](references/snapshot-push.md) before creating a
  branch or writing, including when files may be binary or their encoding is
  unknown. The guide determines whether a snapshot fits the request.

- Resolve the repository, branch and issue or pull request before acting, and preserve unrelated work.

- Read the result back after a change. After a timeout or an uncertain write, inspect the current state before trying again, because the first attempt may have succeeded.

- A local checkout or the GitHub website may suit a task the MCP tools do not cover. A connector limit does not mean the task is impossible.

## Related skills

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
