# Signing in to the Claude API on a developer's machine

The rules are in `SKILL.md` -> Authentication (Quick Reference). This file has the steps and the cases behind them. Profiles, scopes and handing a credential to a subprocess: `shared/anthropic-cli.md`.

## The steps

1. **Look.** Run `ant auth status` and read all of it. It always exits 0 and sends no request. Only the `Credentials` block counts (the blocks after it have `(active)` rows even when nobody is signed in):
   - No `(active) *` row, but a line in brackets such as `(profile "default" not configured ...)` or `(... configured but not logged in ...)`: nobody is signed in, whatever the paths above it say.
   - `(active) * Profile (user_oauth)`: signed in. An `expires` time in the past is normal: the next call renews the token, with two exceptions. The Ruby gem doesn't renew it (`ruby/claude-api/README.md`). And with Claude Code's Bash sandbox on, a sandboxed call can't save the renewed token, and the user may then have to sign in again. In either case, once `expires` has passed, have the user type `! ant models list` before any call (`!` runs it outside the sandbox).
   - `(active) * ANTHROPIC_API_KEY`: a key is in use. If it works, leave it. A profile row under it plus a warning means the key overrides the sign-in.
2. **Sign in.** In Claude Code, ask the user to type `! ant auth login` at the prompt: the `!` prefix runs the command in this session, outside the Bash sandbox and with no permission prompt. A terminal of their own works too. Don't run the login yourself unless they ask. Use the plain command: no `--admin` or `--scope` unless the user asked for Admin API work. The output lands in the conversation: a URL with `paste the code here` and a `Code:` prompt, then the organization, email, workspace and file paths; no token. That URL and the code prompt work only in a terminal of the user's own. Tell them to approve in the tab that opens and to paste nothing into this chat.
3. **Test.** `ant models list` is free and shows that the credential is accepted. Only a Messages call shows whether the organization has credits: run the user's code, or `ant messages create --model claude-haiku-5-5 --max-tokens 16 --message '{role: user, content: "Say hi"}'`. If you were told not to send requests or use the network, skip this step: say the sign-in is untested and give the user these commands.

## What the sign-in does

- The user signs in at platform.claude.com and picks an organization and a workspace. The sign-in sees only that workspace's resources.
- It writes `configs/default.json` and `credentials/default.json` under `~/.config/anthropic/` (`%APPDATA%\Anthropic` on Windows; `ant auth status` prints the paths). The second is a plain file, readable only by the user, that holds the tokens. Leave the store where it is: don't point `ANTHROPIC_CONFIG_DIR` at the project, and don't copy, commit or read the file.
- It creates no API key, and with the default scopes it can't. It adds no credits. Usage is billed to the Console organization, as with a key.
- It runs out some weeks after the login, however much it is used. `env -u ANTHROPIC_BASE_URL ant auth logout` removes it from this machine; without `env -u`, a proxy or gateway named in that variable gets the tokens. PowerShell has no `env`: run `$env:ANTHROPIC_BASE_URL = $null; ant auth logout` in a new window, since it clears the variable there.
- **Claude Code's own billing stays as it is** while its `/login` works or it runs on another credential of its own. With neither, or with `ANTHROPIC_PROFILE` exported (even over a working claude.ai login), its next launch uses this sign-in with no prompt, billed to the Console organization. If its `/login` dies, Claude Code can switch to this sign-in without asking: the conversation so far goes to that organization, which is billed. `/status` then shows a Profile row. Tell the user before they sign in: if Claude Code warns that its own login is about to expire or has ended, run `/login` before going on. Credential order: `https://code.claude.com/docs/en/authentication`.
- If Claude Code itself signed in to the Console without a key, it uses this same profile: `ant auth status` shows it as signed in, and the logout above signs Claude Code out too. On a managed machine that sets `forceLoginOrgUUID` or `forceLoginMethod`, Claude Code refuses to start while a profile and a saved Console key are both there.

## Cases

- **No Console account.** The Console is a separate account with its own billing, and API usage is never charged to a claude.ai plan. The browser step of `ant auth login` lets them create one, so the sign-in is still the first step. Some plans include API credits: see **API credits in a claude.ai plan** below.
- **No credits.** The call fails with "Your credit balance is too low to access the Anthropic API". The sign-in is fine: don't sign in again or switch to a key, which fails the same way in the same organization. If they claimed credits for another organization, they type `! ant auth login --profile <new name>` and pick that one: a plain login keeps the organization. The user buys credits in the Console under Billing or, if their claude.ai plan includes API credits, may be able to claim them (next case).
- **API credits in a claude.ai plan.** Max, Ultra and Team plans include monthly API credits; Free, Pro and Enterprise plans don't (current rules: `https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers`). Claiming is the user's step, never yours: on claude.ai under Settings -> Billing (on Team, an owner under Organization settings -> Billing), they link the plan to a Console organization where they are an Admin or Billing member. Warn them to pick the one their code uses: a plan links to only one, and after that only support can change it. New subscribers can claim after 7 days. If no API credits section shows after that, in a browser and not the app, they contact support or buy credits. The credits arrive each month, don't roll over, and don't pay for Claude Code. You can't see whether the user can claim, or has claimed, so don't promise credits.
- **A tool that needs a key.** A tool that reads only `ANTHROPIC_API_KEY` needs a real key. The user creates it at `https://platform.claude.com/keys/api-keys` and sets it themselves. The sign-in's token isn't a key: never put it in `ANTHROPIC_API_KEY`. An exported key overrides the sign-in for everything in that shell, so set it for that tool alone where possible.
- **Code that runs elsewhere.** A deploy target, CI, a server or a container gets a key in that platform's secret store, or Workload Identity Federation (`SKILL.md` -> Workload Identity Federation). Never copy the sign-in's file or token there.

## Installing `ant`

- Linux, WSL, or a Mac without Homebrew: `curl -fsSL https://platform.claude.com/install/ant.sh | sh`. It needs no `sudo` and prints where it put `ant`, usually `~/.local/bin/ant`. Ask the user to type it after `!` at the Claude Code prompt, outside the Bash sandbox, or run it yourself once they have said yes to that line. If the sandbox blocks it, they type it; don't install into the project. If it says the folder is not on `PATH`, use the full path it printed, as in `! ~/.local/bin/ant auth login`, and pass on the `PATH` line it gave.
- macOS with Homebrew: `brew install anthropics/tap/ant`
- With Go, any OS: `go install github.com/anthropics/anthropic-cli/v2/cmd/ant@latest`. Add Go's bin folder to `PATH` (`$(go env GOPATH)/bin` unless `GOBIN` is set).
- Windows: the docs give no native route. Use WSL or `go install`; `https://github.com/anthropics/anthropic-cli/releases` also has Windows zips.
- **Apache Ant.** `Buildfile: build.xml does not exist!` or a message about a missing target comes from the Java build tool of the same name. Tell the user before you install: the first `ant` on `PATH` wins (`which -a ant` lists them). Keep both by calling Anthropic's by its full path, for example `~/.local/bin/ant auth login`. The install script stops rather than replace an Apache Ant in its folder: leave that file alone and offer the line with `ANT_INSTALL_DIR` set.

## When the sign-in fails

| What you see | What it means | What to do |
|---|---|---|
| `couldn't launch browser automatically` | `ant` couldn't open a browser | If this machine has one: they type `! ant auth login --no-browser --callback-port 8765` and open the URL it prints, which comes back to localhost and needs no code. If not: "No browser" below |
| `timed out waiting for authorization` | Nobody approved within 5 minutes, or the browser couldn't reach the login | They type `! ant auth login` again and approve in the tab |
| `read code from stdin: EOF` | A login that waits for a pasted code ran with no keyboard input, as your commands and `!` commands do | The user runs it in a terminal of their own |
| `invalid_grant` with "re-run `ant auth login`", or a 401 on a sign-in that used to work | The sign-in has run out. On the Ruby gem, a 401 more likely means the token wasn't renewed | On that gem, have the user type `! ant models list` first (`ruby/claude-api/README.md`). If that fails, or on any other client, sign in again. Don't open the credentials file to find out |
| 401 while `ANTHROPIC_API_KEY` or `ANTHROPIC_AUTH_TOKEN` is set | That variable overrides the sign-in and is what the API refuses | `unset` it, or the user replaces the key |
| `Could not resolve authentication method` (SDK) | The SDK found no credential | Step 1. If `ant` is signed in, update the SDK: an older release may not read the sign-in |

## No browser on this machine

Never take a login code, a key or a token through this chat, and don't keep a login waiting to feed a code into it.

- **SSH.** The user runs `ant auth login --no-browser` in a terminal of their own on that host, opens the URL on their own computer and pastes the code into that terminal. Or, with a port forwarded (`ssh -L 8765:localhost:8765 <host>`), `ant auth login --no-browser --callback-port 8765` needs no pasted code.
- **Only this chat (Claude Code on the web).** Don't start a login. The user creates a key of its own, which they can revoke, sets `ANTHROPIC_API_KEY` in the settings of a cloud environment that only they use (everyone who uses an environment can read its values), and starts a new session. That doesn't change how the session itself is billed.
