# Phase 19: v1 polish and run instructions — Validation

The branch can merge when **every** check below passes.

## A. Structure
- [ ] No backend change: `git diff main --stat -- backend` is empty
- [ ] No new dependency: `git diff main -- frontend/package.json` is empty
- [ ] Only `api.js` calls `fetch`; no raw hex colors in `.jsx` files

## B. Tests and build
```bash
cd backend && pytest -q
cd ../frontend && npm test && npm run build
```
- [ ] All pass

## C. Phone (~375 px) and desktop (~1280 px)
With two users, a team with a long name and a member with a long email, and a link with a long title and URL:
- [ ] No page scrolls sideways at either width
- [ ] Phone: the header shows "Signed in as <full email>" on its own line; desktop: the email sits next to **Switch user**
- [ ] Long member emails, team names in the Share dialog and "Shared by …" wrap and can be read in full; `owner`, `you` and `team` stay visible
- [ ] Phone: Edit, Share, Delete, Remove, Revoke, Links, Rename and Leave are easy to tap (at least 36 px tall)
- [ ] Opening **Share** puts the cursor in the email field once the shares have loaded

## D. Keyboard
- [ ] Tabbing through every page and dialog shows a visible focus ring on every stop

## E. README
- [ ] Following only the Quick start on a fresh clone gets the database, migrations, backend, frontend and tests running, in that order
- [ ] The demo script (two emails, one team) works step by step
- [ ] Running on other ports is explained

## F. Hand-over
- [ ] Commits follow the `plan.md` groups with imperative subjects
- [ ] Nothing was pushed. ✅ goes on Phase 19 after the merge.
