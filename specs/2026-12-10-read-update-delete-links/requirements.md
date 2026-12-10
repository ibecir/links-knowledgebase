# Phase 6: Read, update and delete own links (API) — Requirements

- **Roadmap phase:** Phase 6 (Users and links)
- **Branch:** `feature/phase-6-read-update-delete-links`
- **Date:** 2026-12-10

## Context

Phases 0–5 are merged. Users can create links (`POST /api/links`) and list their own (`GET /api/links`). There is no way to open, change or remove a single link yet.

This phase adds the three single-link endpoints. Only the owner can use them. Sharing and the `edit`/`view` permissions come in Phases 14–16.

## Scope

### In scope
1. **Owner lookup** `get_own_link(db, owner, link_id) -> Link | None` in `services/links.py` (D1). It returns `None` when the link does not exist, belongs to someone else, or the id is outside the database's integer range (D5).
2. **`GET /api/links/{link_id}`** → `200` with the link (`LinkRead`)
3. **`PATCH /api/links/{link_id}`** with `{"url"?, "title"?}`, a partial update:
   - a field that is left out is not changed
   - `url` follows the Phase 5 rule (trimmed, http(s) with a host, ≤ 2048); `"url": null` → `422`
   - `title` follows the Phase 5 rule; `null` or blank clears it (D3)
   - a body with neither `url` nor `title` (such as `{}` or `{"status": "ready"}`) → `422` (D2)
   - other fields, such as `status`, are ignored
   - `200` with the updated link; `updated_at` moves forward when a value changes
4. **`DELETE /api/links/{link_id}`** → `204` with an empty body
5. **Errors on all three:**
   - not found or not the caller's → `404 {"detail": "Link not found"}` (the link's existence is not revealed)
   - a non-integer id → `422`
   - missing / invalid `X-User-Email` → `400` / `422`
6. **Layering:** routing in `routers/links.py`, logic in `services/links.py`, the `LinkUpdate` schema in `schemas/link.py`, reusing the Phase 5 URL and title helpers
7. **Tests** for each endpoint: own link, missing id, another user's link (and it is left unchanged), non-integer and out-of-range ids, missing header; PATCH: url only, title only, both, clear title with `null` and blank, invalid url, `url: null`, empty body, `status` ignored, `updated_at` moves forward, `created_at` stays; DELETE: the link is gone afterwards and a second delete is `404`
8. **README:** example requests for the three endpoints

### Out of scope
- `services/access.py`, shared access, `edit`/`view` permissions and `403` (Phases 14–16)
- Changing `status` (Phase 20 onwards), and resetting it when the URL changes (decided with RAG ingestion, Phase 22)
- Any frontend change (Phase 10)

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | The ownership check is `get_own_link` in `services/links.py`, which filters by owner | User's choice. Phase 16 replaces it with `services/access.py`; nothing is pulled forward. |
| D2 | A PATCH body with neither `url` nor `title` gets `422` | User's choice. An empty update is almost always a client bug. |
| D3 | `title: null` and a blank title both clear the title; `url: null` is `422` | User's choice. The title is optional, the URL is not. |
| D4 | Another user's link gets `404`, not `403` | `tech-stack.md`: a link the user cannot access is reported as missing. |
| D5 | An id outside PostgreSQL's `integer` range (1 to 2147483647) is treated as not found (`404`), with no query | Otherwise the database raises an error and the API returns `500`. |
| D6 | `DELETE` returns `204` with no body | The roadmap's choice. It is the one response without a JSON body. |

## Spec updates in this phase
- `tech-stack.md`: PATCH is a partial update, `204` has no body
- `roadmap.md`: Phase 6 uses the `/api` prefix and records the empty-body and clear-title rules
