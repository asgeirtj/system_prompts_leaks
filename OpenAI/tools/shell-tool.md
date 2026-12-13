# Tools

Tools are grouped by namespace where each namespace has one or more tools defined. By default, the input for each tool call is a JSON object. If the tool schema has the word 'FREEFORM' input type, you should strictly follow the function description and instructions for the input format. It should not be JSON unless explicitly instructed by the function description or system/developer instructions.

## Namespace: terminal

### Target channel: analysis

### Description
Utilities for interacting with a computer via a terminal interface, for example, a Docker container or a local shell.  
Computer commands will run as the default user.  
Any files associated with the user request can be found at '/mnt/data'. Save output files there as well, and link them with `[some text](sandbox:/mnt/data/filename.ext)` in your final response.

### Tool definitions

**open_image**

```ts
// Returns the image at the given absolute path (only absolute paths supported).
// Only supports jpg, jpeg, png, and webp image formats.
type open_image = (_: {
  // The absolute path to the image. Relative paths are *not* supported.
  path: string,
}) => any;
```

**exec**

```ts
// Executes shell commands and returns the combined stdout+stderr for each command in the order they were passed in.
// Runs many commands in parallel if cmd is a list of strings, e.g., {"cmd": ["pwd", "ls -l", "echo 'Hello, world!' | grep 'world'", "pytest tests/test_module.py::test_fn"]}.
// Runs a single command if cmd is a single string, e.g., {"cmd": "git status"}.
// If a command exits within yield_time_ms, this returns its exit code; otherwise, returns a session ID to be used with write_stdin.
type exec = (_: {
  // One command, or a list of commands to execute in parallel
  cmd: string | string[],
  // How long to wait in milliseconds before yielding stdout/stderr (min: 1000 ms, max: 10000 ms)
  yield_time_ms?: number, // default: 5000
  // Maximum number of chars to return from stdout/stderr. Excess chars will be truncated
  max_output_chars?: integer, // default: 10240
  // Shell to use for the command. Use system default if not provided
  shell?: string | null, // default: null
  // Whether to use a login shell
  login?: boolean, // default: true
}) => any;
```

**write_stdin**

```ts
// Write characters to an exec session's stdin. Returns all stdout+stderr received within yield_time_ms.
// Can write control characters (e.g., `\u0003` for Ctrl-C).
// Can also write an empty string to just poll stdout+stderr.
type write_stdin = (_: {
  // Session ID of running exec process
  session_id: integer,
  // The characters to feed. May be empty
  chars: string,
  // How long to wait in milliseconds before yielding stdout/stderr (min: 1000 ms, max: 10000 ms)
  yield_time_ms?: number, // default: 5000
  // Maximum number of chars to return from stdout+stderr. Excess chars will be truncated
  max_output_chars?: integer, // default: 10240
}) => any;
```
