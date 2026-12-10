# Phase 10: Edit and delete UI — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 Write `requirements.md`, `plan.md` and `validation.md`

1.2 `roadmap.md`: Phase 10 wording

1.3 Commit: `Add Phase 10 edit and delete UI spec`

## 2. API client and LinkForm edit mode ✅
2.1 `api.js`: `updateLink`, `deleteLink`; tests in `api.test.js`

2.2 `LinkForm`: optional `link` prop (pre-filled fields, **Save changes**, `updateLink`, no request when unchanged); tests

2.3 Commit: `Add updateLink, deleteLink and an edit mode for LinkForm`

## 3. Edit and delete on My links ✅
3.1 `LinkCard`: Edit and Delete buttons (`onEdit`, `onDelete`)

3.2 `components/DeleteLinkConfirm.jsx`: the confirmation body with its own deleting and error states

3.3 `useLinks`: `replaceLink`, `removeLink`; `pages/Links.jsx`: the edit and delete modals

3.4 Tests: `LinkCard.test.jsx`, `pages/Links.test.jsx`

3.5 Commit: `Edit and delete links from My links`

## 4. README ✅
4.1 Frontend section: editing and deleting

4.2 Commit: `Document editing and deleting links in README`

## 5. Validate and hand over ✅
5.1 Run every check in `validation.md`

5.2 Mark the plan groups ✅; list the local commits for the user to test and push. **Do not push.**
