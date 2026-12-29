# Home Assistant

Runtime assets for the Home Assistant that the agent installs on the VM when
the user asks for it. The build installs them at
`/opt/hatch/skills/home-assistant`; the runtime cell reads them at
`/opt/muse/assets/home-assistant`.
`~/docs/devices/home_link/integrations/home_assistant.md` tells the agent when
to run which command and how to read its result.

- `home-assistant` is the agent's interface: `status`, `install`, `start`,
  `stop`, `setup`, `rollback`, `step-text` and `put-file config/<path>`, each
  printing one JSON object. It keeps the install in `~/homeassistant`:
  - `status` separates installed, running and ready; onboarded and
    credentials valid; each user-added integration's configured and connected
    state; whether the service routes through the Link; an update to the
    pinned release; and installs made another way.
  - `install` installs or upgrades to the pins in `pins.json`: the pinned uv
    (checksum-verified), the pinned uv-managed Python, and only the
    hash-locked packages in `requirements.lock`. It holds
    `~/homeassistant/installing` while it changes the environment, which keeps
    the service and its ensure timer off; it restores the old environment if
    the build fails or is interrupted. Before an upgrade it keeps the old
    environment and a copy of the database and `.storage` in `previous/`.
    `install.json` records the release, Python, uv, lock and routing-module
    hashes. After the lock it installs what Home Assistant would otherwise
    download on its first start: the requirements of `default_config`, the
    integrations it always sets up, the entity platforms (manifests with
    `"integration_type": "entity"`), the configured ones (config entries and
    top-level `configuration.yaml` keys), their dependencies and the discovery
    integrations their manifests imply, and those of the auth providers and
    MFA modules (`REQUIREMENTS` in `homeassistant/auth/*/`), under Home Assistant's
    `package_constraints.txt` (`runtime_requirements` in the result). That
    step is best-effort for an install the agent runs.
  - `rollback` restores `previous/`: the old environment and the database it
    used, since a newer release migrates the database forward.
  - `setup` onboards Home Assistant: it saves the generated owner password
    (`~/homeassistant/config/muse_owner.json`, mode 0600) before creating the owner, resumes
    an interrupted onboarding by signing in with it, and stores a long-lived
    token.
  - `step-text` reads a config flow reply on stdin and adds the step's
    title, instructions, field labels, error, abort, menu and progress text
    from the integration's English translations (a custom integration's when
    one replaces the core integration). The flow API returns only ids, so
    without it the agent misses steps such as "press the button on the
    bridge". Home Assistant's own refusals pass through as `error`.
  - `sync-adapter` runs before every service start and brings the routing
    module up to the shipped one.
- When updates happen: a new routing module takes effect at the next service
  start. A new Home Assistant release (a new `pins.json` and lock) takes
  effect only when the agent runs `install`, which it does after `status`
  reports `update_available` and the user agrees, because the release
  migrates the database. The exception is a security floor (below).
- `muse_link_route.py` is loaded at interpreter start through
  `muse_link_route.pth`. With `MUSE_LINK_PROXY` set, Home Assistant's TCP
  connections to private (RFC 1918) IPv4 addresses become HTTP CONNECT
  tunnels through the Link proxy, under Sentinel's tunnel policy and
  approvals. Its docstring lists the supported callers;
  `scripts/tests/test_home_assistant_link_route.py` pins them.

The runtime cell's `home-assistant.service`, `home-assistant-ensure.timer` and
`home-assistant-security-upgrade.timer` are written by `bundle-setup/crates/spawnd/templates/runtime_cell/ensure-rootfs.sh`
on every cell start.

## Security floor

`security_floor` in `pins.json` is the oldest release Muse leaves running
without upgrading it. Keep it equal to `home_assistant` until a release fixes
a vulnerability, then raise it with that release; it must never be above
`home_assistant`.

- `home-assistant-security-upgrade.timer` in the cell runs `home-assistant
  security-upgrade` as root 10 minutes after `home-assistant ensure` first
  finds an enabled install in a boot, then every 6 hours. `ensure` starts the
  timer before it looks at the `installing` marker, so an upgrade cut off
  mid-way, which leaves the service off, is still settled; a VM without an
  enabled install never runs it, and a guest home that arrives late is
  covered. Each run starts with a sandboxed `status`, which hands the
  tree over, and stops there unless the install is below the floor. It runs
  under the guest's own systemd, so the cell's seccomp filter covers it and
  the sandboxed steps it starts.
- It downloads nothing itself. First it reloads `home-assistant.service`,
  whose `ExecReload` runs `prefetch` as Home Assistant, in its cgroup: that
  builds a scratch environment under `.cache/` with the pinned release and
  the packages Home Assistant needs at startup (`runtime_requirements`
  above), which leaves them in uv's cache, while the running release keeps
  serving; `status` reports the unit's `reloading` state meanwhile as
  running. If Home Assistant exits during the download, systemd restarts it
  only after the download ends. Sentinel sees Home Assistant's own requests
  (`runtime.home_assistant`), so they pass on the user's standing allow for
  Home Assistant and PyPI, and otherwise raise Home Assistant's ordinary
  approval card. No managed rule allows them: a rule keyed on an in-cell
  binary path would give the same requests to any caller that resolves to it.
  A failed or unanswered download costs the running release nothing and is
  retried on the backoff below. Only after a download does it run `install`,
  from the cache (`UV_OFFLINE`). Every sandboxed step but `status` runs in a
  network namespace of its own with nothing in it, so Home Assistant's code
  (its uv, its manifests, its cache) cannot reach the network from this
  unit; requirement strings that are options, URLs or paths are dropped. It
  then waits up to 15 minutes for the release to be ready outside recovery
  mode, and runs `rollback` otherwise.
- A failed attempt at the same release is retried after 6 hours, then a day,
  then a week. Each attempt is a download, maybe with a card the user leaves
  unanswered, and maybe an install that stopped the service, so once at least
  3 attempts have failed over at least a week it gives up on that release
  (`gave_up`) until the user's own `install`: at most four attempts, and a
  PyPI outage, a suspended VM or a weekend's unanswered card does not end it. An automatic
  rollback keeps the database it replaced in
  `replaced-automatic-<time>/` and deletes older such copies, so repeated
  failures keep one copy; a rollback the user runs keeps every copy.
- It records the upgrade as pending before `install`. A run stopped with the
  cell neither counts as a failure nor skips the check: the next run finishes
  or undoes the install, and checks a pending release that is installed. A
  change killed before it could settle leaves its `installing` marker, which
  keeps the service off, so each run first runs `start` on an enabled install
  in that state, and does the same after its own `install` or `rollback` did
  not report success.
- The user's `install` or `rollback` during the 15-minute wait ends it. A
  release they `stop` and leave stopped is not rolled back; if they `start`
  it again the wait and its rollback go on, so restarting a release that is
  slow to come up does not cost it its rollback.
- It skips a stopped or not running install, a change that is running or
  that `start` could not settle, a release the user rolled back (`held`;
  their next `install` clears it), and an install whose Python or uv differs
  from the pins: those come from GitHub, and only the install the agent runs
  downloads them. Once a release moves either and the user does not install
  it, every later security floor skips that install too. `status` reports an install below the floor as
  `below_security_floor`.
- `install` refuses a pin older than the installed release, and `status`
  then reports no update: after a bundle goes back, the old release would run
  on a database migrated forward.
- Root-only state in `.home-assistant-command/security-upgrade.json` in the
  guest home, beside `~/homeassistant` and outside the tree Home Assistant can
  write (its user sees no other part of the home), holds the pending, last,
  failed and held upgrades; `status` reports them as `auto_upgrade`, and
  while the unit is `reloading` adds `auto_upgrade.downloading`, so a
  download's open approval card has an explanation. The
  cell's root filesystem is rebuilt with each new base image and stays behind
  when a VM is replaced, so the state is kept where the install is.

## Sandbox

Home Assistant runs third-party integrations and can be reached from the
home network, so it runs as its own user, `homeassistant` (in-cell uid 8123),
and sees only `~/homeassistant` and the egress CA, with no capabilities.

- `home-assistant-prepare.service`, which every start of the service pulls
  in, and the command whenever root runs it, create the user with
  `systemd-sysusers` and give it everything under `~/homeassistant` (systemd
  resolves `User=` before any `ExecStartPre=`, so this cannot be a step of
  the service itself). Home files can carry a host group the cell does not
  map; as their owner, the cell's root moves them to its own group first. The walk holds directory descriptors and never follows a
  symlink (`os.fwalk`), so a tree Home Assistant can change cannot redirect it.
- A file with another hard link (uv links packages from its cache) is copied
  into place rather than chown-ed, so a link outside the tree keeps its owner.
- Run as root, the command does its work in a child: a private mount
  namespace hides every home except `~/homeassistant`, the cell's host sockets
  except the egress CA, other users' processes and the shared temp dirs, and
  `setpriv` drops to `homeassistant` with no capabilities. Its Python runs
  isolated (`-I`) with an environment built from scratch. Code under
  `~/homeassistant` (the venv, its Python, `uv`) never runs as root.
- The child never asks root for anything. Root's own work happens before the
  child starts and after it exits, chosen by the command's name and only the
  boolean `ok`, `enabled` and `installed` fields of the child's result
  (`before` and `after`):
  - Before `install` and `rollback`, root takes the change lock
    (`/run/home-assistant-command/hold.lock`, passed on to the child) and then
    stops the service. `home-assistant-ensure.service` runs `home-assistant
    ensure`, which holds the same lock from its checks until its start is
    queued, so nothing restarts Home Assistant while the change writes its
    `installing` marker and replaces the environment.
    The timer itself is never stopped, and the kernel drops the lock with the
    last process holding it: when the agent's activity is stopped and the
    whole command is killed before root's `after`, the timer brings back an
    enabled Home Assistant within a minute, unless the change was cut off
    mid-way and left its `installing` marker (the next `start` or `install`
    settles that). After the command, root starts the service when the change
    succeeded, when it failed and was undone while `enabled` exists, or, when
    the child never reported back, when it was running before.
  - After `start`, root starts the service and the timer; after `stop`, it
    stops the service.
  - Before `status`, root reads the service's state, its environment and, while
    it is active, the journal's recovery-mode line, and hands them to the child
    as JSON in `HOME_ASSISTANT_SYSTEMD_FACTS`. After it, root runs the scan for
    other installs when the child reports nothing installed.
  A SIGTERM is passed to the child, which settles an interrupted change and
  still reports, so root's work after it runs as for any failed change.
- `security-upgrade` alone also decides from the sandboxed `status`'s
  `installing`, `install_interrupted`, `running`, `ready` and `recovery_mode` booleans and
  its install's release, Python and uv, kept only when the release parses as
  one. Home Assistant can misreport them to avoid an upgrade, which it could
  do by breaking its install anyway. While it waits for a release to come up,
  root polls the unit, the journal and the port, never the tree.
- `step-text` and `put-file` read stdin: the child's stdin is the caller's, and
  the child reads at most 4 MiB. The child's stdout carries only its one JSON
  result.
- `put-file config/<path>` writes its stdin to that file as Home Assistant's
  user. It opens every directory relative to the last without following a
  link (`O_NOFOLLOW`), creates missing folders, refuses a link at the target,
  and replaces the file through a fresh temp name, so a tree Home Assistant
  can change cannot redirect the write. The agent writes into
  `~/homeassistant/config` only this way.
- The child stays in the caller's process tree, so Sentinel attributes its
  downloads as before.

Home Assistant still installs each integration's own packages from PyPI when
the integration is added; the lock covers Home Assistant Core.

## Updating the pinned release

1. Set `home_assistant` in `pins.json` to the new release and `python` to the
   newest uv-managed Python that satisfies its `requires_python`. Update the
   `uv` version and both checksums from that uv release's `.sha256` files if
   uv moves too.
   When the release fixes a vulnerability, raise `security_floor` to it too
   (see Security floor), and keep the pinned Python and uv unless the release
   needs newer ones: an install whose Python or uv differs from the pins
   reaches the floor only through an `install` the user agrees to, never
   automatically.
2. Regenerate the lock:

   ```bash
   echo "homeassistant==<release>" > /tmp/ha.in
   uv pip compile /tmp/ha.in --python-version <python> --universal \
     --generate-hashes --no-header --annotation-style line \
     -o hatch-skills/runtime-assets/home-assistant/requirements.lock
   ```

3. On a test VM with an existing install, run `home-assistant install`, check
   `status`, add an integration over the Link, run `rollback` once, and update
   the guide's "Last verified" line.
