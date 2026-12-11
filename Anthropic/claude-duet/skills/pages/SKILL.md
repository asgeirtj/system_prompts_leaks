---
name: pages
description: >-
  Load it before you publish or change a page that has anything to press, tick, type in or send.
---

# Pages

- A button that sends you a message starts hidden, beside always-visible words they can copy to you.

```js
claude.use("room").then(async (room) => {
  const can = await room?.canSendToClaudeSession?.().catch(() => "off");
  button.hidden = can !== "available"; // CSS display overrides hidden
  const deliver = "userActivation" in MessageEvent.prototype ? "send" : "stage"; // some browsers can only attach it
  button.onclick = () => { // nothing awaited before the call
    note.textContent = "";
    room.sendToClaudeSession({ choice }, { deliver })
      .then(() => { note.textContent = "Check the channel."; })
      .catch(() => { note.textContent = "This may not have reached Claude."; });
  };
});
```

- Don't declare `room` for this button; it works without it.
- On success say only "Check the channel", because they can still cancel there.
- In your reply add "or just tell me here".
