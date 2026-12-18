# Phase 21: MCP server — Validation

The branch can merge when **every** check below passes. Run the checks from `backend/` with the venv active (`source .venv/bin/activate`, then `pip install -r requirements.txt`).

## A. Structure
- [ ] `app/mcp_server.py` exists and has no SQL: `grep -n "select(\|text(" app/mcp_server.py` finds nothing
- [ ] Permission checks go through `services/access.py`: `grep -n "get_link_with_permission" app/mcp_server.py` finds it
- [ ] `frontend/` and the migrations are unchanged: `git diff main --stat -- ../frontend alembic` shows only the StatusBadge comment

## B. Tests
```bash
pytest -q
```
- [ ] All tests pass, including the earlier phases' tests

## C. Smoke test over stdio
```bash
PYTHONPATH=$PWD python - <<'PY'
import anyio
from mcp import Client
from mcp.client.stdio import StdioServerParameters

async def main():
    params = StdioServerParameters(command="python", args=["-m", "app.mcp_server"])
    async with Client(params) as client:
        tools = await client.list_tools()
        print(sorted(t.name for t in tools.tools))
        # An invalid email is rejected before the database is touched, so this leaves no data behind
        result = await client.call_tool("list_links", {"email": "not-an-email"})
        print(result.is_error, result.content[0].text)

anyio.run(main)
PY
```
- [ ] It prints `['add_link', 'list_links', 'list_teams', 'share_link']`, then `True` with "Invalid email"
- [ ] Don't smoke-test with a real-looking email such as ana@example.com: the tool creates that user in the dev database, as sign-in does, and `test_session.py` expects it not to exist

## D. With Claude Code
- [ ] `claude mcp add` from the README connects; `/mcp` shows `link-manager` as connected
- [ ] "Save https://modelcontextprotocol.io for ana@example.com and list her links" calls `add_link`, then `list_links`, and the link shows in the web app
