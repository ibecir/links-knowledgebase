# Phase 5: Create and list own links (API) — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 Write `requirements.md`, `plan.md` and `validation.md`

1.2 `tech-stack.md`: URL and title rules, paging (D1, D3); `roadmap.md`: Phase 5 wording

1.3 Commit: `Add Phase 5 create and list links spec`

## 2. Service and schemas ✅
2.1 `services/links.py`: `normalize_url`, `is_valid_url`, `create_link(db, owner, url, title) -> Link`, `list_own_links(db, owner, limit, offset) -> list[Link]`

2.2 `schemas/link.py`: `LinkCreate(url, title=None)` with validators using the service helpers; `LinkRead` with `from_attributes`

2.3 Commit: `Add link service and schemas`

## 3. Endpoints ✅
3.1 `routers/links.py`: `POST /links` (`201`) and `GET /links` with `scope: Literal["mine"] = "mine"`, `limit: int = Query(50, ge=1, le=100)`, `offset: int = Query(0, ge=0)`; mount under `/api` in `main.py`

3.2 Commit: `Add create and list links endpoints`

## 4. Tests ✅
4.1 `tests/test_links_create.py` and `tests/test_links_list.py`: the cases in requirements §7

4.2 Commit: `Add tests for creating and listing links`

## 5. README ✅
5.1 Backend section: example `curl` requests for `POST /api/links` and `GET /api/links`

5.2 Commit: `Document the links endpoints in README`

## 6. Validate and hand over ✅
6.1 Run every check in `validation.md`

6.2 Mark the plan groups ✅; list the local commits for the user to test and push. **Do not push.**
