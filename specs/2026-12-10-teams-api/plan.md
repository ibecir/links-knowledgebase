# Phases 11–12: Teams API — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec
1.1 Write `requirements.md`, `plan.md` and `validation.md`

1.2 `tech-stack.md`: `403`/`409`, the Teams rule, the table details, the paging exception; `roadmap.md`: Phases 11–12 wording

1.3 Commit: `Add Phases 11-12 teams API spec`

## 2. Models and migration (Phase 11)
2.1 `models/team.py`: `Team` and `TeamMember`; `Team.members` (users, by email, view-only) and `User.teams`

2.2 Alembic migration for `teams` and `team_members`; check `upgrade` → `downgrade` → `upgrade` and `alembic check`

2.3 `tests/test_team_model.py`: owner as member, unique name per owner ignoring case, composite key, cascades

2.4 Commit: `Add Team and TeamMember models`

## 3. Create and list (Phase 11)
3.1 `services/teams.py`: `normalize_team_name`, `create_team`, `list_user_teams`, a `NameTaken` error

3.2 `schemas/team.py`: `TeamCreate`, `MemberRead`, `TeamRead`

3.3 `routers/teams.py`: `POST` and `GET /teams`; mount in `main.py`

3.4 `tests/test_teams_create_list.py`

3.5 Commit: `Add create and list team endpoints`

## 4. Rename and delete (Phase 12)
4.1 Service: `get_member_team`, `rename_team`, `delete_team`; router helper that gives `404`/`403`

4.2 `PATCH` and `DELETE /teams/{team_id}`; `TeamRename` schema

4.3 `tests/test_teams_manage.py`

4.4 Commit: `Add rename and delete team endpoints`

## 5. Members (Phase 12)
5.1 Service: `add_member` (get or create the user, `AlreadyMember`), `remove_member`

5.2 `POST /teams/{team_id}/members` and `DELETE /teams/{team_id}/members/{user_id}`; `MemberAdd` schema

5.3 `tests/test_team_members.py`

5.4 Commit: `Add team member endpoints`

## 6. README
6.1 Backend section: example requests for the team endpoints

6.2 Commit: `Document the team endpoints in README`

## 7. Validate and hand over
7.1 Run every check in `validation.md`

7.2 Mark the plan groups ✅; list the local commits for the user to test and push. **Do not push.**
