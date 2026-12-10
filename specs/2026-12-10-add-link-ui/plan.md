# Phase 9: Add link UI — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 Write `requirements.md`, `plan.md` and `validation.md`

1.2 `tech-stack.md` (native `<dialog>`, `https://` prefix) and `roadmap.md` (modal)

1.3 Commit: `Add Phase 9 add link UI spec`

## 2. API client and Modal ✅
2.1 `api.js`: `createLink`; test in `api.test.js`

2.2 `components/Modal.jsx`; `src/test/setup.js` stubs `showModal`/`close`; `Modal.test.jsx`

2.3 Commit: `Add createLink and a Modal component`

## 3. LinkForm ✅
3.1 `components/LinkForm.jsx` with `prepareUrl` and `urlError`

3.2 `LinkForm.test.jsx`

3.3 Commit: `Add LinkForm with client-side URL checks`

## 4. Add link on My links ✅
4.1 `useLinks.addLink`; `pages/Links.jsx`: the Add link button, the modal, the empty-state button

4.2 More cases in `pages/Links.test.jsx`

4.3 Commit: `Add links from a modal on My links`

## 5. README ✅
5.1 Frontend section: adding a link

5.2 Commit: `Document adding links in README`

## 6. Validate and hand over ✅
6.1 Run every check in `validation.md`

6.2 Mark the plan groups ✅; list the local commits for the user to test and push. **Do not push.**
