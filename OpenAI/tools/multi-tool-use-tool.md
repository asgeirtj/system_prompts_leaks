# Tools

Tools are grouped by namespace where each namespace has one or more tools defined. By default, the input for each tool call is a JSON object. If the tool schema has the word 'FREEFORM' input type, you should strictly follow the function description and instructions for the input format. It should not be JSON unless explicitly instructed by the function description or system/developer instructions.

## Namespace: multi_tool_use

### Target channel: commentary

### Description
This tool serves as a wrapper for utilizing multiple developer tools. Only tools defined in developer messages (any developer message in the conversation) are permitted to be called in this tool. Calling system tools will result in errors. Ensure that the parameters provided to each tool are valid according to that tool's specification.

### Tool definitions

**parallel**

```ts
// Use this function to run multiple developer tools simultaneously, but only if they can operate in parallel. Again, only tools defined in developer messages (any developer message in the conversation) are allowed to be called in this tool.
type parallel = (_: {
  // The tools to be executed in parallel.
  tool_uses: Array<{
    // The name of the tool to use. The format must be <tool_name>.<function_name>.
    recipient_name: string,
    // The parameters to pass to the tool. Ensure these are valid according to the tool's own specifications.
    parameters: {
      [key: string]: any
    },
  }
  ],
}) => any;
```
