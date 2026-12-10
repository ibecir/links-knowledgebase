# Phase 10: Edit and delete UI — Requirements

- **Roadmap phase:** Phase 10 (Core UI)
- **Branch:** `feature/phase-10-edit-delete-ui`
- **Date:** 2026-12-10

## Context

Phases 0–9 are merged. On **My links** users can add a link in a modal (`Modal` + `LinkForm`) and page through their list. The API already supports `PATCH` and `DELETE /api/links/{id}` (Phase 6). This phase adds the UI for both. It is frontend only.

## Scope

### In scope
1. **`api.js`:** `updateLink(id, { url, title })` → `PATCH /api/links/{id}`; `deleteLink(id)` → `DELETE /api/links/{id}` (`204`)
2. **`LinkCard`:** small **Edit** and **Delete** text buttons at the bottom right of every card (D3). Their accessible names include the link (`Edit <title or URL>`, `Delete <title or URL>`), so they are distinct for screen readers.
3. **Edit** opens the shared `Modal` titled "Edit link" with `LinkForm` in edit mode (D1):
   - `LinkForm` takes an optional `link`; the fields start with its URL and title, and the submit button reads **Save changes**
   - the same client-side checks and `https://` rule as adding
   - nothing changed → the modal closes without a request
   - otherwise it sends `url` and `title` (a blank title clears it); on success the modal closes and the card shows the new values in place
   - "Saving…", the disabled form and API errors work as in Phase 9; the modal cannot be closed while saving
4. **Delete** opens the `Modal` titled "Delete this link?" (D2):
   - it shows the link's title (or URL) and "This cannot be undone."
   - **Cancel** and a red **Delete** button; while deleting the button reads "Deleting…", both are disabled and the modal cannot be closed
   - on success the modal closes and the card is removed
   - a `404` (already deleted, for example in another tab) also removes the card and closes the modal (D4); any other error shows in the modal
5. **`useLinks`:** `replaceLink(link)` and `removeLink(id)`
6. **Tests:** `updateLink`, `deleteLink`; `LinkCard` buttons; `LinkForm` in edit mode (pre-filled, label, PATCH body, no request when unchanged); the Links page: edit (in place, error), delete (confirm, cancel, Deleting…, error, 404)

### Out of scope
- Sharing, `edit`/`view` permissions, hiding buttons for non-owners (Phases 14–18; every listed link is the caller's own)
- Changing `status`
- Undo after delete
- Any backend change

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | Edit happens in the modal, reusing `LinkForm`, instead of inline in the card | User's choice. Same look and rules as adding, and it works well on phones. The roadmap's "inline edit" wording is updated. |
| D2 | Delete is confirmed in a `Modal` | User's choice. Styled and accessible, unlike `window.confirm`. |
| D3 | Edit and Delete are always-visible text buttons on each card | User's choice. Easy to tap on phones and no menu code. |
| D4 | A `404` on delete counts as deleted | The link is gone either way; showing an error would leave a card that can never be removed. |
| D5 | An unchanged edit sends no request | Saves a round trip and avoids a meaningless `updated_at` change. |
| D6 | Updated links stay where they are in the list | The list is ordered by `created_at`, which does not change on edit. |

## Spec updates in this phase
- `roadmap.md`: Phase 10 says editing happens in the modal and delete is confirmed in a modal
