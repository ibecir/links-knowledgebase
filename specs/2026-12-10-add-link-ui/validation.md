# Phase 9: Add link UI — Validation

The branch can merge when **every** check below passes.

## A. Structure
- [ ] `src/components/Modal.jsx` and `src/components/LinkForm.jsx` exist
- [ ] No backend change: `git diff main --stat -- ../backend` is empty
- [ ] No new dependency: `git diff main -- package.json` is empty
- [ ] Only `api.js` calls `fetch`: `grep -rn "fetch(" src --include='*.js' --include='*.jsx' | grep -v test` lists only `src/services/api.js`
- [ ] No raw hex colors in components: `grep -rn "#[0-9A-Fa-f]\{6\}" src --include='*.jsx'` finds nothing
- [ ] No edit or delete UI (Phase 10)

## B. Tests and build (from `frontend/`)
```bash
npm test
npm run build
```
- [ ] All tests pass and the build succeeds
- [ ] The backend tests still pass (`pytest -q` in `backend/`)

## C. In the browser
Run the backend and `npm run dev`, sign in, then on **My links**:
- [ ] **Add link** opens a modal with the focus in the URL field; the page behind cannot be clicked
- [ ] Empty URL → "Enter a URL"; `ftp://x.com` → "Use an http:// or https:// URL"; `exa mple.com` → "Enter a valid URL"; nothing is sent (Network tab)
- [ ] `example.com/docs` with a title → the modal closes and the link is first in the list as `https://example.com/docs`, `pending`
- [ ] Opening the modal again shows an empty form
- [ ] Cancel, Escape and a click on the backdrop each close it without saving, and the focus returns to **Add link**
- [ ] With the backend stopped, saving shows "Cannot reach the API. Is the backend running?" in the modal and keeps what was typed
- [ ] With no links, the empty state shows **Add your first link**, which opens the modal
- [ ] At phone width (~375px) the modal fits the screen and the fields stack
- [ ] Clean up the test user: `psql -d linkmanager -c "delete from users where email = '<the email you used>'"`

## D. Documentation and specs
- [ ] The README Frontend section explains adding a link
- [ ] `tech-stack.md` records the native `<dialog>` and the `https://` prefix; `roadmap.md` Phase 9 mentions the modal

## E. Hand-over
- [ ] The commits follow the `plan.md` groups and have imperative subjects
- [ ] Nothing was pushed. The user tests, pushes and opens the PR. ✅ goes on the roadmap after the merge.
