# Phase 2: Frontend skeleton — Validation

The branch can merge when **every** check below passes. Run the checks from `frontend/` with `.env` copied from `.env.example`.

## A. Structure
- [ ] `frontend/src/` has `components/`, `pages/`, `hooks/`, `services/api.js`, `context/` and `App.jsx`
- [ ] `frontend/.env.example` exists. `.env` and `node_modules/` are **not** tracked (`git status` doesn't list them).
- [ ] No ESLint or oxlint config or packages, no demo assets, no router, no Zustand
- [ ] `fetch` appears only in `src/services/api.js`: `grep -rn "fetch(" src --include='*.js' --include='*.jsx' | grep -v test` lists only that file
- [ ] No raw hex colors in components: `grep -rnE "#[0-9A-Fa-f]{6}" src --include='*.jsx'` finds nothing

## B. Clean install and build
```bash
rm -rf node_modules && npm install && npm run build
```
- [ ] Install and build finish with no errors

## C. Tests
```bash
npm test
```
- [ ] All tests pass (API success, API error with `detail`, network failure, loading → connected, error state, Retry)

## D. Running app, backend up
Start the backend (`uvicorn app.main:app --port 8000` in `backend/`), then `npm run dev`, and open http://localhost:5173.
- [ ] The page has a cream background and a "Link Manager" header
- [ ] The status card shows "Checking API…", then "API connected" with a green marker
- [ ] The browser console shows no CORS errors

## E. Running app, backend down
Stop the backend and reload the page.
- [ ] The card shows "API unreachable" with a red marker and a readable message
- [ ] Start the backend again and click **Retry**: the card shows "API connected"

## F. Mobile
- [ ] At 375px wide (browser dev tools), nothing overflows and the card fills the width with padding
- [ ] At desktop width, the content is centered with a max width

## G. Documentation and specs
- [ ] Following the README Frontend section word for word on a fresh clone gives a running app and passing tests
- [ ] `tech-stack.md` says Tailwind CSS 4, with the tokens in `src/index.css` under `@theme`

## H. Hand-over
- [ ] The commits follow the `plan.md` groups and have imperative subjects
- [ ] Nothing was pushed. The user tests, pushes and opens the PR. ✅ goes on the roadmap after the merge.
