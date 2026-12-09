# Phase 2: Frontend skeleton — Requirements

- **Roadmap phase:** Phase 2 (Foundation)
- **Branch:** `feature/phase-2-frontend-skeleton`
- **Date:** 2026-12-09

## Context

Phase 1 is merged. The backend runs on `localhost:8000` and exposes `GET /api/health`, which returns `200 {"status": "ok", "database": "ok"}` or `503 {"status": "error", "database": "unavailable"}`. CORS allows `http://localhost:5173`. There is no frontend yet.

This phase creates the React frontend with the folder structure from `tech-stack.md`. It proves three things: the app builds and runs, the warm Google palette works as Tailwind tokens, and the frontend can reach the API through `services/api.js`. It adds no domain features.

## Scope

### In scope
1. **Vite + React app** in `frontend/`, plain JavaScript, scaffolded from the Vite `react` template, with **React 19**
2. **No ESLint:** the template's ESLint config and dependencies are removed, along with the demo assets and CSS
3. **Folder structure** as in `tech-stack.md`: `src/components/`, `src/pages/`, `src/hooks/`, `src/services/api.js`, `src/context/`, `App.jsx`. Folders with no files yet keep a `.gitkeep`.
4. **Tailwind CSS 4** through the `@tailwindcss/vite` plugin. The palette tokens (`cream`, `surface`, `ink`, `muted`, `primary`, `accent`, `success`, `info`) are defined once in `src/index.css` under `@theme`. Components use only the tokens, never raw hex values.
5. **`frontend/.env.example`:** `VITE_API_URL=http://localhost:8000/api`
6. **`services/api.js`:** the only module that calls `fetch`. It has one `request(path, options)` helper that:
   - prefixes `VITE_API_URL`
   - parses the JSON body
   - throws an `ApiError` (`message` from the body's `detail`, plus `status`) on a non-2xx response, and a readable error when the network fails
   
   It exports `getHealth()`.
7. **`hooks/useHealth.js`:** calls `getHealth()` and returns `{ status: "loading" | "ok" | "error", error, retry }`
8. **Minimal shell:** a cream page with a "Link Manager" header and a status card (`components/ApiStatus.jsx`):
   - loading: "Checking API…"
   - OK: "API connected" with a green (`success`) marker
   - error: "API unreachable" with a red (`primary`) marker, the error message and a **Retry** button
   
   Mobile-first: base styles for small screens, with `sm:` breakpoints to scale up.
9. **Tests** (Vitest + React Testing Library + jsdom), with `fetch` mocked:
   - `api.js`: success returns the JSON; a non-2xx response throws `ApiError` with the `detail` and the status; a network failure throws a readable error
   - `ApiStatus`/`App`: loading, then "API connected"; the error state shows "API unreachable"; Retry calls the API again
10. **README** Frontend section: install, `cp .env.example .env`, `npm run dev`, `npm test`, `npm run build`

### Out of scope
- Routing and pages (Phase 7 and later)
- Zustand and the `X-User-Email` header (Phase 7)
- Any link, team or share UI
- ESLint, Prettier, CI
- Backend changes

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | Tailwind 4 with `@theme` tokens in CSS | The current major version. Tokens are defined once in `index.css`, with no config file. `tech-stack.md` is updated to say Tailwind CSS 4. |
| D2 | React 19 | What the Vite template installs today. It meets "React 18+", so the stack table doesn't change. |
| D3 | No linter (ESLint or the oxlint the template now ships) | Consistent with Phase 1: no lint or format tools yet. |
| D4 | Health state in a `useHealth` hook | `tech-stack.md`: server data lives in hooks, which handle loading and error. |
| D5 | Errors are normalized to `ApiError` in `api.js` | One place turns the backend's `{"detail": ...}` contract into a readable message. Later hooks reuse it. |
| D6 | Default dev port 5173 | The Vite default, and the origin the backend's `CORS_ORIGINS` already allows. |
| D7 | `fetch` mocked in tests | Frontend tests don't need a running backend. The real connection is checked by hand in `validation.md`. |

## Spec updates in this phase
- `tech-stack.md`: Styling is "Tailwind CSS 4"; tokens are defined in `src/index.css` under `@theme`
