# Phase 13: Teams UI — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 Write `requirements.md`, `plan.md` and `validation.md`

1.2 `tech-stack.md`: `/teams` in the routing rule; `roadmap.md`: Phase 13 wording

1.3 Commit: `Add Phase 13 teams UI spec`

## 2. API client ✅
2.1 `api.js`: `listTeams`, `createTeam`, `renameTeam`, `deleteTeam`, `addTeamMember`, `removeTeamMember`; tests in `api.test.js`

2.2 Commit: `Add team functions to the API client`

## 3. Components ✅
3.1 `components/TeamForm.jsx` (create and rename) and tests

3.2 `components/ConfirmAction.jsx` (shared confirmation body) and tests

3.3 `components/AddMemberForm.jsx` and `components/TeamCard.jsx` (owner and member controls) and tests

3.4 Commit: `Add TeamForm, ConfirmAction, AddMemberForm and TeamCard`

## 4. Teams page and navigation ✅
4.1 `hooks/useTeams.js`

4.2 `pages/Teams.jsx`: states, the create, rename, delete, remove and leave modals, add member

4.3 `App.jsx`: the `/teams` route and the header navigation

4.4 Tests: `pages/Teams.test.jsx`, navigation in `App.test.jsx`

4.5 Commit: `Add the Teams page and header navigation`

## 5. README ✅
5.1 Frontend section: the Teams page

5.2 Commit: `Document the Teams page in README`

## 6. Validate and hand over ✅
6.1 Run every check in `validation.md`

6.2 Mark the plan groups ✅; list the local commits for the user to test and push. **Do not push.**
