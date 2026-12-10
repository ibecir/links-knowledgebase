# Phase 13: Teams UI — Requirements

- **Roadmap phase:** Phase 13 (Teams)
- **Branch:** `feature/phase-13-teams-ui`
- **Date:** 2026-12-10

## Context

Phases 0–12 are merged. The API has the six team endpoints (Phases 11–12): create and list teams (each with its members inline), rename and delete a team (owner only), add a member by email (owner only) and remove a member (the owner removes others, a member removes only themselves). This phase adds the UI for all of them. It is frontend only.

## Scope

### In scope
1. **`api.js`:** `listTeams()` → `GET /api/teams`; `createTeam(name)` → `POST /api/teams`; `renameTeam(id, name)` → `PATCH /api/teams/{id}`; `deleteTeam(id)` → `DELETE /api/teams/{id}`; `addTeamMember(id, email)` → `POST /api/teams/{id}/members`; `removeTeamMember(id, userId)` → `DELETE /api/teams/{id}/members/{userId}`
2. **Routing and navigation:** a new route `/teams` (signed-in only). The header gets two navigation links, **My links** (`/`) and **Teams** (`/teams`); the current one is highlighted (`aria-current="page"`) (D2).
3. **Teams page** (`pages/Teams.jsx`, one page, no detail route — D1):
   - a **New team** button that opens a `Modal` "New team" with a `TeamForm` (name); the new team appears at the top
   - loading, error (with **Retry**) and empty ("No teams yet.") states, like My links
   - one `TeamCard` per team, newest first
4. **`TeamCard`:**
   - the team name, an **Owner** badge on teams the caller owns, the member count
   - the members, ordered by email: the owner is labelled `owner`, the caller is labelled `you`
   - **For the owner:** **Rename** (the `Modal` "Rename team" with `TeamForm`, pre-filled), **Delete** (confirmation modal "Delete this team?"), a **Remove** button next to every other member (confirmation modal "Remove this member?"), and an inline **Add member** form (email + **Add**) (D4)
   - **For a member:** **Leave** (confirmation modal "Leave this team?"); no owner controls
   - accessible names include the team or member (`Rename Study group`, `Remove bob@example.com`…)
5. **`TeamForm`:** name, trimmed, 1–100 characters checked before sending; **Create team** / **Save changes**; "Saving…" and a disabled form; API errors (such as `409` "You already have a team with this name") shown in the form. A rename with no change closes without a request.
6. **Add member form:** the email is trimmed and lowercased and checked with the same simple rule as the API (`x@y.z`, no spaces, at most 320 characters); "Adding…" while sending; on success the input clears and the member appears in the list (sorted by email); `409` "Already a member" and other errors show under the form.
7. **`ConfirmAction`:** one confirmation body for delete team, leave team and remove member: a message, **Cancel** and a red action button that reads e.g. "Deleting…" while busy; the modal cannot be closed while busy; errors show in the modal.
8. **After a `404`** (the team or member is already gone, e.g. changed in another tab): delete and leave remove the team from the list, and remove-member removes the member; no error is shown (D5).
9. **`useTeams` hook:** `teams`, `status`, `error`, `retry`, `addTeam`, `replaceTeam`, `removeTeam`.
10. **Tests:** every new `api.js` function; `TeamForm`; `TeamCard` (owner vs member controls); the Teams page: loading/error/empty, create, rename, delete, add member (success, `409`), remove member, leave, and the `404` cases; header navigation.
11. **README:** the Frontend section explains the Teams page.

### Out of scope
- Any backend change
- Team links, sharing with a team, the "Shared with me" tab (Phases 14–18)
- Transferring ownership, roles, invites
- A `TeamDetail` page or `GET /api/teams/{id}` (D1)

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | One `/teams` page lists every team as a card with its members and actions; no detail page | `GET /api/teams` already returns the members inline (Phases 11–12, D3), and users have few small teams. A detail page can come with team links in Phase 18. |
| D2 | Two header links, **My links** and **Teams** | The simplest navigation that works on a phone; Phase 18 adds the link tabs. |
| D3 | Create and rename use the shared `Modal` with one `TeamForm`, like `LinkForm` | Same look and behaviour as adding and editing links. |
| D4 | Adding a member is an inline email form on the owner's card | It is the most common action and needs one field; a modal would add a step. |
| D5 | A `404` on delete, leave or remove counts as done | The team or member is gone either way; an error would leave something that can never be removed (same as Phase 10, D4). |
| D6 | Delete, leave and remove are confirmed in a `Modal` with one `ConfirmAction` body | Consistent with deleting a link; one component for three confirmations. `DeleteLinkConfirm` stays as it is. |
| D7 | Updates are applied from the API responses, without reloading the list | Rename returns the team; add returns the member; deletes return `204`. One round trip per action. |

## Spec updates in this phase
- `tech-stack.md`: the routing rule lists `/teams`
- `roadmap.md`: Phase 13 wording (one page, confirmations)
