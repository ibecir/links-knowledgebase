# Phase 10: Edit and delete UI — Validation

The branch can merge when **every** check below passes.

## A. Structure
- [ ] `api.js` has `updateLink` and `deleteLink`; `src/components/DeleteLinkConfirm.jsx` exists
- [ ] No backend change: `git diff main --stat -- ../backend` is empty
- [ ] No new dependency: `git diff main -- package.json` is empty
- [ ] Only `api.js` calls `fetch`: `grep -rn "fetch(" src --include='*.js' --include='*.jsx' | grep -v test` lists only `src/services/api.js`
- [ ] No raw hex colors in components: `grep -rn "#[0-9A-Fa-f]\{6\}" src --include='*.jsx'` finds nothing
- [ ] No sharing or permission code (Phases 14–18)

## B. Tests and build (from `frontend/`)
```bash
npm test
npm run build
```
- [ ] All tests pass and the build succeeds
- [ ] The backend tests still pass (`pytest -q` in `backend/`)

## C. In the browser
Run the backend and `npm run dev`, sign in and add two links, then:
- [ ] Every card shows **Edit** and **Delete**
- [ ] **Edit** opens "Edit link" with the URL and title filled in; changing the title and saving updates the card in place, without moving it
- [ ] Clearing the title and saving shows the URL as the card's name
- [ ] An invalid URL in Edit shows the error and sends nothing; opening Edit and saving without changes closes it with no request (Network tab)
- [ ] **Delete** opens "Delete this link?" naming the link; **Cancel** keeps it; **Delete** removes the card
- [ ] Delete a link with `curl` in the background, then delete it in the UI: the card disappears without an error
- [ ] With the backend stopped, saving or deleting shows "Cannot reach the API. Is the backend running?" in the modal
- [ ] At phone width (~375px) the buttons are easy to tap and the modals fit
- [ ] Clean up the test user: `psql -d linkmanager -c "delete from users where email = '<the email you used>'"`

## D. Documentation and specs
- [ ] The README Frontend section explains editing and deleting
- [ ] `roadmap.md` Phase 10 describes the edit modal and the delete confirmation

## E. Hand-over
- [ ] The commits follow the `plan.md` groups and have imperative subjects
- [ ] Nothing was pushed. The user tests, pushes and opens the PR. ✅ goes on the roadmap after the merge.
