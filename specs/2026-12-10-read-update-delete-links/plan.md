# Phase 6: Read, update and delete own links (API) — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 Write `requirements.md`, `plan.md` and `validation.md`

1.2 `tech-stack.md`: partial PATCH, `204` without a body; `roadmap.md`: Phase 6 wording

1.3 Commit: `Add Phase 6 read, update and delete links spec`

## 2. Service and schema ✅
2.1 `services/links.py`: `get_own_link(db, owner, link_id)`, `update_link(db, link, changes) -> Link`, `delete_link(db, link)`

2.2 `schemas/link.py`: `LinkUpdate(url=None, title=None)`; it reuses the Phase 5 checks, rejects `url: null` and requires at least one of `url`/`title` (`model_fields_set`)

2.3 Commit: `Add service functions to read, update and delete a link`

## 3. Endpoints ✅
3.1 `routers/links.py`: a small `own_link_or_404` helper, then `GET`, `PATCH` and `DELETE` on `/links/{link_id}`; PATCH passes only the fields that were sent (`model_dump(exclude_unset=True)`)

3.2 Commit: `Add read, update and delete link endpoints`

## 4. Tests ✅
4.1 `tests/test_links_detail.py`, `tests/test_links_update.py` and `tests/test_links_delete.py`: the cases in requirements §7

4.2 Commit: `Add tests for reading, updating and deleting links`

## 5. README ✅
5.1 Backend section: example requests for the three endpoints

5.2 Commit: `Document the single-link endpoints in README`

## 6. Validate and hand over ✅
6.1 Run every check in `validation.md`

6.2 Mark the plan groups ✅; list the local commits for the user to test and push. **Do not push.**
