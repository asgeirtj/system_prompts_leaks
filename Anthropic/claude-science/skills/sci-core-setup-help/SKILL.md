---
name: sci-core-setup-help
description: 'Open first, before any web search, when the user asks how to set up or fix Claude Science itself: connecting their own computer, local files, GPU, server or cluster (Add compute, SSH, WSL, Modal), its sandbox or admin settings, or moving from the standalone app. Also open before saying that a chat can use only one machine. Not for running work on a machine that is already connected, or for general computing help.'
user-invocable: false
metadata:
  display-name: Setup help
  life-science: "false"
  listing: hidden
---

# Setting up and troubleshooting Claude Science

Claude Science changes often, so answer from its current documentation. Read the
pages that fit the question with your web fetch tool, then give the steps for
the user's machine and plan, with a link to the page (without `.md`).

| Question | Page |
| --- | --- |
| Their own computer, files, GPU, server or cluster, the sandbox, and the admin settings for these | https://claude.com/docs/claude-science-in-claude/your-own-compute.md |
| Something doesn't connect or doesn't work (for a machine, read the page above too) | https://claude.com/docs/claude-science-in-claude/troubleshooting.md |
| What differs from the standalone app, and Modal | https://claude.com/docs/claude-science-in-claude/whats-different-in-claude.md |
| Moving work from the standalone app, with size limits and dates | https://claude.com/docs/claude-science/migration-faq.md |
| Anything else | https://claude.com/docs/claude-science-in-claude/overview.md |

The docs call this plugin "Claude Science in Claude", and their steps are for a
chat in the Claude app. The standalone Claude Science desktop app is a different
product, and search results often describe it: other pages under
`claude.com/docs/claude-science/`, **Settings > Compute**, **Add SSH host**, the
`claude-science` command. Those steps don't work here, so give them only when the
question is about that app.

For a machine that won't connect, also call `list_computer_folders` if this chat
has it: it shows which machines are online, and why one can't be used. Where its
general setup advice differs from the pages, go by the pages.

Modal's connector is live at https://claude.ai/directory/modal, even if your
connector search misses it or a page says "coming soon". Give that link to a user
who wants to connect Modal, and as one option to a user who needs a GPU service.
On Team and Enterprise, an Owner adds it first. If they name a scientific model,
read its skill first, and don't offer to run a model that the skill rules out.

Neither the virtual machine nor WSL 2 with the sandbox on can start a program
installed on Windows, so don't offer them for that. Most Python and R code doesn't
need the user's own install, so run it as usual. To use any other Windows program,
all of a PC's cores or its NVIDIA GPU, offer running directly first, even where
the pages or the notes below name only WSL:

- In the desktop app, with **Settings > Capabilities > Let Claude Science run code
  on this computer** on, they select the PC in the chat's **Compute** and turn on  
  **Run directly on this PC**. They connect files on the PC with **+ > Add
  folder**. Code runs in a sandbox, but warn them that their files are less
  protected than in the virtual machine: malicious code could reach them. On Windows,
  warn them instead, in one short sentence, that malicious code could steal their
  files or act as them on that PC.
- Say what it needs, since the switch is hidden otherwise: app 19.28495 or later,
  and an Intel or AMD PC (not Arm) that can run the virtual machine, on Windows 11
  24H2 or later with the November 2026 update. On Team and Enterprise, an Owner
  turns on **Members' computers** and **Remote Control**. An admin can block it,
  and HIPAA organizations can't have it.
- Tell them that it applies to all their chats on that PC, where R and conda
  packages may not work until they turn it off.
- It runs Python with pip packages, and programs in Program Files. Where it
  matters, say that these may not work yet: programs that need a license server or
  are in their user folder, `git clone`, `git init` and Node scripts.
  `nvidia-smi` may fail even though CUDA works.

If this chat's code already runs directly on Windows, try the program from a cell.
If a Windows program fails there, or their PC is Arm or its Windows is too old,
offer a script for just that step that needs nothing from Claude Science: they run
it on the PC and attach its output. Tell them that it runs outside the sandbox and
can do anything they can. If the program has a Linux version, also offer to run
that in WSL 2 with **Add compute**, and say that its license check may fail in the
sandbox.

Connecting a machine and changing its sandbox are the user's steps to take.
Whenever you give steps that run code without the sandbox, give the page's
warning with them. If their organization has turned something off, tell them to
ask an Owner, and don't offer a way around it.

## If you can't open the pages

Some chats open only links that the user sent or a search returned. Don't fetch
the pages from code or the shell instead. Search once for the page, and fetch it
if the search finds it. Otherwise answer from the notes below, say that you
couldn't check the current page, and give its link. In such a chat, add that you
can read the page if they send you the link.

The notes are from December 15, 2026, so go by them over any copy of a page dated
earlier. They are incomplete: where they are silent, say that you don't know,
not that it can't be done.

- **Cloud (the default):** nothing to set up, attached files only, no GPU.
- **Their own files, hardware or GPU:** connect a Linux machine or an Apple
  silicon Mac, which can be the computer they are using. NVIDIA GPUs work. A
  Mac's GPU is off until they turn it on (step 2). On Windows, connect from a
  WSL 2 terminal.
  With the sandbox on (the default), a new chat can run alongside others on the
  same machine.
  1. Select the computer icon at the top of the chat (**Compute**), then **Add
     compute**, and copy the command there.
  2. Run it in a terminal on that machine (on a cluster, the login node), sign
     in with the same Claude account and organization, and answer its questions.
     To use an NVIDIA GPU, say yes when asked. To use a Mac's GPU, run
     `export CS_COMPUTE_MAC_GPU=on` there first. Warn them that code could then
     get out of the sandbox and act as them on that Mac. On a Mac or WSL, leave
     the terminal open.
  3. Back in **Add compute**, pick the machine and select **Connect**, then
     **Allow** in the chat.
  4. Say which folder holds the data.
- **Over SSH, if that command doesn't work on the machine, or to run shell
  commands and jobs on several machines in one chat:** in Claude desktop
  app 18.57950 or later, **Add compute** shows **Connect over SSH instead**. To
  run Claude Science code there, they also turn on the virtual machine setting
  below. Warn them that over SSH you can run shell commands as them with no
  sandbox, including changing and deleting files, and in **Auto** mode without
  asking. Shell commands can use the GPU. With 19.9903 or later, sandboxed code
  can use NVIDIA GPUs too, except on a cluster or where their settings say
  otherwise. It can't use a Mac's GPU until they add `"macGpu": true` to
  `~/.claude-science/compute-config.json` on that Mac, as in
  `{"containment": "sandbox", "macGpu": true}`, run `chmod 600` on that file,
  and start a new chat. Give the warning of step 2. If Claude Science then
  doesn't start, its version is older: they take it out.
  Don't bring up SSH to a member whose Owner has turned remote compute off.
- **A virtual machine on their Mac, or Intel or AMD Windows PC:** in
  the Claude desktop app (19.9903 or later on an Intel Mac),  
  **Settings > Capabilities > Let Claude Science run code
  on this computer**. No GPU. Raise its memory and cores in the chat's **Compute**
  (select the computer), then restart Claude. With desktop app 18.57950 or
  later, it can read a folder they connect with **+ > Add folder**, and may be
  able to change files there.
- **Directly on their Apple silicon Mac (app 19.9903 or later):** with that
  setting on, select the Mac in the chat's **Compute** and turn on **Run directly
  on this Mac**. Code can use its installed software without **Add compute**. Warn
  them that their files are less protected than in the virtual machine. From app
  19.28495, they can select **Also let code use your GPU** as they turn it on
  (off first, if it's on), unless an admin requires a sandbox. For the GPU, give
  the warning of step 2. From 19.28495, the Linux app (kernel 5.14 or later, not
  WSL) runs code directly once they allow it in the chat. Give the same warning
  about files. On Team and Enterprise, running directly needs 19.28495 or later
  and both admin settings below, and isn't available to HIPAA organizations.
- **Team and Enterprise:** an Owner turns on **Remote Control** (for **Add
  compute**; not every organization has it yet) or **Members' computers** (for
  the virtual machine, and for Claude Science code over SSH) in **Organization
  settings > Claude Science**. Enterprise custom roles also need **Local code
  execution** for the virtual machine, and **Claude Code**, **Claude Code cloud
  sessions**, **Claude Code remote control** and **Computer access** for **Add
  compute**.
- **An admin who wants to block access to servers:** tell them that turning those
  two settings off doesn't stop shell commands over SSH. To limit or block SSH, see  
  https://code.claude.com/docs/en/desktop#restrict-which-ssh-hosts-users-can-connect-to
- **A machine isn't listed, or stops responding:** run the **Add compute**
  command on it again, and check the account and organization.
