# pstack in Claude Desktop

The local rstack MCP server exposes workflow documents for reading in Claude Desktop. It lists the tracked skills and agents in the rstack checkout and can open the original Poteto Mode instructions. It does not launch sessions, run commands, write files or select the model for a Claude Desktop conversation.

With Git and Node 22 installed, add this entry under `mcpServers` in Claude Desktop's local MCP configuration. Use absolute paths to Node and the rstack checkout.

```json
{
  "mcpServers": {
    "rstack-pstack": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/rstack/mcp/pstack-desktop.mjs"]
    }
  }
}
```

Restart Claude Desktop, ask it to call `list_workflows`, then ask it to read `skills/poteto-mode/SKILL.md` with `read_workflow`. Use the same tool to follow links to playbooks or skill files. Give the resulting task to a session with the required tools if it needs a checkout, Worker delegation or independent review. The [portable adapter](pstack.md) describes those execution clients.

The MCP connector does not change Claude Desktop's provider catalog. Gemini and DeepSeek require an execution client with a compatible connection.
