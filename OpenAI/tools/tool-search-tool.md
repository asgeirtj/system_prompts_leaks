# Tools

Tools are grouped by namespace where each namespace has one or more tools defined. By default, the input for each tool call is a JSON object. If the tool schema has the word 'FREEFORM' input type, you should strictly follow the function description and instructions for the input format. It should not be JSON unless explicitly instructed by the function description or system/developer instructions.

## Namespace: api_tool

### Target channel: analysis

### Description
api_tool exposes a file-system-like view over a collection of resources. Resources are either invokable (tool resources) or non-invokable (content resources).

Tool resources
- For in-scope tools, their full descriptions and function schemas can be retrieved via `list_resources`. For tools with many functions (i.e. `number_of_functions` significantly larger than 5) or an unknown number of functions, the optional `query` parameter should be used to filter for relevant functions to reduce the context size. The query matches function names and descriptions using lexical relevance. A nonblank query returns up to 8 tools. For tools with small number of functions, `query` parameter should be omitted.
- Avoid re-discovering full tool descriptions and schemas if they are already present.

List of tools in-scope for api_tool. Each entry includes the tool uri and a brief description ("description" is omitted if the tool is already listed in Tools section).
- {"uri": "get_weather", "description": "Get the weather for a city.", "number_of_functions": 1}

### Tool definitions

**list_resources**

```ts
// List resources in the given paths. Can be used to retrieve full tool descriptions and function schemas.
type list_resources = (_: {
  // The namespace paths to list resources from.
  paths: string[],
  // Optional lexical query matched against function names and descriptions.
  query?: string,
}) => any;
```
