# Phases 11–12: Teams API — Requirements

- **Roadmap phases:** Phase 11 (Team model and create/list) and Phase 12 (Team management), in the Teams section
- **Branch:** `feature/phase-11-12-teams-api` (one branch and one PR for both phases)
- **Date:** 2026-12-10

## Context

Phases 0–10 are merged. Users sign in by email (JWT) and fully manage their own links in the UI. There are no teams yet.

These two phases add teams to the API: the tables, creating and listing teams, renaming and deleting them, and adding and removing members. The Teams UI is Phase 13, and sharing links with teams starts in Phase 14.

## Scope

### In scope

#### Phase 11: model, create and list
1. **`Team` model** (`teams`): `id`, `name` `varchar(100)`, `owner_id` → users (`ON DELETE CASCADE`), `created_at`. A unique index `uq_teams_owner_lower_name` on `(owner_id, lower(name))` (D2).
2. **`TeamMember` model** (`team_members`): `team_id` → teams and `user_id` → users, both `ON DELETE CASCADE`, composite primary key `(team_id, user_id)`, and an index on `user_id`. Deleting a team removes its memberships.
3. **Migration** that creates both tables; `downgrade` drops them.
4. **`POST /api/teams`** with `{name}` → `201` with the team (`TeamRead`). The creator is the owner and is added as a member in the same transaction.
5. **`GET /api/teams`** → `200`, a bare array of the teams the caller **belongs to** (owned or not), newest first (`created_at` desc, then `id` desc), not paged (D4).
6. **`TeamRead`**: `id`, `name`, `owner_id`, `created_at`, `members: [{id, email}]` ordered by email (D3). `POST`, `PATCH` and `GET` all return this shape.

#### Phase 12: management
7. **`PATCH /api/teams/{team_id}`** with `{name}` (rename) → `200` with the team. Owner only.
8. **`DELETE /api/teams/{team_id}`** → `204`. Owner only. Memberships go with it.
9. **`POST /api/teams/{team_id}/members`** with `{email}` → `201` with the new member `{id, email}`. Owner only. The email is trimmed, lowercased and validated like sign-in; the user is fetched or created (mission: any valid email can be named). Already a member → `409 {"detail": "Already a member"}`.
10. **`DELETE /api/teams/{team_id}/members/{user_id}`** → `204`.
    - The owner can remove any member except themselves.
    - A member can remove only themselves (leave the team).
    - The owner cannot leave → `400 {"detail": "The owner cannot leave the team"}` (D6).
    - A `user_id` that is not a member → `404 {"detail": "Member not found"}`.

#### Rules for every endpoint
11. **Name** (create and rename): required, trimmed, 1–100 characters; `null`, missing or blank → `422`. The same owner cannot have two teams whose names match ignoring case → `409 {"detail": "You already have a team with this name"}`. Renaming a team to its own name (or a change of case) is allowed (D2).
12. **Who may do what** (D5):
    - not a member of the team, the team does not exist, or the id is outside 1..2³¹−1 → `404 {"detail": "Team not found"}`
    - a member who is not the owner tries an owner action (rename, delete, add a member, remove someone else) → `403 {"detail": "Only the team owner can do this"}`
13. **Auth**: no or bad token → `401`, as on every other endpoint.
14. **Layering**: models in `models/team.py`, schemas in `schemas/team.py`, logic in `services/teams.py`, routes in `routers/teams.py`.
15. **Tests**: the model and cascade rules; every endpoint's success path and each error above; one user cannot see or change another's teams.
16. **README**: example requests.

### Out of scope
- Any frontend change (Phase 13)
- `GET /api/teams/{team_id}`: `GET /api/teams` already returns each team with its members. Phase 13 adds a detail endpoint only if the page needs one.
- Transferring ownership, member roles, invites
- Sharing links with a team, team links, `services/access.py` (Phases 14–17)

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | Phases 11 and 12 ship on one branch and one PR | User's choice. Both touch the same model, router and tests. |
| D2 | A team name is trimmed, 1–100 characters, and unique per owner ignoring case; enforced by a unique index on `(owner_id, lower(name))`, with a service check first for a clear `409` | User's choice. The index also covers two requests racing; other owners may reuse a name. |
| D3 | Members are returned inline in every team response, ordered by email; the owner is among them and is recognised by `owner_id` | User's choice. One call is enough for the Phase 13 page, and teams are small. |
| D4 | `GET /api/teams` is not paged | A user belongs to few teams, and members are inline. Recorded as an exception to the paging rule in `tech-stack.md`. |
| D5 | Non-members get `404`, non-owner members get `403` | User's choice (`404`) and the roadmap (`403`). The same idea as links: don't reveal what you cannot see. |
| D6 | The owner trying to leave gets `400` | It is a request that can never succeed in this state, not a missing permission. The owner deletes the team instead. |
| D7 | Adding a member returns `201` with just the member `{id, email}` | The new resource is the membership; the caller already has the team. |

## Spec updates in these phases
- `tech-stack.md`: `403` and `409` in the status code list, a **Teams** rule, the `teams` and `team_members` details, and `GET /api/teams` as the paging exception
- `roadmap.md`: Phases 11 and 12 use `/api` paths and record the decisions above
