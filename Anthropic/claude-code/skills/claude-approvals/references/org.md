# Claude Approvals: one policy for a whole organization

A reference file of the skill `claude-approvals`. Read `SKILL.md` first: everything there above "Workflow" binds here too. A section named in quotation marks that this file lacks stands there. `SKILL.md` and `references/...` count from the skill's folder, not from the repository.

**Contents:** The config repository; Paths; The organization's rules and a repository's own; A first organization policy; Shared locals; Shared classifiers; Several code hosts; Changing it; When a check is red or missing.

## The config repository

- The organization's policy file is the root `.claude/approvals.yml` on the default branch of one repository: `claude-config`, unless an admin picked another. If you cannot tell which, ask. A personal GitHub account can have one too.
- An admin of the Claude organization creates or picks it, and switches the organization policy on or off, in Claude's admin settings, under Edit on the GitHub organization's row of the repositories table. It is on by default, so merging the file is enough.
- Several GitHub organizations of one Claude organization can pick the same repository. A team counts only in its own GitHub organization, so list one for each.
- It is an ordinary repository as well: the same file is its own root policy file.
- It reaches only repositories where the Claude GitHub App is installed, and none where an admin switched Claude Approvals off. Recommend that an admin install the App on the whole GitHub organization.
- **Read the organization's file before you edit or explain another repository's.** If you cannot, say that its rules may change your answer. An edit to it is a pull request to the config repository: from another checkout, give the diff as text unless the person sends you there.

## Paths

| In the organization's file | Covers |
|---|---|
| `"**"`, `"docs/**"` | the config repository alone |
| `"org:**"` | every file of every repository, the config repository and future ones too |
| `"org:web-*/**"` | every file of the repositories whose names start with `web-` |
| `"org:*/docs/**"` | the top-level `docs` folder of every repository |
| `"org:**/migrations/**"` | a `migrations` folder at any depth, in every repository |
| `"!org:sandbox/**"` | leaves the repository `sandbox` out of this rule |
| `"!org:*/docs/**"` | leaves `docs` out everywhere; `"!docs/**"` does so in the config repository alone |

Write no owner in front of a name, and always a path after it: `"org:web/**"`, since `"org:web"` refuses the file. `*` is a name's only wildcard, so list several repositories one by one. Patterns go by name: a rename can move a repository out of a rule or into an exemption, and where GitHub organizations share the file a name matches in each. `org:` works in this one file: anywhere else it matches nothing.

## The organization's rules and a repository's own

The organization's file stands above each repository's root file, as a root file stands above a directory's ("How a policy decides", point 9). Where a repository has no policy file, or only observes, the organization's rules decide and enforce.

| The wish | On the organization's rule | A repository's own rules |
|---|---|---|
| A default | no `nested` line | replace it wherever one applies, also with less |
| A minimum: "every repository must", "nobody can opt out" | `nested: inherit` | count beside it, so they can only ask for more |
| Pass these changes whatever a repository asks | `nested: bypass` | are skipped where it applies, stricter ones too |

- **`nested: bypass` loosens.** Write it only where the person asks to overrule the files below, on narrow `paths`, and say that those files' owners and freezes stop counting there. Other rules of its own file stop counting too, unless marked `nested: inherit`. A protected file still takes one person. Any policy file can use it over the files below, but it never skips a minimum above.
- **Whoever can edit or add a policy file can bypass every file below it.** Where a directory's rules are stricter than the root's, recommend a `nested: inherit` rule on `"**/.claude/**"` in the root file that asks as much as the strictest directory does.
- **Before you write `nested: bypass`,** look for a condition that reads a classifier with the `reviewers` tool, in every repository that the rule reaches. The two together can turn the check red, so move that classifier under `advisory` first.
- **A repository cannot opt out of a minimum.** Say so, and offer a `"!org:<name>/**"` item in the organization's rule, or a narrower one, for that file's owners to decide.
- **Keep a minimum narrow.** Wherever it applies, its `claude: comments` stops Claude approving, and without a `reuse` of its own a push drops approvals that the repository's rules would keep.
- **To exempt a repository wholly,** leave it out of every rule. If it has no policy file of its own, Claude Approvals then judges nothing there.
- **Public or private:** `settings/repo_visibility` is `public`, `internal` or `private`, compared with `=` or `!=`, without quotes. To ask more of public repositories, add a `nested: inherit` rule with `settings/repo_visibility = public` as its `if`. In other repositories that rule matches nothing, so they need another.

## A first organization policy

```yaml
# .claude/approvals.yml: a sample for the config repository
version: 1
mode: observe
locals:
  exempt: ["!org:sandbox/**"]
  security: [acme/security]
rules:
  - purpose: "The default: two people. A repository's own rules replace it."
    paths: ["org:**", "@exempt"]
    verdict: { claude: comments, seats: 2 }
  - purpose: "A change to any repository's review rules takes someone from security who is not an author."
    paths: ["org:**/.claude/**", "org:**/REVIEW.md", "org:**/.gitattributes", "org:**/.gitmodules", "@exempt"]
    nested: inherit
    verdict: { claude: comments, seats: [{ count: 1, from: ["@security", "!pr/authors"] }] }
```

- Have one rule on `org:**` with no `if`. Where the rules that match a pull request all have a false `if`, its check is red.
- Keep a rule like the second: without it, whoever meets the default can loosen a repository's policy, or this file. Until you are told which team, write `humans` in its place, and ask.
- People count only in repositories where they have write access. Say that a team without it, or two seats where one person has it, locks that repository.
- Under `mode: observe` its rules block nobody, and repositories' own files go on enforcing. Start with it unless the person asks to enforce. To go live, see recipe 10: the check holds a merge only where GitHub requires it.
- A rule that reads `claude/code_review` or a shared classifier brings paid runs in every repository that it covers, also while it observes. Say so before it merges. Naming neither leaves Code Review as it was in other repositories. In the config repository it stops automatic reviews, as any root file does (recipe 12).
- Whoever can push to the config repository sets the rules of every other. Recommend a protected default branch, the required check there, few admins and no deploy key that can write.

## Shared locals

A repository's policy files can use the organization's locals as they use those of any file above: `"@security"`, or `"@^security"` where the file has a local of that name itself. Keep a team or a list of exempt repositories in one local, as the sample does.

- A local of `org:` paths works in the organization's file alone.
- Merge a local before another repository uses it, and take it out everywhere before renaming or deleting it. A file that names a missing local is refused.
- Once the organization's file has any local, even while it observes, a fork's pull request that edits a policy file of a public repository is red, whoever approves, since checking it could reveal those locals. Somebody with write access opens it from a branch instead.

## Shared classifiers

- One in the config repository's root `.claude/classifiers/<name>/` is `org/<name>` (the word `org`, not the organization's name) in every repository's policy files, with or without an organization policy file. What `references/classifiers.md` says of `repo/` classifiers holds for it, except as said here.
- It judges the pull request's repository, not its own. Keep all of its text in `def.yml` or `prompt.md`: the run reads no other file of the folder.
- In the organization's policy file, `repo/<name>` is the same classifier. In another repository it is that repository's own.
- One with the `reviewers` tool can stand under an enforced rule's `advisory`, but no condition outside the config repository may read it.
- Merge it before another repository's rule names it, and take its name out everywhere before renaming or deleting it: a policy file that names a missing one is refused.
- Say that an edit to it reaches every repository that reads it, and that a refused definition keeps the check red wherever a rule's reading comes to it, whoever approves: `= error` does not catch that. Repair it in the config repository.
- What it writes on a pull request is public in a public repository, and can give away its prompt. Keep secrets out of it.

## Several code hosts

**Only for a company on more than one code host,** such as github.com and a GitHub Enterprise Server, or for a repository that is moving between two. On one host, write plain names, and neither suggest nor add a prefix.

The same login on two hosts can be two people, so nothing is translated. A login, team or bot can name its host in any policy file: `github:ana-acme`, `github:acme/security` and `github:bot:renovate` on github.com alone. GitHub Enterprise Server and ghe.com go by hostname, with no port: `ghe.acme.com:ana`, `acme.ghe.com:ana`. `humans`, `pr/authors`, `bot:claude` and the like take no prefix.

- A repository counts only its own host's names, and passes over the others. List each person or team once for each host: `[github:acme/security, ghe.acme.com:corp/security]`. Ask for each name; guess none.
- A seat with no name for a host cannot be filled there. A name in a `"!"` item or a condition is one account too, so write one for each host: `"!github:ana-acme"`.
- In a repository's own file, a plain name means that repository's host. For a move, list both: `[github:ana-acme, ghe.acme.com:ana]`.
- In the organization's file, a plain name means the config repository's host. Where any rule or local brings one to a repository on another host, the file is refused there and every pull request is red, even while it observes. So add the prefixes before a GitHub organization on a second host picks this config repository.

## Changing it

- Say which repositories an edit reaches.
- **A freeze on `org:**` blocks its own undoing,** since it covers the config repository. Write the freeze as a rule of its own, leave that repository out by its real name (`"!org:claude-config/**"`), and keep another enforced rule on it. Mark the freeze `nested: inherit`, or each repository's own rules replace it.
- **The rules end everywhere** when the file or the repository is deleted, the App loses access to it, a repository found by its default name is renamed, or an admin switches the organization policy off. Each repository is then left with its own files, if any. With none, a check required on the default branch normally ends neutral, which GitHub counts as passing: tell the person. Shared locals go too, and so do shared classifiers unless only the file is deleted. A file that names one is then refused: take those names out first.

## When a check is red or missing

- The check names "your organization's policy file": the rule or the fault is in the config repository, and no edit in this repository lifts a minimum.
- An organization's file that does not load turns the check red in every repository, on its own repair too. Somebody who can bypass the branch rules merges the repair.
- A repository gets no check: see whether the App is installed there, whether an admin switched Claude Approvals or the organization policy off, and whether the rule's `paths` open with `org:`.
