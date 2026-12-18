# Phase 21: MCP server — Requirements

- **Roadmap phase:** Phase 21 (MCP server), in the MCP section
- **Branch:** `feature/phase-21-mcp-server`
- **Date:** 2026-12-18

## Context

Phases 0–20c are merged: v1 (links, teams, sharing) runs on Render with a DigitalOcean database. The roadmap was replanned on 2026-12-18 to move MCP ahead of RAG, because the MCP tools need only the v1 services. The `ask` tool waits for Phase 26.

This phase lets an AI assistant such as Claude Code work with Link Manager through the Model Context Protocol: save a link, list links, share a link and list teams, with the same rules as the web app.

## Scope

### In scope
1. **`backend/app/mcp_server.py`**: an `MCPServer("Link Manager")` from the official MCP Python SDK (`mcp` 2.x), started with `python -m app.mcp_server` from `backend/` (stdio transport).
2. **Four tools.** Each takes the caller's `email`, which is trimmed, lowercased and validated like sign-in; the user is fetched or created (D2).

   | Tool | Arguments | Returns | Same rules as |
   |---|---|---|---|
   | `add_link` | `email`, `url`, `title?` | the new link (`LinkRead`) | `POST /api/links` |
   | `list_links` | `email`, `scope` = `mine` \| `shared` \| `team`, `team_id?`, `limit` (1–100, default 50) | links, newest first (`LinkRead`) | `GET /api/links` |
   | `share_link` | `email`, `link_id`, `share_with_email?` or `team_id?`, `permission` = `view` \| `edit` | the share (`ShareRead`) | `POST /api/links/{id}/shares` |
   | `list_teams` | `email` | the caller's teams with members (`TeamRead`) | `GET /api/teams` |

3. **Errors** raise `ToolError` with the API's messages, so the client gets `is_error: true`:
   - invalid email, URL, title or arguments → the validation message
   - a link the caller cannot see → "Link not found"; a team they are not in → "Team not found"
   - sharing by someone other than the owner → "Only the owner can share this link"
   - sharing with yourself, or a duplicate share → the API's `400`/`409` messages
4. **Layering.** The tools validate with the existing schemas (`LinkCreate`, `ShareCreate`), call `services/` and use `services/access.py` for every permission check. No SQL and no business logic in `mcp_server.py`.
5. **Database.** Each tool call opens its own session (`SessionLocal`) and closes it. Tests replace the session opener with the rolled-back test session.
6. **Tests** in `tests/test_mcp_server.py` with the SDK's in-memory `Client`: the tool list; add then list; the `shared` and `team` scopes; no access; owner-only sharing; invalid input.
7. **README**: how to connect from Claude Code, and an example prompt.

### Out of scope
- The `ask` tool (Phase 26)
- Streamable HTTP, deploying the MCP server, OAuth (D3)
- Editing or deleting links, managing teams over MCP
- Any frontend change

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | Official SDK `mcp` 2.x with `MCPServer`, not the separate `fastmcp` package | One well-supported dependency; recorded in `tech-stack.md`. |
| D2 | Identity is an `email` argument on every tool | The roadmap's choice. It matches the email-only sign-in, which is not a security boundary (`mission.md`). |
| D3 | stdio only, run locally against the configured database | Enough for a coding assistant on the developer's machine; no new attack surface on Render. |
| D4 | Tools return the API's response models | One shape for the web app and for assistants; the SDK turns them into structured output. |
| D5 | Failures raise `ToolError`, never return an error string | A returned string looks like success to the model. |

## Spec updates in this phase
- `roadmap.md`: MCP moved ahead of RAG as Phase 21; RAG renumbered to 22–26; the `ask` tool moved into Phase 26
- `tech-stack.md`: the MCP server row and an **MCP** section
