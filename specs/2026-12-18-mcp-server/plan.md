# Phase 21: MCP server — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Replan and spec ✅
1.1 `roadmap.md`: move MCP ahead of RAG as Phase 21; renumber RAG; `tech-stack.md`: the MCP section

1.2 Commit: `Move the MCP server ahead of RAG in the roadmap`

1.3 Write `requirements.md`, `plan.md` and `validation.md`

1.4 Commit: `Add Phase 21 MCP server spec`

## 2. Server and tools ✅
2.1 `requirements.txt`: `mcp>=2.3,<3`

2.2 `app/mcp_server.py`: `MCPServer`, a session opener, `add_link`, `list_links`, `share_link`, `list_teams`; `ToolError` for every anticipated failure

2.3 `tests/test_mcp_server.py` with the in-memory `Client`

2.4 Commit: `Add an MCP server with link and team tools`

## 3. Docs ✅
3.1 README: "Use with an MCP client" (Claude Code), with an example prompt

3.2 Run every check in `validation.md`; mark the groups ✅

3.3 Commit: `Document the MCP server`
