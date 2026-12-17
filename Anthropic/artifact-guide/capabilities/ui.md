Runtime contract 0.2.110


Capability namespaces live behind `claude.use(name)`: `const db = await claude.use("db")` resolves the capability's namespace, or `null` when this view cannot run it (not served, not granted, or failed to load — indistinguishable by design). Branch on `null` and design for absence. `window.claude` carries only `use`: no `window.claude.db`, `.room`, or `.artifact` member is ever promised, so never read one — render the page without them and light features up when the promise resolves (later, never within your script's first run, and unordered with DOMContentLoaded; `null` can take 60+ s if no viewer answers). The resolved namespace is frozen and platform-owned: call its functions and keep the reference; never assign to it, `defineProperty` on it, or replace a member (wrap it for your own helpers). Permission stays on the calls: a consent prompt, rate limit, or policy refusal arrives on the first call, never from `use()`. Awaiting `use("db")` again is free (memoized); an unknown name resolves `null`.

Values from connectors, shared data, files, Claude's answers or other viewers are never markup, even a number or a currency code: set them with textContent, or escape & < > " ' before they join an HTML or SVG string, chart labels and attributes included. Link to a URL found in them only if it starts with `https://`; an asset's `/_blob/` url is fine. JSON saved inside a `<script>` is the exception: leave it as JSON and write each < as \u003c. To keep such a value's own formatting, as of an HTML mail or rendered Markdown, pass the HTML through DOMPurify (npm/dompurify@3.5.0/dist/purify.min.js; older versions have known holes), never a filter of your own; forbid form controls but keep task-list ticks, show it in a shadow root, and set contain:paint and overflow:auto on a separate wrapper around the shadow host (the HTML can restyle the host itself). If DOMPurify is missing, show plain text taken with DOMParser; innerHTML runs handlers even on a detached element. A mail needs its own styles and body: sanitize it with WHOLE_DOCUMENT and RETURN_DOM and append the result itself (the `<html>` element, not a Document), in a host that is black on white in both themes. Anything but a mail takes the page's colors: forbid its style tags and its style, color and bgcolor attributes.  
In a Team or Enterprise organization, an artifact's owner and the editors in that organization can usually see which colleagues opened it and when each last did, and anyone who can read a db document can see when it was last written, so on a page with few visitors an answer saved without a name can be matched to a person by timing, and nothing tells visitors this unless the page does.

--- capability: ui ---

`capabilities: {ui: {claims: "all"}}` removes the platform's row of Share, Comment and who is here. Declare it unasked for an app, tool or game, not a page to read: make its header `<claude-header>`, a row that adds the three after your tools, or draw none. `claims: ["share"]` (or `comment`, `people`) takes some. `<claude-people>`, `<claude-comment>`, `<claude-share>` draw one each. Tags need no script and hide while not offered. Restyle: `--claude-color`, `--claude-background`, `--claude-radius`, `--claude-height`, `--claude-font-family`. A tag around a button drives it: put `hidden` on the tag. Or: `const ui = await claude.use("ui")` (`null`: draw none), `const share = await ui.share({at: button, change(s) {...}})`, then `share.set({open: !s.open})` on click, `s` the latest; `comment`, `people` alike. Hide it while `s` is null. For `people`, `s.faces` is `[{claude?, color?, name?, initials?, photo?}]`: names come where the organization allows, and nobody is told if a page saves them.

A page is given a capability with declare_capabilities, whose capabilities argument is the page's whole declaration; read_declaration shows what is stored. New page: publish it, then declare. Existing page gaining a capability: declare first, then publish the code that uses it. Page losing one: publish first, then declare.

```ts
/**
 * The `ui` capability -- the page draws controls of the platform's, and the
 * platform draws what they open.
 * `capabilities: {ui: {claims: "all"}}` removes the platform's row of
 * controls and offers them all to the page. A list of "share", "comment" and
 * "people" takes those alone, and the row goes when nothing is left in it.
 * The platform still shows the artifact's labels.
 * Obtain the namespace with `await claude.use("ui")`; `null` means draw none.
 *
 * The tags `<claude-people>`, `<claude-comment>` and `<claude-share>` are
 * built on these calls and need no script. Empty, a tag draws the platform's
 * button, styled by `--claude-color`, `--claude-background`,
 * `--claude-radius`, `--claude-height` and `--claude-font-family`. Around an
 * element of the page's, it drives that element: put `hidden` on the tag, so
 * that nothing shows where `ui` is null. A tag shows itself only while its
 * state is not null, and sets these attributes from it: action, access,
 * label, description, open, disabled, badge, count, total. It needs a box,
 * so don't give it `display: contents`. `<claude-header>` is a row: what the page
 * puts inside it, then each control that the page doesn't draw elsewhere.
 */
declare namespace Claude {
  namespace ui {
    /** Rejection shape: `change` is not a function, or `at` is not an element. */
    interface UiError {
      code: "invalid_argument";
      message: string;
    }

    interface Options<State> {
      /** The page's button. Keyboard focus returns to it when what it
       * opened closes, and it stays pressable in comment mode. Leave it out
       * to hear the state, or to ask, without a button. */
      at?: HTMLElement;
      /** What the button should show: called at once, then at each change.
       * Null: not offered now, so hide the button. */
      change(state: State | null): void;
    }

    interface Control<Patch = { open: boolean }> {
      /** Ask to open or close. Opening needs the viewer's own click or key
       * press, so call it from one. The platform may decline. */
      set(patch: Patch): Promise<void>;
      /** Stop calling `change`. */
      release(): void;
    }

    /** Words are in the viewer's language, as plain text. Treat an unknown
     * `action` as "share", and an unknown `access` as absent. */
    interface Share {
      /** "export" opens a sheet with export options alone. "copy" copies the
       * link and opens nothing. */
      action: "share" | "export" | "copy";
      /** Who can open the artifact, if this viewer is allowed to know: the
       * owner alone, invited people, the organization, or anyone. */
      access?: "owner" | "users" | "org" | "public";
      label: string;
      /** Who can open the artifact, in words. */
      description?: string;
      open: boolean;
      /** Why it can't be used. */
      disabled?: string;
      /** Why the button shows a dot, such as a waiting access request. */
      badge?: string;
    }

    interface Comment {
      label: string;
      /** The label with the count, while that is above 0. */
      description?: string;
      /** `mode` or `list`. */
      open: boolean;
      /** Comment mode is on. */
      mode: boolean;
      /** The list of comments shows. */
      list: boolean;
      /** The list lies over the page, at its side. */
      covers: boolean;
      /** How many comments are unresolved. */
      count: number;
      /** The keys that press Comment, such as "alt+c". */
      shortcut?: string;
      /** Why it can't be used. */
      disabled?: string;
      /** Why the button shows a dot: comments this viewer hasn't seen. */
      badge?: string;
      /** For `caret`. Absent: hide it. */
      menu?: { label: string; open: boolean };
    }

    interface CommentOptions extends Options<Comment> {
      /** A second button, which opens the platform's menu of comment
       * options. With one, the list shows from that menu. Without one, it
       * shows and hides with comment mode. */
      caret?: HTMLElement;
      /** The row that the list should start below. Default: the buttons. */
      bar?: HTMLElement;
    }

    /** One member at a time. `menu` needs `caret`. `list: false` closes the list. `avoid` closes it
     * only if it lies over that element, such as a popup of the page's. */
    type CommentPatch =
      | { open: boolean }
      | { menu: boolean }
      | { list: false }
      | { avoid: Element };

    /** Null while nobody else is here, and for a public link's visitor. */
    interface People {
      /** The first few. `color` is a CSS color and `photo` a `data:` URL.
       * Names, initials and photos come where the organization allows it. */
      faces: {
        /** This face is Claude. */
        claude?: true;
        color?: string;
        name?: string;
        initials?: string;
        photo?: string;
      }[];
      total: number;
      /** The count in words. */
      label: string;
      open: boolean;
    }

    /** Opens the Share sheet, or does what `action` says. Only the viewer
     * closes the sheet. */
    function share(options: Options<Share>): Promise<Control>;

    /** Turns comment mode on or off. To read or place comments, use `comments`. */
    function comment(options: CommentOptions): Promise<Control<CommentPatch>>;

    /** The list of everyone here hangs from `at`, and needs it. */
    function people(options: Options<People>): Promise<Control>;
  }
}

interface ClaudeCapabilityMap {
  ui: typeof Claude.ui;
}
```
