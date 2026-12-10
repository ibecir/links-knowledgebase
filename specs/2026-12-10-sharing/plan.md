# Phases 14–18: Sharing — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 Write `requirements.md`, `plan.md` and `validation.md`

1.2 `tech-stack.md` and `roadmap.md` updates

1.3 Commit: `Add Phases 14-18 sharing spec`

## 2. LinkShare model (Phase 14) ✅
2.1 `models/share.py`: `LinkShare`; relationships for cascades

2.2 Alembic migration; check `upgrade` → `downgrade` → `upgrade` and `alembic check`

2.3 `tests/test_share_model.py`: the two CHECKs, the unique pairs, cascades from link, user and team

2.4 Commit: `Add LinkShare model`

## 3. Access rules (Phase 16) ✅
3.1 `services/access.py`: `get_permission`, `get_link_with_permission`, `permissions_for`

3.2 Link detail, update and delete use it (`403` rules); `get_own_link` goes away

3.3 `tests/test_access.py` and permission tests for the link endpoints

3.4 Commit: `Check link access in services/access.py`

## 4. Share endpoints (Phases 14–15) ✅
4.1 `services/shares.py`, `schemas/share.py`, `routers/shares.py` (create by email or team, list, change permission, revoke)

4.2 `tests/test_shares.py`

4.3 Commit: `Add link share endpoints`

## 5. Shared link lists (Phase 17) ✅
5.1 `scope=shared` and `scope=team&team_id=` in `services/links.py` and the router; `owner_email` and `permission` on `LinkRead`

5.2 `tests/test_links_shared_lists.py`; update the list tests

5.3 Commit: `Add shared and team link lists`

## 6. Frontend: API client and components (Phase 18) ✅
6.1 `api.js`: `listLinks({scope, teamId})`, `listShares`, `createShare`, `updateShare`, `deleteShare`; tests

6.2 `LinkCard` permission controls and badge; `components/ShareDialog.jsx`; tests

6.3 Commit: `Add share functions, ShareDialog and permission-aware LinkCard`

## 7. Frontend: pages and navigation (Phase 18) ✅
7.1 `useLinks(scope, teamId)`; `pages/Links.jsx` for all three views; Share modal

7.2 `pages/SharedLinks.jsx`, `pages/TeamLinks.jsx`; routes `/shared`, `/teams/:teamId`; nav; Links link on team cards

7.3 Tests

7.4 Commit: `Add Shared with me, team links and the Share dialog`

## 8. README ✅
8.1 Backend: share endpoints and scopes; Frontend: the new views

8.2 Commit: `Document sharing in README`

## 9. Validate and hand over ✅
9.1 Run every check in `validation.md`

9.2 Mark the plan groups ✅; list the local commits for the user to test and push. **Do not push.**
