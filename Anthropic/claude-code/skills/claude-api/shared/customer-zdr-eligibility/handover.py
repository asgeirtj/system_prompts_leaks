#!/usr/bin/env python3
"""handover.py - tries what Claude built for shared/customer-zdr-eligibility.md, writes the checklist and the progress page, and prints the handover.

Run it from the project root: status prints the current step (status --all: every step and the counts), and run does the handover. Both write
zdr-eligibility/progress.html from the checklist. Needs Python 3.8+ and a POSIX shell.

zdr-eligibility/api.json, from the sample requests on the docs page. Without them, policy and beta are null (the
person's script asks for them and fills them in), and version comes from the API versioning page:
    {"policy": the policy name, "beta": the anthropic-beta header, "version": the anthropic-version header}

zdr-eligibility/plan.json (each key is required; a command is one POSIX shell line, run from the project root):
    base        the commit before your first change
    commands    {"migrate", "export", "load", "load_write", "watch", "start"}, as the person runs them, container
                prefix included. Put {env} where NAME=value words reach the program. start checks the settings and exits,
                with 0 only if the service would start.
                start is null without routing, and watch without the list API
    trial       NAME=value words that point the commands at your throwaway database, migrated, with made-up customers
    trial_customer  the customer_id of one of them
    checks      {"tests", "lint", "types": command or null}
    settings    setting names: {"mode", "models", "zdr", "standard", "own" (or null), "watch" (or null), "main" (the
                credential in use today), "own_tenants" (the company's own tenant IDs, or null)}, and a valid
                "models_value". All but "watch" and "own_tenants" are null without routing
    rows        one per entry point, model group and use (internal, or for a customer's own customers): {"entry", "routed": true or false, "goes": with routing on, "zdr" (if the
                customer is eligible), "standard", "own" or "unchanged" (each row that isn't routed), "tested_from_entry":
                true only if a test starts at that route, job or command, "why": in 8 words, for anything to check: not routed,
                no known customer or several, serves a customer's own customers, unsure if end users can prompt the model, a feature to check against the retention page, or queued work that a failed lookup would lose}
    cases       {each case this script names: "file:test name", null, or "n/a: reason"}
    page_differs  ["what the docs pages say that this checklist or the person's script doesn't do", ...]

export reads one line from standard input. With no line, it prints counts only. With a key (64 hex digits), it prints
customers.csv as lines of "zdr:" and hex: the UTF-8 bytes XORed with SHA-256(key bytes + 4-byte big-endian block number,
from 0), block after block. Key 00..00 turns "customer" into 0ec32ca1f0be3384. Its header line:
    customer_id, profile_id (empty if none), legal_name, domain (the company's primary domain), confirmed (yes only if
    the row is one legal entity and both values come from the agreement or the company's own verification; otherwise no)
load (the dry run, which changes nothing) and load_write read results.csv from standard input:
    customer_id, eligible (yes or no), basis (list, criteria or empty), reference (any text), decided_on (YYYY-MM-DD).
    A row can be for a customer who has since left
load and load_write end with one line of counts, such as "zdr: rows=9 gain=1 lose=0". status.txt shows only those three.

The person's script fills in a match only on exact domain and legal name. Plain match leaves the other matches in
review.csv for the person to decide, so they don't need --by-hand and aren't a difference from the pages. It calls /v1/user_profiles/{id} and its
eligibility_lists paths, and marks through policy_attestations, only customers found on a list from the API (not by criteria
or from a file).
"""
import sys

if not (sys.flags.isolated or getattr(sys.flags, "safe_path", False)):
    del sys.path[0]  # a file beside this script must not replace a standard module
import contextlib, hashlib, html, http.client, itertools, json, os, pathlib, re, secrets, shlex, signal, subprocess, urllib.request

DIR, LIMIT, WATCHER = "zdr-eligibility", 900, "user-profiles-check/profile_check.py"
HEADER = "customer_id,profile_id,legal_name,domain,confirmed"
DOCS = "https://platform.claude.com/docs/en/manage-claude/user-profiles"
PAGE, CMEK = DOCS + "/check-eligibility", "https://platform.claude.com/docs/en/manage-claude/cmek-data-retention"
ARTICLE = "https://support.claude.com/en/articles/18938217-set-up-separate-workspaces-to-offer-zero-data-retention-to-your-customers"
FROM_ARTICLE = ("Anthropic's help article on setting up the workspaces says: \"These steps apply to Legacy ZDR, not Enterprise Frontier Safeguards (EFS).\" And: \"If your organization doesn't have "
                "Legacy ZDR, or you signed a separate ZDR addendum for your customers, ask your account team before you send traffic through a new workspace.\" " + ARTICLE)
PHI = ("Warning from the docs: \"If your Business Associate Agreement (BAA) covers protected health information (PHI) only when you use ZDR, "
       "don't send PHI through a workspace with 30-day retention.\" That includes workspaces with standard data retention. The docs also say: \"To use PHI with a model that "
       "requires 30-day retention, ask your account team about a separate HIPAA-ready organization. Don't send PHI until they confirm it's ready.\" " + PAGE + "#separate-eligible-traffic")
ROUTED_PHI = ("Routing doesn't check for health information. On models that your terms cover, it uses the workspace with 30-day retention for customers who aren't eligible. "
              "It also uses it for some eligible customers' requests, such as those for their own customers, for several customers at once, or on a feature that ZDR doesn't cover.")
SCRIPT = "python3 ~/zdr-eligibility-private/eligibility.py"
GUIDE = SCRIPT + " guide" if os.name == "posix" else 'python "%s" guide' % os.path.expanduser(r"~\zdr-eligibility-private\eligibility.py")  # cmd doesn't expand ~
LANES = {"zdr": "ZDR workspace, if eligible", "standard": "Standard workspace", "own": "Workspace for your own usage", "unchanged": "Unchanged"}
GOES, RULES = "Where requests go once routing is on, as Claude listed them", "Claude Code's deny rules"
MISSING = "Before step 3, approve or add the rules that keep Claude Code out of your private folder. They aren't in .claude/settings.json yet."
OLDER = ("This checklist leaves out a rule in the docs. If an eligible customer serves Claude to their own customers, only their internal use can get ZDR. "
         "Ask Claude to update the checklist and any routing, even if routing is already on.")
SECTIONS = {"1": "before you begin", "3": "match your", "4": "separate eligible", "5": "check that access", "6": "mark each", "Later": "new version"}
STEP = r"(?m)^(\d|Later)[.:] \*\*(.{1,200}?)\*\* \((.{1,50})\)\n((?:   - .*\n?)+)"
CASES = ["routing off and on, for each customer state", "request with no known customer", "caller names another customer", "model the terms don't cover",
         "two customers at once", "eligible customer's request for their own customers, or not known to be internal use", "caller claims internal use", "one eligible customer on a feature that isn't eligible", "own tenant alone on such a feature", "the company's own tenant and scripts", "record lookup fails",
         "own key can't be read", "own key can't be decrypted", "lookup fails in queued work", "lookup fails with routing off",
         "retry and fallback", "caller sends a workspace header", "profile ID goes out from each workspace", "file or batch read after the switch",
         "export leaves out own tenants, closed accounts and own-key customers", "load of a customer who has left", "second load keeps history", "loaded as eligible, then not eligible, on one date", "dry run changes nothing",
         "watch read fails", "new list version alerts with default settings", "no alert while the newest version is the one in the record",
         "no test loads the user's settings file, subprocesses included", "service runs the start check when it starts", "each script that calls Claude runs the start check"]
# page() looks for this exact text, so rewording it makes every existing checklist show OLDER.
ONWARD = "eligible customers' requests for their own customers and, as this command's default, calls that can't be told from those"
STANDING = ["calls on models the terms don't cover, and to other providers", "customers on their own key, and what happens when that key fails",
            "calls with no known customer, and work for several customers in one request",
            ONWARD, "customers new since the last match", "hosted gateways, and own usage with no workspace of its own",
            "cloud platforms: the docs page on eligibility says what to do on each",
            "products whose end users can't prompt the model: ask your account team"]
START = ["1. Terms: not confirmed. You accept them as step 1 of the checklist says", "2. Deploy: not confirmed",
         "3. Eligible customers: not started. Claude builds the export and record, you run them",
         "4. Workspaces: not confirmed. An organization admin creates them in the Console", "5. Access to ZDR: not confirmed. The checklist says how to confirm it",
         "6. Marks: not started", "7. Routing: can't be seen from here", ""]
STEPS = """1. **Accept the terms** (you)
   - If Anthropic told you that your customers apply to Anthropic directly for ZDR, stop and follow {docs}/end-customer-applications instead.
   - Note the models that your terms cover. The docs for these steps: {page}
   - If your organization doesn't have ZDR yet, accepting the terms alone doesn't give it, so contact your account team to get it. As a precaution, before you accept, agree with them on when ZDR goes on. Repeat the check below when it does, because ZDR is enabled per organization.
   - {article}
   - {phi}
   - Warning: accepting the terms turns on access for every workspace without 30-day retention in the organization, including the Default Workspace. As a precaution that the docs don't ask for, first check that each workspace that sends customers' requests to those models has standard data retention. If one doesn't, move those requests to one that does, and keep them there until step 7. If the PHI warning applies to those requests, don't move them, and ask your account team before you accept. Check here: {retention}
   - Complete these steps before you offer a customer ZDR on those models. If Anthropic has given you a later date for a specific model, complete them for that model by that date instead. You might need to accept the terms before that date.
   - For a model with a later date, the move above can wait too. Routing moves requests for every model in its list, so add that model when you're ready, by its date. What this step says about PHI applies to every model.
   - If you use Claude through a cloud platform, or if you signed ZDR terms outside https://portal.anthropic.com, contact your account team before you accept.
   - Then accept the current terms at https://portal.anthropic.com. If you don't see them there, ask your account team.
2. **Review and deploy, with routing off** (engineer)
   - Go through the lists at the top of zdr-eligibility/CHECKLIST.md with your engineer. Have them review the diff. Deploy, with any routing off.
   - Migrate: {migrate}{tenants}
   - Copy the project's deny rules to ~/.claude/settings.json, and turn on Claude Code's sandbox where you can.
3. **Check which customers are eligible** (you)
   - The guide gets Anthropic's list, exports your customers, and matches them. The list API needs a credential with the developer role or higher. If you can't use it, ask your account team for the file and its version ID.
   - It waits while you fill in any missing legal names and review the matches in a spreadsheet. Then it loads your decisions into the application, first as a dry run.
   - {watch}
4. **Create the workspaces** (admin)
   - {article}
   - If your organization doesn't have ZDR yet, contact your account team as step 1 says, then return to this. If you use a customer-managed encryption key (CMEK), first read {cmek}
   - Have an organization admin create one workspace for eligible customers only and another for other customers, with no profile attached. Don't use the Default Workspace for either. Send your own usage where the docs say. How: {workspaces}
   - {phi}
   - Have the admin turn on 30-day retention for the workspace for other customers. How: https://platform.claude.com/docs/en/manage-claude/api-and-data-retention#enable-30-day-retention-for-a-workspace
   - Before each workspace gets traffic, check its data residency settings and its spend and rate limits.
   - Set {settings}. Then test each workspace as the docs say.
5. **Confirm that access to ZDR is on** (admin)
   - Leave routing off until access is on. As a precaution, leave it off in test environments too.
   - Have an organization admin confirm that the workspace for other customers has standard data retention, and that the one for eligible customers doesn't. A wrong setting doesn't return an error. If the one for eligible customers has standard data retention, a request that works doesn't show that ZDR is on, so contact your account team. Check here: {retention}
   - Send one request through the workspace for eligible customers to a model that your terms cover. It returns an error until access is on. Don't turn on 30-day retention there to clear the error. If the error continues, contact your account team.
6. **Mark each eligible customer** (you)
   - A mark needs a user profile for that customer. If end users can't direct or prompt the model, ask your account team before you create user profiles. If customers have none yet, /claude-api user-profiles adds them. Then run /claude-api customer-zdr-eligibility, ask it to add the profile IDs to the export, and come back to the guide, which exports and matches again.
   - The guide marks one customer as a try, then the rest. If marking fails, still load any decisions not yet loaded, and don't tell those customers that ZDR applies.
   - Send each marked customer's profile ID on their requests.
   - The script marks only customers found on a list from the API. Mark the others by hand, as the docs show.
7. **Turn routing on** (engineer)
   - If an eligible customer serves Claude to their own customers, only their internal use can get ZDR. First check that routing sends their other requests to the workspace for other customers.
   - {routed_phi}
   - {phi}
   - If that warning applies to any of those requests, stop here: leave routing off and ask your account team.
   - Once access is on, set {mode} to on, in a test environment first as a precaution. Send one request for an eligible customer's internal use and one for a customer who isn't eligible, and check each reply's anthropic-workspace-id header. Then set it to on in production.
   - Don't tell a customer that ZDR applies until access is on and you've recorded that they're eligible, marked them, and moved their traffic.

Later: **Repeat for a new list version or new customers** (you)
   - Repeat step 3. While the guide waits for your review, follow "When there's a new version" on the page in step 1 for rows that say "last recorded as eligible" and other customers no longer on the list, and write no for any customer no longer eligible. With routing on, keep doesn't move an eligible customer's requests.
   - With routing on, loading a no moves that customer's requests on models that your terms cover to the workspace with 30-day retention. {phi}
   - If you wrote no for anyone who was eligible, load first, confirm that their traffic moved, remove any marks they have, then do any marking. That load also moves newly eligible customers, so don't tell them that ZDR applies until they're marked.
   - Otherwise do any marking, then load. If marking fails, load anyway, and don't tell those customers that ZDR applies.

On the machine for these steps, run /claude-api customer-zdr-eligibility once to install the script. Then, from the project root, in your
own terminal, run {script} guide. It walks you through the steps, and stops where your team has work to do."""
NO_ROUTING = {"4": "Routing isn't built. Follow \"Separate eligible traffic\" on the page in step 1, or the instructions you were given. " + FROM_ARTICLE + " " + PHI,
              "5": "Follow \"Check that access is on\" on the page in step 1.",
              "7": "Routing isn't built. To add it later, ask Claude to build it. Don't tell a customer that ZDR applies until access is on and "
                   "you've recorded that they're eligible, marked them, and moved their traffic."}
HTML = """<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-@nonce'; script-src 'nonce-@nonce'; base-uri 'none'; form-action 'none'">
<title>Offer ZDR to your customers</title>
<style nonce="@nonce">
:root { color-scheme: light dark; --bg: #faf9f5; --card: #fff; --ink: #141413; --dim: #5e5d59; --line: #e3e1d8; --soft: #f0eee6; --now: #b5532f; --ok: #56702f;
  --link: #2a5db0; --zdr: #e6eedd; --standard: #e3eaf6; --own: #f5ebdc; --bad: #fbe6df }
@media (prefers-color-scheme: dark) { :root { --bg: #1b1b19; --card: #262624; --ink: #f5f4ee; --dim: #b3b1a8; --line: #3d3d3a; --soft: #32322f; --now: #e08560; --ok: #8fae62;
  --link: #9dbdf2; --zdr: #2c3826; --standard: #263244; --own: #40352a; --bad: #4a2a20 } }
* { box-sizing: border-box }
body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; overflow-wrap: anywhere }
header { display: flex; flex-wrap: wrap; gap: 4px 16px; align-items: baseline; padding: 16px 28px; background: var(--card); border-bottom: 1px solid var(--line) }
h1 { margin: 0 auto 0 0; font-size: 24px } h2 { margin: 2px 0 10px; font-size: 22px; line-height: 1.25 } h3 { margin: 0 0 10px; font-size: 15px; color: var(--dim) }
header span, small, footer { color: var(--dim) } a { color: var(--link) }
main { display: grid; grid-template-columns: minmax(260px, 350px) minmax(0, 1fr); gap: 24px; max-width: 1240px; margin: 0 auto; padding: 24px 28px }
@media (max-width: 800px) { main { grid-template-columns: minmax(0, 1fr) } }
nav button { display: flex; gap: 12px; align-items: center; width: 100%; margin-bottom: 4px; padding: 10px 12px; border: 2px solid transparent; border-radius: 12px;
  background: none; color: inherit; font: inherit; line-height: 1.3; text-align: left; cursor: pointer }
nav button:hover, nav button[aria-pressed=true] { background: var(--card); border-color: var(--dim) } nav button.now { border-color: var(--now) }
nav b { flex: none; width: 30px; height: 30px; border: 2px solid var(--dim); border-radius: 50%; color: var(--dim); font-size: 15px; line-height: 26px; text-align: center }
nav .now b { background: var(--now); border-color: var(--now); color: var(--bg) } nav .done b { background: var(--ok); border-color: var(--ok); color: var(--bg) }
nav p { padding: 0 14px } nav span { flex: 1 } nav small { display: block } nav i { flex: none; padding: 1px 9px; border-radius: 99px; background: var(--soft); color: var(--dim); font-size: 13px; font-style: normal }
section, details { margin-bottom: 14px; padding: 18px 22px; border: 1px solid var(--line); border-radius: 14px; background: var(--card) }
details { margin-bottom: 8px; padding: 10px 22px } summary { cursor: pointer } ul { margin: 8px 0; padding-left: 20px } li { margin-bottom: 6px }
section details { margin-bottom: 16px; background: var(--soft); font-size: 15px } section details p { margin: 8px 0 } section h2 + h3, section details + h3 { margin: 0 }
.bad { background: var(--bad) } .run { display: flex; gap: 12px; align-items: center; margin-top: 6px; padding: 8px 8px 8px 14px; border-radius: 10px; background: var(--soft) }
.run code { flex: 1; font: 14px ui-monospace, Menlo, Consolas, monospace; user-select: all }
.run button { padding: 6px 14px; border: 0; border-radius: 8px; background: var(--ink); color: var(--bg); font: inherit; cursor: pointer }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px } #tiles:not(:empty) { margin-bottom: 14px }
#tiles div { padding: 10px 16px; border: 1px solid var(--line); border-radius: 14px; background: var(--card); color: var(--dim) } #tiles b { display: block; color: var(--ink); font-size: 28px; line-height: 1.2 }
.lane { padding: 10px 14px; border-radius: 10px; background: var(--soft); font-size: 14px } .lane ul { padding: 0; list-style: none }
.zdr { background: var(--zdr) } .standard { background: var(--standard) } .own { background: var(--own) }
footer { max-width: 1240px; margin: 0 auto; padding: 0 28px 28px } [hidden] { display: none }
</style>
<header><h1>Offer ZDR to your customers</h1><span id="where"></span><span>Counts only, no customer names</span></header>
<main><nav aria-label="Steps">@rail<p><small>This page can't see routing, workspaces or whether ZDR is on. A tick means that the script ran the step or that you said it's done.</small></p></nav>
<div>@failed<div id="tiles" class="grid"></div>
<section><h3>To go on, run this in your own terminal, from the project root</h3><div class="run"><code id="command">@command</code><button id="copy">Copy</button></div></section>
@cards
@lanes@details<details id="status" hidden><summary>Full status</summary><ul></ul></details></div></main>
<footer>@head</footer>
<script nonce="@nonce">
const nonce = document.currentScript.nonce, all = query => [...document.querySelectorAll(query)]
const add = (parent, tag, text) => Object.assign(parent.appendChild(document.createElement(tag)), { textContent: text })
let now = 0
function show(step) {
  all('[data-card]').forEach(card => (card.hidden = card.dataset.card != step))
  all('nav button').forEach(button => button.setAttribute('aria-pressed', button.dataset.step == step))
}
function progress(seen) {
  all('nav button').forEach(button => {
    const step = button.dataset.step, done = seen.done.includes(+step), sign = step < 8 ? step : '\\u21bb'
    button.className = step == seen.now ? 'now' : done ? 'done' : ''
    button.querySelector('b').textContent = done && step != seen.now ? '\\u2713' : sign
    button.querySelector('small').textContent = seen.notes[step] || ''
  })
  where.textContent = seen.at ? (seen.now < 8 ? 'Step ' + seen.now + ' of 7' : 'Later') + ', updated ' + seen.at : 'Run the command below to see your progress'
  tiles.replaceChildren()
  seen.tiles.forEach(([count, what]) => add(add(tiles, 'div', ''), 'b', count).after(what))
  const list = document.querySelector('#status ul')
  list.replaceChildren()
  seen.status.forEach(line => add(list, 'li', line))
  list.parentNode.hidden = !seen.status.length
  if (now != seen.now) show((now = seen.now))
}
function poll() {
  const script = Object.assign(document.createElement('script'), { nonce, src: 'status.js?' + Date.now() })
  script.onload = script.onerror = () => script.remove()
  document.head.append(script)
}
all('nav button').forEach(button => (button.onclick = () => show(button.dataset.step)))
copy.onclick = () => {
  getSelection().selectAllChildren(command)
  copy.textContent = document.execCommand('copy') ? 'Copied' : 'Selected'
}
progress({ now: 1, done: [], notes: {}, tiles: [], status: [] })
poll()
setInterval(poll, 3000)
</script>
"""


def plain(text, most=160):
    return re.sub(r"[^\x20-\x7e]", "?", " ".join(str(text).split()))[:most]


def shell(command, env, given="", after=""):
    """Runs one line, through the user profiles check's host block where the project has it."""
    line = "printf %%s %s | (%s\n)%s" % (shlex.quote(given), command.replace("{env}", env), after)
    watched = [sys.executable, WATCHER, "run", "--", line] if os.path.exists(WATCHER) else ["sh", "-c", line]
    kept = {k: v for k, v in os.environ.items() if not re.fullmatch(r"(ANTHROPIC|CLAUDE)_\w*(KEY|TOKEN|HEADERS)", k)}
    child = subprocess.Popen(watched, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, start_new_session=True, env=kept)
    try:
        out = child.communicate(timeout=LIMIT)[0]
    except subprocess.TimeoutExpired:
        os.killpg(child.pid, signal.SIGTERM) if os.name == "posix" else child.kill()
        sys.exit("Stopped after %d seconds: %s" % (LIMIT, plain(command)))
    if b"the script's watch on hosts" in out:
        sys.exit("The user profiles check refused this line, because it changes a proxy or path setting: " + plain(command))
    return child.returncode, out.decode(errors="replace")


def unlock(key, output):
    data = bytes.fromhex("".join(re.findall(r"^zdr:([0-9a-fA-F]+)\s*$", output, re.M)))
    pad = b"".join(hashlib.sha256(bytes.fromhex(key) + n.to_bytes(4, "big")).digest() for n in range(len(data) // 32 + 1))
    return bytes(a ^ b for a, b in zip(data, pad)).decode(errors="replace")


def trials(plan):
    """Runs the person's read-only commands on the throwaway database."""
    commands, trial, key, lines = plan["commands"], plan["trial"], secrets.token_hex(32), []
    results = "customer_id,eligible,basis,reference,decided_on\n%s,yes,list,\"a file, 1\",2000-01-01\n" % plan["trial_customer"]
    read = " | %s %s read %s" % (shlex.quote(sys.executable), shlex.quote(os.path.abspath(__file__)), key)
    for name in ("export", "load"):
        code, out = shell(commands[name] + "\n[ $? = 0 ] || echo zdr:0" * (name == "export"), trial, key + "\n" if name == "export" else results, read * (name == "export"))
        good = code == 0 and re.search(r"^zdr:( [a-z_]{1,20}=\d{1,9})+\s*$", out, re.M)
        lines.append("%s: %s" % (name, "worked" if good else "FAILED (exit %d, or its output has the wrong form; migrate the throwaway database if it's old)" % code))
    return lines + ["migrate, load --write and watch: not tried, because they write data or call the API"]


def refusals(plan):
    """Starts the service's settings check with one thing wrong at a time."""
    names = plan["settings"]
    if not plan["commands"]["start"]:
        return ["Routing isn't built"]
    keys = [k for k in ("zdr", "standard", "own", "main") if names[k]]
    good = dict({k: "placeholder-" + k for k in keys}, mode="on", models=names["models_value"])
    start = lambda values: shell(plan["commands"]["start"], " ".join(
        [plan["trial"]] + ["%s=%s" % (names[k], shlex.quote(v)) for k, v in values.items()]))[0] == 0
    if not start(good):
        return ["The start check refused good settings too, so none of this was checked"]
    wrong = [("%s is empty" % names[k], dict(good, **{k: ""})) for k in keys + ["models"]]
    wrong += [("%s equals %s" % (names[a], names[b]), dict(good, **{a: good[b]}))
              for a, b in itertools.combinations(keys, 2) if a == "zdr" or b != "main"]
    started = [text for text, values in wrong if start(values)]
    return (["Refused %d of %d wrong setups" % (len(wrong) - len(started), len(wrong))] + ["STILL STARTS when " + text for text in started]
            + ["DOESN'T START with none of the new settings"] * (not start({"main": good["main"]})))


def has_text(name, text):
    if not os.path.realpath(name).startswith(os.path.realpath(".") + os.sep) or DIR + "-private" in os.path.realpath(name).lower():
        return False
    try:
        with open(name, encoding="utf-8", errors="replace") as f:
            return text in f.read()
    except OSError:
        return False


def has_test(place):
    name, _, test = str(place).partition(":")
    return bool(re.search("test|spec", name, re.I)) and len(test.strip()) > 7 and has_text(name, test.strip())


def denied():
    try:
        with open(".claude/settings.json", encoding="utf-8") as f:
            rules = set(json.load(f)["permissions"]["deny"])
    except (OSError, ValueError, KeyError, TypeError):
        return False
    shells = ["Bash"] + ["PowerShell"] * (sys.platform in ("win32", "cygwin", "msys"))
    return {"%s(~/%s-private/**)" % (tool, DIR) for tool in ("Read", "Edit")} | {"%s(*%s-private*)" % (tool, DIR) for tool in shells} <= rules


def git(*args, check=False):
    return subprocess.run(["git", "-c", "core.fsmonitor=", *args], stdout=subprocess.PIPE, text=True, check=check).stdout.splitlines()


def sections(plan):
    rows, cases = plan["rows"], plan["cases"]
    if any(r["goes"] not in LANES or (r["goes"] == "unchanged") == bool(r["routed"]) for r in rows):
        sys.exit("In each row, goes must be zdr, standard or own if routed is true, and unchanged if it's false.")
    blockers = ["%s: %s" % (r["entry"], r.get("why") or "not routed") for r in rows if r.get("why") or not r["routed"]]
    if os.path.exists("user-profiles-check/plan.json"):
        with open("user-profiles-check/plan.json", encoding="utf-8") as f:
            listed = " ".join(r["entry"] for r in rows).lower()
            others = json.load(f)["rows"]
        blockers += ["%s: in the user profiles plan, with no row by that name here" % r["entry"] for r in others if r["entry"].lower() not in listed]
        stale = [r["entry"] for r in rows if re.search(r"several|no (user )?profile", str(r.get("why")).lower()) and any(
            o["status"] == "tagged" and o["entry"].lower() in r["entry"].lower() for o in others)]
        if stale:
            sys.exit("The user profiles plan lists these as tagged, so update their why: " + plain("; ".join(stale), 300))
    changed = set(git("diff", "--name-only", "--relative", plan["base"], check=True) + git("ls-files", "--others", "--exclude-standard"))
    checks = []
    for name, command in sorted(plan["checks"].items()):
        code, out = shell(command, plan["trial"]) if command else (None, "")
        found = [re.findall(r"\d+ (?:pass|fail|error|problem)(?:ed|s)?\b", line) for line in out.splitlines()]
        last = [", ".join(counts) for counts in found if counts][-1:]
        checks.append("%s: %s" % (name, "not run" if code is None else "exit %d%s from %s" % (
            code, "".join(" (%s)" % plain(line, 70) for line in last), command)))
    return [
        (GOES, ["%s: %s" % (LANES[r["goes"]], r["entry"]) for r in rows] * bool(plan["commands"]["start"])),
        ("The docs pages differ from these steps", plan["page_differs"]),
        ("To check in this project, as Claude listed it", blockers),
        ("What routing doesn't send to the ZDR workspace, or doesn't cover. On the models your terms cover, customers who aren't eligible still need standard data retention", STANDING),
        ("Not tested from the entry point", [r["entry"] for r in rows if not r.get("tested_from_entry")]),
        ("Cases with no test", [c if not str(cases[c]).startswith("n/a") else "%s (Claude says %s)" % (c, cases[c])
                                for c in CASES if not has_test(cases[c])]),
        ("Your commands, tried on the throwaway database", trials(plan)),
        ("The start command, with wrong settings", refusals(plan)),
        ("Checks", checks),
        ("Files changed: compare them with the plan you approved", sorted(changed)[:300] + ["and %d more" % (len(changed) - 300)] * (len(changed) > 300)),
        (RULES, [] if denied() else [MISSING]),
    ]


def own_text(name):
    """The text of a file in the project's folder. None for a link, which could point at a file with names."""
    name = os.path.join(DIR, name)
    if os.path.isfile(name) and os.path.realpath(name) == os.path.join(os.path.realpath("."), name) and os.stat(name).st_nlink == 1:
        with open(name, encoding="utf-8", errors="replace") as f:
            return f.read(1 << 18)


def replace(name, text):
    path = os.path.join(DIR, name)
    if os.path.lexists(path):
        os.remove(path)
    with open(path, "x", encoding="utf-8") as f:
        f.write(text)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(url):
    agent = {"user-agent": "customer-zdr-eligibility"}  # the docs site refuses Python's default user agent
    return urllib.request.build_opener(NoRedirect).open(urllib.request.Request(url + ".md", headers=agent), timeout=20).read(1 << 20).decode("utf-8", "replace")


def docs_by_step():
    """The eligibility page's address, and its section for each step as lines, without code samples. A subsection that another step shows is left out."""
    try:
        url = re.search(re.escape(DOCS) + r"/[\w-]*eligib[\w-]*", fetch(DOCS), re.A)[0]
        text = fetch(url).translate({0x2018: "'", 0x2019: "'", 0x201c: '"', 0x201d: '"', 0x2013: "-", 0x2014: "-"})
    except (OSError, http.client.HTTPException, TypeError):
        return DOCS, {}
    text = re.sub(r'(?m)^ {0,8}<Step title="([^"\n]{1,200})".*', r"**\1**", text)
    text = re.sub(r"(?ms)^ *```.*?^ *```[^\n]*$|</?[A-Z][^<>\n]{0,300}>|^ *</?[a-z][^<>\n]{0,300}>[ \t]*$|^\|[ |-]+$", "", text)
    found = {n: re.search(r"(?ims)^(#+) [^\n]{0,200}%s[^\n]{0,200}\n(.+?)(?=^(?!\1#)#+ |\Z)" % heading, text) for n, heading in SECTIONS.items()}
    own = lambda part: re.sub(r"(?m)^#+ (.*)", r"**\1**", re.sub(r"(?ims)^(#+) [^\n]{0,200}(?:%s).*?(?=^(?!\1#)#+ |\Z)" % "|".join(SECTIONS.values()), "", part))
    return url, {n: list(filter(None, map(str.strip, own(m[2]).splitlines()))) for n, m in found.items() if m}


def markup(line, styled=True):
    """Escapes a line, then renders links to Anthropic's three hosts (others show as text) and, if styled, bold and code."""
    line = html.escape(plain(line.strip("| ").replace(" | ", ": ", 1) if styled and line.startswith("|") else line, 2000))
    if styled:
        line = re.sub(r"\*\*(.{1,200}?)\*\*", r"<b>\1</b>", re.sub(r"`([^`]{1,200})`", r"<code>\1</code>", re.sub(r"^\* ", "&bull; ", line)))
    link = r"https://(?:(?:platform|support)\.claude\.com|portal\.anthropic\.com)(?![\w@:-]|\.\w)(?:/[\w./#-]*\w)?"
    return re.sub(r"\[([^][]{1,200})\]\((%s)\)|(%s)" % (link, link), lambda m: '<a href="%s" target="_blank" rel="noreferrer">%s</a>' % (m[2] or m[3], m[1] or m[3]), line)


def page():
    """Writes the progress page from the checklist. Returns the lines that send the person to it."""
    text = own_text("CHECKLIST.md")
    if text is None:
        return []
    steps = re.findall(STEP, text)
    if [step[0] for step in steps] != list("1234567") + ["Later"]:
        return ["", "The checklist is from an earlier version of this command. Ask Claude to update it."]
    older = [OLDER] * (ONWARD not in text) + [FROM_ARTICLE] * (ARTICLE not in text)
    if "(PHI)" not in "".join(step[3] for step in steps):
        older += [ROUTED_PHI] * (GOES in text and ONWARD in text) + [PHI, "Ask Claude to update the checklist, which leaves out this warning."]
    try:  # the page runs status.js, so it must be the person's script's: one call with data, and not from the repository
        if os.path.lexists(os.path.join(DIR, "status.js")):
            json.loads(re.fullmatch(r"progress\((.{1,99999})\)\s{0,9}", own_text("status.js"))[1])
        if git("-C", DIR, "rev-parse", "--git-dir") and (  # the folder can be a repository of its own
                git("-C", DIR, "ls-files", ":(icase)status.js", check=True) or git("ls-files", ":(icase)%s/status.js" % DIR)):
            raise ValueError
    except (TypeError, ValueError, subprocess.CalledProcessError):
        with contextlib.suppress(OSError):
            os.remove(os.path.join(DIR, "progress.html"))
        return older + ["", "Didn't write the progress page, because %s/status.js is committed, was changed, or couldn't be checked with git. Remove it, from the repository too." % DIR]
    safe, (url, docs) = lambda line: markup(line, False), docs_by_step()
    quoted = lambda n: "<details open><summary>What the docs say</summary>%s<small>%s</small></details>" % ("".join("<p>%s</p>" % markup(line) for line in docs.get(n, [])), markup(
        "From %s, read when this page was written." % url if n in docs else "Couldn't read this section. It's linked from %s" % DOCS)) * (n in SECTIONS)
    items = lambda lines: "<ul>%s</ul>" % "".join("<li>%s</li>" % safe(line) for line in lines)
    parts = {title: re.findall(r"(?m)^- (.*)", body) for title, body in re.findall(r"(?m)^## (.*)\n\n((?:- .*\n)+)", text)}
    going = parts.pop(GOES, [])
    if denied():
        parts.pop(RULES, None)
    lanes = [(key, label, [line[len(label) + 2:] for line in going if line.startswith(label + ": ")]) for key, label in LANES.items()]
    filled = {
        "nonce": secrets.token_hex(16), "command": html.escape(GUIDE), "head": safe("".join(re.findall(r"(?m)^Nothing here.*", text)[:1])),
        "failed": "".join('<section class="bad">%s</section>' % safe(line) for line in re.findall(r"(?m)^Not ready.*", text)),
        "rail": "".join('<button data-step="%d"><b></b><span>%s<small></small></span><i>%s</i></button>' % (
            at, safe("Later: " * (n == "Later") + title), safe(who)) for at, (n, title, who, _) in enumerate(steps, 1)),
        "cards": "".join('<section data-card="%d"><small>%s, %s</small><h2>%s</h2>%s<h3>Your checklist</h3>%s</section>' % (
            at, "Step " * (n != "Later") + n, safe(who), safe(title), quoted(n), items(re.findall(r"(?m)^   - (.*)", body))) for at, (n, title, who, body) in enumerate(steps, 1)),
        "lanes": '<section><h3>%s</h3><div class="grid">%s</div></section>' % (safe(GOES), "".join(
            '<div class="lane %s"><b>%s</b>%s</div>' % (key, safe(label), items(rows)) for key, label, rows in lanes if rows)) * bool(going),
        "details": "".join("<details><summary>%s (%d)</summary>%s</details>" % (safe(title), len(lines), items(lines)) for title, lines in parts.items())}
    try:
        replace("progress.html", re.sub("@(%s)" % "|".join(filled), lambda m: filled[m[1]], HTML))
        if not os.path.lexists(os.path.join(DIR, ".gitignore")):
            replace(".gitignore", "status.*\nprogress.html\n")
    except OSError:
        return older + ["", "Couldn't write the progress page. The steps are in %s/CHECKLIST.md." % DIR]
    return [MISSING] * (not denied()) + older + ["", "Open your progress page for the steps and details:", "  " + pathlib.Path(DIR, "progress.html").absolute().as_uri(),
            "To go on, run this in your own terminal, from the project root. It walks you through the steps:", "  " + GUIDE]


def status():
    """The steps: from the person's script once it has run, with what the project and the docs show."""
    lines, seen = ["Steps to offer ZDR to your customers:", ""], own_text("status.txt")
    if seen is not None and not git("ls-files", os.path.join(DIR, "status.txt")):
        lines += [plain(line, 400) for line in seen[:1 << 14].splitlines()] if "\n2. Deploy: " in seen else [
            "Your saved status is from an earlier version of this command. It's refreshed when you run the guide."]
    else:
        lines += START + ["Now: step 1 of 7, terms", "Next: " + ("step 1 of %s/CHECKLIST.md" % DIR if os.path.exists(DIR + "/CHECKLIST.md") else "Claude builds its part")]
    try:
        index = fetch(DOCS)
        for url in re.findall(re.escape(DOCS) + r"/[\w-]*eligib[\w-]*", index, re.A)[:1]:
            lines.append("The steps for checking eligibility and setting up workspaces are on %s." % url)
            if DOCS + "/offer" not in index:
                return "\n".join(lines)
        url = re.search(re.escape(DOCS) + r"/offer[\w-]*", index, re.A)[0]
        steps = map("".join, re.findall(r'(?m)^(?:\d\. \*\*(.{1,200}?)\.?\*\*| {0,8}<Step title="([^"\n]{1,200})")', fetch(url)))
        steps = plain("; ".join(steps).replace("\u2019", "'"), 500)
        lines.append("Steps on %s: %s." % (url, steps) if steps else "The steps for offering ZDR are on %s." % url)
    except (OSError, http.client.HTTPException, TypeError):
        lines.append("The docs couldn't be read. The steps are linked from %s." % DOCS)
    return "\n".join(lines)


def main(args):
    sys.stdout.reconfigure(encoding="utf-8")  # a Windows pipe defaults to a code page that can't print every home folder name
    if args in (["status"], ["status", "--all"]):
        lines = status().splitlines()
        short = [line for line in lines if not re.match(r"Steps to|\d\. |List:|Matched|Last |Marks:|This script can't|The steps for|$", line)]
        short.sort(key=lambda line: not line.startswith(("Now:", "Next:")))
        short += [line[3:] for line in lines if line.startswith("7. ") and "Now: step 7 of 7, routing" in lines]
        return print("\n".join((lines if args[1:] else short) + page()))
    if args[:1] == ["read"]:  # the end of the export trial's pipe
        rows = unlock(args[1], sys.stdin.read()).replace('"', "").splitlines()
        return print("zdr: rows=%d" % (len(rows) - 1) if rows[1:] and rows[0] == HEADER else "wrong form")
    if args != ["run"]:
        sys.exit(__doc__ + "\nCases: " + "; ".join(CASES) + "\nNot covered by routing: " + "; ".join(STANDING))
    try:
        with open(os.path.join(DIR, "plan.json"), encoding="utf-8") as f:
            plan = json.load(f)
        if not re.fullmatch(r"\w[\w./-]*", plan["base"]) or "=" not in plan["trial"] or not all(
                "{env}" in c for c in plan["commands"].values() if c):
            sys.exit("base must be a commit, trial must name the throwaway database, and each command needs {env}.")
        if any("|" in c for c in plan["checks"].values() if c):
            sys.exit("A check can't have a pipe, because the pipe hides its exit code.")
        found = sections(plan)
        text = "\n\n".join("## %s\n%s" % (title, "".join("\n- " + plain(line, 400) for line in lines)) for title, lines in found if lines)
        names, shown = plan["settings"], {k: plain((v or "not built").replace("{env}", ""), 400) for k, v in plan["commands"].items()}
        watch = ("To get an alert on a new list version, set %s, then run and schedule: %s" % (plain(names["watch"]), shown["watch"])
                 if plan["commands"]["watch"] else "With a list file, nothing alerts you to a new version. As a precaution, ask whoever sends the file how you'll hear about one.")
        tenants = "\n   - If some tenants are your company's own, list their IDs in the %s setting." % plain(names["own_tenants"]) * bool(names["own_tenants"])
        steps = STEPS.format(script=SCRIPT, docs=DOCS, page=PAGE, cmek=CMEK, article=FROM_ARTICLE, phi=PHI, routed_phi=ROUTED_PHI, retention="https://platform.claude.com/data-controls/retention",
                             workspaces="https://platform.claude.com/docs/en/manage-claude/workspaces#create-a-workspace", tenants=tenants, mode=plain(names["mode"]), migrate=shown["migrate"], watch=watch, settings=plain(
            ", ".join(names[k] for k in ("zdr", "standard", "own", "models") if names[k]), 300))
        if not plan["commands"]["start"]:
            steps = re.sub(STEP, lambda m: m[0].replace(m[4], "   - %s\n" % NO_ROUTING[m[1]]) if m[1] in NO_ROUTING else m[0], steps)
    except (OSError, ValueError, KeyError, TypeError, AttributeError, subprocess.CalledProcessError) as e:
        sys.exit("Fix %s/plan.json (%s: %s). Run this script alone for the format." % (DIR, type(e).__name__, plain(e)))
    head = ("Nothing here shows that ZDR is on, or how routing behaves in production. A script ran the commands and checks below. "
            "The entry points, reasons and test names are Claude's, and an engineer must review the diff.")
    failed = re.findall(r"(?m)^- (\w+: FAILED|STILL STARTS.*|DOESN'T START.*|The start check refused good settings|\w+: exit -?[1-9]\d*|\w+: exit 0 \([^)]*\b[1-9]\d* (?:fail|error)\w*)", text)
    checks_failed = [line.split(":")[0] for line in failed]
    failed = ["", "Not ready, because of: " + "; ".join(failed)] * bool(failed)
    replace("CHECKLIST.md", "\n".join(["# ZDR checklist", "", head] + failed + ["", text, "", "## Steps", "", steps, ""]))
    _, differs, blockers, _, entries, cases, _, _, checks, _, _ = (lines for _, lines in found)
    built = ["the customer export", "the eligibility record"] + ["the list watch"] * bool(plan["commands"]["watch"]) + [
        "routing, which is off until you turn it on"] * bool(plan["commands"]["start"])
    built = ", ".join(built[:-1]) + "," * (len(built) > 2) + " and " + built[-1]
    named = lambda found: ", ".join(plain(name + "".join(" " + n for n in re.findall(r"^exit 0 (\(.*?\)) from ", rest))) for name, rest in (
        line.split(": ", 1) for line in checks) if rest.startswith(found) and name not in checks_failed)
    gaps = len(entries) * bool(plan["commands"]["start"]) + sum("(Claude says n/a" not in line for line in cases)
    print("\n".join(["Claude wrote %s." % built + " It isn't ready: see the last line." * bool(failed), "Passed: %s. Not run: %s." % (named("exit 0") or "nothing", named("not run") or "nothing"), "",
                     "This doesn't turn on ZDR, and nothing here can show whether it's on. An engineer must review the changes.",
                     "With them, read these on the progress page: things to check (%d), differences from the docs (%d), untested cases (%d)." % (len(blockers), len(differs), gaps)]
                    + page() + failed))


if __name__ == "__main__":
    main(sys.argv[1:])
