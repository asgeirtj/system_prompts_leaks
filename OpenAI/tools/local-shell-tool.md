# Tools

Tools are grouped by namespace where each namespace has one or more tools defined. By default, the input for each tool call is a JSON object. If the tool schema has the word 'FREEFORM' input type, you should strictly follow the function description and instructions for the input format. It should not be JSON unless explicitly instructed by the function description or system/developer instructions.

## Namespace: functions

### Target channel: commentary

### Tool definitions

**shell**

```ts
// Executes shell commands and returns the combined stdout+stderr for each command in the order they were passed in.
// Runs many commands in parallel if command is a list of strings, e.g., {"command": ["pwd", "ls -l", "echo 'Hello, world!' | grep 'world'", "pytest tests/test_module.py::test_fn"]}.
// Runs a single command if command is a single string, e.g., {"command": "git status"}.
// If a command exits within ms_timeout, this returns its exit code; otherwise, returns a session ID to be used with send_input.
type shell = (_: { // ShellRequest
  // Shell Command
  //
  // One command or a list of commands to execute
  shell_command: string | string[],
  // Timeout
  //
  // The maximum time to wait for the command to complete in milliseconds
  timeout?: integer, // default: 10000
  // Max Output Chars
  //
  // Maximum number of characters to return from stdout/stderr (truncates if exceeded)
  max_output_chars?: integer, // default: 10240
}) => any;
```
