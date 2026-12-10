# Phases 14–18: Sharing — Requirements

- **Roadmap phases:** Phase 14 (Share with a user), 15 (Share with a team), 16 (Access rules), 17 (Shared link lists) and 18 (Sharing UI), in the Sharing section
- **Branch:** `feature/phase-14-18-sharing` (one branch and one PR for all five phases, D1)
- **Date:** 2026-12-10

## Context

Phases 0–13 are merged. Users own links and teams, and manage both in the UI. Every link endpoint is still owner-only (`get_own_link`). These phases let an owner share a link with a person or a team as `view` or `edit`, enforce those permissions on the server in one place, list what is shared with a user, and add the UI for all of it.

## Scope

### Phase 14: share with a user (API)
1. **`LinkShare` model** (`link_shares`): `id`, `link_id` → links, `user_id` → users (nullable), `team_id` → teams (nullable), `permission` `varchar(10)`, `created_at`. All foreign keys `ON DELETE CASCADE`.
   - CHECK `ck_link_shares_one_target`: exactly one of `user_id` / `team_id` is set
   - CHECK `ck_link_shares_permission`: `permission IN ('view', 'edit')`
   - unique `(link_id, user_id)` and `(link_id, team_id)`; indexes on `user_id` and `team_id`
2. **Migration** creating the table; `downgrade` drops it.
3. **`POST /api/links/{id}/shares`** with `{email, permission}` → `201` with the share. The email is normalized and validated like sign-in; the user is fetched or created (mission). Sharing with yourself (the owner) → `400 {"detail": "You cannot share a link with yourself"}`.
4. **`GET /api/links/{id}/shares`** → `200`, every share of the link, oldest first, not paged (D4).
5. **`DELETE /api/links/{id}/shares/{share_id}`** → `204`. A share that does not exist or belongs to another link → `404 {"detail": "Share not found"}`.
6. **`ShareRead`**: `id`, `link_id`, `permission`, `created_at`, `user: {id, email} | null`, `team: {id, name} | null`.

### Phase 15: share with a team (API)
7. `POST /api/links/{id}/shares` also accepts `{team_id, permission}`. The body must have **exactly one** of `email` / `team_id` (`422` otherwise). The sharer must be a member of the team; otherwise → `404 {"detail": "Team not found"}` (as on the team endpoints).
8. A second share for the same user or team → `409 {"detail": "Already shared with this user"}` / `"Already shared with this team"`.
9. **`PATCH /api/links/{id}/shares/{share_id}`** with `{permission}` → `200` with the share.

### Phase 16: access rules
10. **`services/access.py`** is the only place that works out a user's permission on a link: `owner` (they own it) > `edit` > `view` (the highest of their direct share and the shares of every team they belong to) > none (D2).
    - `get_permission(db, user, link)`, `get_link_with_permission(db, user, link_id)` and `permissions_for(db, user, links)` (a batch for lists)
11. `GET /api/links/{id}`: any permission. `PATCH`: `edit` or `owner`, otherwise `403 {"detail": "You can only view this link"}`. `DELETE`: `owner` only, otherwise `403 {"detail": "Only the owner can delete this link"}`. No permission → `404 {"detail": "Link not found"}` as before.
12. **Share endpoints are owner only**: no permission → `404` (Link not found); `view`/`edit` → `403 {"detail": "Only the owner can share this link"}`.
13. Leaving or being removed from a team, deleting the team or revoking the share removes the access at once (nothing is cached).

### Phase 17: shared link lists (API)
14. `GET /api/links?scope=shared`: links shared with the caller directly or through any team, **not** their own (D3), newest first (`created_at` desc, `id` desc), paged.
15. `GET /api/links?scope=team&team_id=…`: links shared with that team, including the caller's own, newest first, paged. Members only: not a member → `404 {"detail": "Team not found"}`. `team_id` is required with `scope=team` and not allowed with other scopes → `422`.
16. **`LinkRead`** gains `owner_email` and `permission` (the caller's) on **every** link response: `mine` lists, detail, create, update (D5).

### Phase 18: sharing UI
17. **Navigation:** **My links** (`/`), **Shared with me** (`/shared`), **Teams** (`/teams`). On the Teams page each card has a **Links** link to `/teams/{id}`, the team's links (D6).
18. **One links page** used for all three views (`mine`, `shared`, `team`): the same states, paging, edit and delete. **Add link** only on My links.
19. **`LinkCard`:** on links the caller does not own, "Shared by `<owner_email>`" and a permission badge (`view` blue, `edit` green). **Edit** shows only for `edit`/`owner`; **Delete** and **Share** only for `owner`.
20. **`ShareDialog`** (the modal "Share link", from **Share** on an owned link):
    - a **Person / Team** choice; an email input, or a select of the caller's teams (from `GET /api/teams`); a `view`/`edit` select; **Share**
    - the current shares: the person's email or the team name, a permission select that saves on change (`PATCH`), and **Revoke** (`DELETE`; a `404` counts as done)
    - loading, error (with Retry) and empty ("Not shared yet.") states; API errors such as `409` shown under the form
21. **Tests:** backend — model and constraints, every share endpoint and error, `access.py` (direct, team, overlapping, highest wins, leaving a team, team deleted, share revoked), link endpoints per permission, both new list scopes; frontend — the new `api.js` functions, `LinkCard` per permission, `ShareDialog`, the Shared with me and team links pages, navigation.
22. **README:** share endpoints, scopes and the new UI.

### Out of scope
- Re-sharing by `edit` users, transferring ownership, notifications
- A share count or "shared" marker on My links
- RAG, statuses beyond `pending` (Phases 20+)

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | Phases 14–18 ship on one branch and one PR | User's choice. |
| D2 | Permissions are worked out on each request from the shares and memberships, in `services/access.py` only | One place to check; leaving a team or revoking a share takes effect at once. |
| D3 | `scope=shared` leaves out the caller's own links, but `scope=team` includes them | "Shared with me" means other people's links; a team's list should show everything shared with the team. |
| D4 | `GET /api/links/{id}/shares` is not paged | A link has few shares. Recorded as a paging exception in `tech-stack.md`. |
| D5 | `owner_email` and `permission` are on every link response | The UI needs one shape for every list and for the results of create and edit. |
| D6 | Team links live at `/teams/{id}`, linked from each team card, instead of a tab per team | Scales to any number of teams and works on a phone. |
| D7 | A non-member sharing with a team gets `404`; an owner sharing with themselves gets `400` | Same "don't reveal" rule as the team endpoints; sharing with yourself can never succeed. |
| D8 | Changing a share's permission is a select that saves on change | One tap, no extra modal; errors show next to the shares list. |

## Spec updates in these phases
- `tech-stack.md`: the share rules, `link_shares` details, the shares paging exception, the `/shared` and `/teams/{id}` routes, `owner_email`/`permission` on links
- `roadmap.md`: Phases 14–18 use `/api` paths and record the decisions above
