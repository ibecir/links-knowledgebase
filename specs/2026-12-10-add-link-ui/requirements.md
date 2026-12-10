# Phase 9: Add link UI — Requirements

- **Roadmap phase:** Phase 9 (Core UI)
- **Branch:** `feature/phase-9-add-link-ui`
- **Date:** 2026-12-10

## Context

Phases 0–8 are merged. Users sign in with an email (JWT) and see **My links**, 20 at a time with **Load more**. Links can only be added through the API (`POST /api/links`).

This phase lets users add a link from the UI. It is frontend only: the API already does everything needed.

## Scope

### In scope
1. **`api.js`:** `createLink({ url, title })` → `POST /api/links`
2. **`components/Modal.jsx`:** a small wrapper around the native `<dialog>` (D1):
   - props `open`, `onClose`, `title`, `children`; it calls `showModal()` / `close()` when `open` changes
   - Escape and a click on the backdrop call `onClose` (the parent decides whether to close)
   - the dialog is labelled by its title; focus moves into it on open and the browser returns it to the opener on close
   - mobile-first: nearly full width on phones, `max-w-lg` from `sm:`
3. **`components/LinkForm.jsx`:** URL (required) and Title (optional) fields with **Add link** and **Cancel**
   - **URL preparation** (`prepareUrl`): trim; if there is no scheme, add `https://` (D2). `example.com/a` → `https://example.com/a`. A different scheme (`ftp://`, `mailto:`) is kept, so it fails the check below.
   - **Client-side check** (`urlError`), the same rule as the API: at most 2048 characters, no spaces, `http`/`https`, and a host. Messages: "Enter a URL", "Use an http:// or https:// URL", "Enter a valid URL", "URL is too long (max 2048 characters)"
   - Title: at most 500 characters ("Title is too long (max 500 characters)")
   - errors show under the field (`aria-invalid`, `aria-describedby`); nothing is sent while there is a client-side error
   - while saving: the button shows "Saving…" and the form is disabled; an API error (including "Cannot reach the API…") shows in the form and the typed values are kept
4. **`useLinks`:** `addLink(link)` puts a created link at the top of the list (D3)
5. **`pages/Links.jsx`:** an **Add link** button next to the "My links" heading opens the modal. On success the modal closes, the new link is at the top as `pending`, and the form is empty the next time it opens. Cancel, Escape or the backdrop close it without saving (ignored while saving). The empty state also offers **Add your first link**.
6. **Tests:** `prepareUrl` and `urlError`; `createLink`; `LinkForm` (validation messages, the `https://` prefix, the request body, saving state, API error); the Links page (open, add → top of list as `pending`, cancel, Escape, the empty state button); `Modal`

### Out of scope
- Editing and deleting (Phase 10)
- Fetching the page title or checking that the URL is reachable
- Any backend change

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | The form is in a **modal**, built on the native `<dialog>` with `showModal()` | User's choice of a modal. The native element traps focus, handles Escape, makes the page behind inert and restores focus, with no library. jsdom has no `showModal`, so `src/test/setup.js` adds a minimal stand-in for tests only. |
| D2 | A URL without a scheme gets `https://` added | User's choice. People paste or type `example.com`; the API still validates the final URL. |
| D3 | A created link is prepended to the list, no refetch | User's choice. The API returns the new link; offset paging stays correct because the server also lists it first. |
| D4 | The client check mirrors the API rule but the API stays the authority | Fast feedback without a round trip; any API `422` is still shown. |
| D5 | `Modal` is a reusable component | Phase 10 (delete confirmation) and Phase 18 (Share dialog) need the same thing. |

## Spec updates in this phase
- `tech-stack.md`: dialogs use the native `<dialog>` through `components/Modal.jsx`; the form adds `https://` to a URL without a scheme
- `roadmap.md`: Phase 9 says the form opens in a modal
