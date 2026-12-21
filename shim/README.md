# Vita Dream Dispatch Bridge (`shim/`)

A zero-dependency Python 3 stdio MCP server that fixes the real-world friction observed on `https://dream.vita.day/api/mcp`:

1. **Flat Operations (`tools/list`)**: Caches all 16 operations + `contractHash`es via `search_operations` once, exposing them as direct MCP tools.
2. **Workflow Compiler (`workflows/*.json` → `workflow_<id>`)**: Compiles published Vita Dream workflows into typed, cost-capped MCP tools with `maxCredits` guard and `dryRun: true` default.
3. **Instant `prompts/list`**: Returns `{"prompts": []}` in `<5ms` instead of hanging `40.0s` before `-32601`.
4. **Headless Fallback**: Augments `openPanel` / gallery responses with `headlessFallback` web URLs and next-step actions for non-widget hosts (Claude Code, Cursor, CLI, n8n).
5. **Idempotent 502/504 Retry**: Retries transient Cloudflare/upstream `502`/`504` errors up to 2 times while preserving the exact `idempotencyKey`.

## Quick Start

### Run the live smoke test (read-only)

```bash
python3 site/shim/test_bridge.py
```

By default, the bridge reads your OAuth token from `../.mcp-token.json` (or `../../.mcp-token.json` relative to `shim/`). Override with `--token-file` or `VITA_DREAM_TOKEN_FILE`:

```bash
VITA_DREAM_TOKEN_FILE=/path/to/.mcp-token.json python3 site/shim/test_bridge.py
```

### Use with Claude Code (`~/.claude.json` or `.mcp.json`)

```json
{
  "mcpServers": {
    "vita-dream-dispatch": {
      "command": "python3",
      "args": [
        "/abs/path/to/site/shim/dispatch_bridge.py",
        "--token-file",
        "/abs/path/to/.mcp-token.json"
      ]
    }
  }
}
```
