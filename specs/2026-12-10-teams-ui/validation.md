# Phase 13: Teams UI — Validation

The branch can merge when **every** check below passes.

## A. Structure
- [ ] `api.js` has `listTeams`, `createTeam`, `renameTeam`, `deleteTeam`, `addTeamMember` and `removeTeamMember`
- [ ] `src/pages/Teams.jsx`, `src/hooks/useTeams.js`, `src/components/TeamCard.jsx`, `TeamForm.jsx`, `AddMemberForm.jsx` and `ConfirmAction.jsx` exist
- [ ] No backend change: `git diff main --stat -- backend` is empty
- [ ] No new dependency: `git diff main -- frontend/package.json` is empty
- [ ] Only `api.js` calls `fetch`: `grep -rn "fetch(" src --include='*.js' --include='*.jsx' | grep -v test` lists only `src/services/api.js`
- [ ] No raw hex colors in components: `grep -rn "#[0-9A-Fa-f]\{6\}" src --include='*.jsx'` finds nothing
- [ ] No sharing or team-links code (Phases 14–18)

## B. Tests and build (from `frontend/`)
```bash
npm test
npm run build
```
- [ ] All tests pass and the build succeeds
- [ ] The backend tests still pass (`pytest -q` in `backend/`)

## C. In the browser
Run the backend and `npm run dev`. Sign in as `ana@example.com`:
- [ ] The header shows **My links** and **Teams**; the current page is highlighted
- [ ] **Teams** shows "No teams yet." and **New team**
- [ ] Create "Study group": it appears with an **Owner** badge and Ana as `owner · you`
- [ ] Create "study GROUP": the form shows "You already have a team with this name"; a blank name is rejected before sending
- [ ] Add `Bob@Example.com`: `bob@example.com` appears in the list; adding him again shows "Already a member"; `not-an-email` is rejected before sending
- [ ] **Rename** to "Readers": the card updates in place
- [ ] Switch user to `bob@example.com`: **Teams** shows "Readers" with no Owner badge, no Rename/Delete/Remove/Add, and a **Leave** button
- [ ] **Leave** → confirm: the team disappears
- [ ] Switch back to Ana, add Bob again, then **Remove** Bob → confirm: he disappears from the list
- [ ] **Delete** → confirm: the team disappears
- [ ] Delete a team with `curl` in the background, then delete it in the UI: it disappears without an error
- [ ] With the backend stopped, actions show "Cannot reach the API. Is the backend running?"
- [ ] At phone width (~375px) the cards, buttons and modals fit and are easy to tap
- [ ] Clean up: `psql -d linkmanager -c "delete from users where email in ('ana@example.com','bob@example.com')"`

## D. Documentation and specs
- [ ] The README Frontend section explains the Teams page
- [ ] `tech-stack.md` lists `/teams` in the routing rule; `roadmap.md` Phase 13 matches the requirements

## E. Hand-over
- [ ] The commits follow the `plan.md` groups and have imperative subjects
- [ ] Nothing was pushed. The user tests, pushes and opens the PR. ✅ goes on the roadmap after the merge.
