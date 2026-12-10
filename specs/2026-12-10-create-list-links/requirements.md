# Phase 5: Create and list own links (API) — Requirements

- **Roadmap phase:** Phase 5 (Users and links)
- **Branch:** `feature/phase-5-create-list-links`
- **Date:** 2026-12-10

## Context

Phases 0–4 are merged. The backend has `users` and `links` tables, `POST /api/session` and the `get_current_user` dependency (`X-User-Email`). No endpoint touches links yet.

This phase adds the first two link endpoints: create a link and list your own links. Reading, updating and deleting a single link is Phase 6.

## Scope

### In scope
1. **URL rule** in one helper (`services/links.py`):
   - trim spaces; the URL is then stored exactly as typed (no normalization) (D1)
   - valid when it is at most 2048 characters, has no spaces inside, its scheme is `http` or `https` (any case) and it has a host (`urllib.parse.urlsplit(...).hostname`)
2. **Title rule:** optional; trimmed; blank becomes `null`; at most 500 characters
3. **`POST /api/links`** with `{"url": "...", "title": "..."?}`, as the current user:
   - creates the link owned by the caller and returns `201` with the link; `status` is always `pending` (a `status` in the body is ignored)
   - invalid or missing URL, or a title over 500 characters → `422` in the standard validation shape
   - missing / invalid `X-User-Email` → `400` / `422` (from `get_current_user`)
4. **`GET /api/links`** as the current user:
   - `scope`: optional, default `mine`; any other value → `422` (D2)
   - `limit`: default `50`, `1`–`100`; `offset`: default `0`, `≥ 0`; out of range → `422` (D3)
   - returns a JSON array of the caller's own links only, newest first (`created_at` desc, then `id` desc)
5. **Link body** (`LinkRead`): `id`, `url`, `title`, `status`, `owner_id`, `created_at`, `updated_at`
6. **Layering:** routing in `routers/links.py`, logic in `services/links.py`, schemas in `schemas/link.py`
7. **Tests** (rolled back per test): create (with and without a title, trimmed URL, blank title → null, `status` ignored); invalid URLs; long title; missing header; list only own links; newest first; `limit`/`offset`; bad `scope`/`limit`/`offset`; empty list
8. **README:** example requests for the two endpoints

### Out of scope
- `GET`/`PATCH`/`DELETE /api/links/{id}` (Phase 6)
- `scope=shared` and `scope=team`, `owner_email`, `permission` (Phase 17)
- Any frontend change (Phases 8–9)
- Checking that the URL is reachable, fetching titles

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | URLs are checked with `urllib.parse` (http/https and a host) and stored as typed, after trimming | User's choice. No new dependency; Pydantic `HttpUrl` would rewrite the URL (trailing slash, lowercased host). |
| D2 | `scope` defaults to `mine`; other values get `422` until Phase 17 | User's choice. Clients can already send `scope=mine`, and nothing from Phase 17 is pulled forward. |
| D3 | `limit`/`offset` paging: `limit` default 50, max 100 | User's choice. Keeps responses bounded as lists grow. |
| D4 | The list returns a bare JSON array, with no total count | The client can tell there may be more when it gets `limit` items. A total can be added if the UI needs it. |
| D5 | Newest first, with `id` desc as the tie-breaker | Links created in the same transaction share `created_at`; the tie-breaker keeps paging stable. |
| D6 | Unknown body fields (such as `status`) are ignored | Pydantic's default; the server alone sets `status`. |

## Spec updates in this phase
- `tech-stack.md`: the URL and title rules, and `limit`/`offset` paging on list endpoints
- `roadmap.md`: Phase 5 uses the `/api` prefix and lists `scope` default and `limit`/`offset`
