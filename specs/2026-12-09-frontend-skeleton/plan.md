# Phase 2: Frontend skeleton — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 Add this folder (`requirements.md`, `plan.md`, `validation.md`)

1.2 `tech-stack.md`: Styling is "Tailwind CSS 4", with tokens defined in `src/index.css` under `@theme`

1.3 Commit: `Add Phase 2 frontend skeleton spec`

## 2. Project setup ✅
2.1 Scaffold with `npm create vite@latest frontend -- --template react`, then `npm install`

2.2 Remove the template linter (the current template ships oxlint, not ESLint: `.oxlintrc.json`, the `oxlint` package and the `lint` script), the demo assets (`src/assets/`, `public/`, the favicon link), the template README and `App.css`

2.3 Create `src/components/`, `src/pages/`, `src/hooks/`, `src/services/` and `src/context/`. Add a `.gitkeep` to folders with no files yet.

2.4 `frontend/.env.example`: `VITE_API_URL=http://localhost:8000/api`. Make sure `.env` and `node_modules/` are ignored.

2.5 Commit: `Add Vite React frontend structure`

## 3. Tailwind and palette ✅
3.1 Install `tailwindcss` and `@tailwindcss/vite`, and add the plugin to `vite.config.js`

3.2 `src/index.css`: `@import "tailwindcss";` and an `@theme` block with the eight color tokens (`--color-cream` … `--color-info`), plus a cream page background and `ink` text

3.3 Page title "Link Manager" in `index.html`

3.4 Commit: `Add Tailwind with the warm Google palette`

## 4. API service, hook and shell ✅
4.1 `services/api.js`: `ApiError`, `request(path, options)` and `getHealth()`

4.2 `hooks/useHealth.js`: `{ status, error, retry }`

4.3 `components/ApiStatus.jsx`: the loading, OK and error states, with Retry

4.4 `App.jsx`: the header and the `ApiStatus` card, mobile-first

4.5 Commit: `Show API status from /api/health`

## 5. Tests ✅
5.1 Install `vitest`, `jsdom`, `@testing-library/react` and `@testing-library/jest-dom`. Add `test` to `vite.config.js` (`environment: "jsdom"`, a setup file) and the `test` script (`vitest run`).

5.2 `src/services/api.test.js`: success, a non-2xx response with `detail`, a network failure

5.3 `src/App.test.jsx`: loading then "API connected"; the error state; Retry calls the API again

5.4 Commit: `Add frontend tests for the API service and status`

## 6. README ✅
6.1 Frontend section: install, `.env`, `npm run dev` (the backend must be running), `npm test`, `npm run build`

6.2 Commit: `Document frontend setup in README`

## 7. Validate and hand over ✅
7.1 Run every check in `validation.md`

7.2 List the local commits for the user to test and push. **Do not push.**
