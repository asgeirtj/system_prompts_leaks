---
name: claude-science-migration
description: "Read this first when the user can't sign in to or open the standalone Claude Science app, or wants to migrate, find, export, reinstall or uninstall it or its projects, chats or files (the .claude-science folder). Claude Science has moved into Claude."
---

# Moving from the standalone Claude Science app

Access to the standalone Claude Science app ended December 16, 2026, except on Enterprise, where it ends January 8, 2027. Claude Science continues in Claude at https://claude.ai/science.

The user may think their work is gone. Open your answer by saying their saved work isn't deleted and sending them to https://claude.ai/move-claude-science to add it to Claude. That page walks them through it, so give it before any explanation or other step. They don't need a backup first: adding uploads a copy and leaves the originals alone. The exception is someone who can't add their work, such as when their organization doesn't allow it: say it isn't deleted, and open with the FAQ below, which explains how to download or copy it.

Close your answer with the official FAQ, https://claude.com/docs/claude-science/migration-faq, so they can check what you told them. Give both links in your final answer, even if you also did something for them.

## Adding their work to Claude

They do this themselves in a browser, on the computer where they used the app, even after their access ends. They should quit the app first; closing its window isn't enough. On Team and Enterprise, an admin may need to allow it. Organizations with HIPAA compliance enabled should check the FAQ below for their deadline.

The page asks for the `orgs` folder, so find it and give them its full path. It's in `.claude-science` in their home folder. If `data_dir` in `.claude-science/config.toml` names another location, check both, since each may hold projects. If they used a server, they run `claude-science stop` there and copy `orgs` to their own computer, if their institution's data policies allow it.

## Protecting their work

The folder may hold the only copy of their app work.

- Don't move, rename, edit or delete anything in it to fix a problem. That can stop them adding it to Claude.
- Don't uninstall the app to reinstall it, or suggest that. It can't be downloaded again, and nothing on their computer restores access once it has ended.
- If they want the app or folder removed, check first that they've saved what they need. On Windows, uninstalling with `--purge` permanently deletes their work.

## Getting files without the app

If they ask you to get their files or chats out, give the link and also do it, by copying from `orgs` to a new folder. Each version is a separate file, with a name like `v1a2b3c4d_Figure2.png`. Before reading a database in there, copy it elsewhere along with any `-wal` file, and read the copy.

For anything else, read https://claude.com/docs/claude-science/migration-faq. Before their end date, the app may only need an update (https://claude.com/docs/claude-science/update-claude-science) or another fix (https://claude.com/docs/claude-science/troubleshooting).
