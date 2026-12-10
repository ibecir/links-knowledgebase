# Phases 7 and 8: Email sign-in with JWT, and the My links list — Requirements

- **Roadmap phases:** Phase 7 (Email sign-in) and Phase 8 (My links list UI), done together on one branch with one PR (user's choice)
- **Branch:** `feature/phase-7-8-sign-in-and-links`
- **Date:** 2026-12-10

## Context

Phases 0–6 are merged. The API has sign-in (`POST /api/session`) and full CRUD on your own links, and identifies the caller by the `X-User-Email` header. The frontend only shows "API connected".

The user chose to change how identity travels: sign-in with an email now returns a **JWT**, and every request sends it as `Authorization: Bearer <token>`. The `X-User-Email` header is removed. This touches the backend, so it is part of this phase. Signing in still needs only an email: the token makes requests consistent and expirable, but proves nothing about who owns the address (D3).

## Scope

### In scope — backend (identity)
1. **PyJWT** (`PyJWT>=2.10,<3`) added to `requirements.txt` (D1)
2. **Config:** `JWT_SECRET` (required, no default) and `JWT_EXPIRE_DAYS` (default `7`); `.env.example` documents both
3. **`services/auth.py`:** `create_access_token(user) -> str` (HS256; claims `sub` = user id as a string, `email`, `iat`, `exp`) and `read_user_id(token) -> int | None` (`None` when the token is malformed, has a bad signature, has expired or has no valid `sub`)
4. **`POST /api/session`** keeps its rules (`201` new, `200` existing, `422` invalid) and now returns `{"access_token", "token_type": "bearer", "user": {id, email, created_at}}`
5. **`get_current_user`** reads only `Authorization: Bearer <token>` (D2):
   - missing header, or not a Bearer token → `401 {"detail": "Not authenticated"}`
   - malformed, badly signed or expired token, or a user that no longer exists → `401 {"detail": "Invalid or expired token"}`
   - every `401` carries `WWW-Authenticate: Bearer`
   - it no longer creates users: a token is only issued for an existing user
6. **Tests:** existing tests send a token instead of `X-User-Email` (fixtures in `conftest.py`); new tests for the token response, missing/malformed/expired/wrongly signed tokens, a deleted user, and the `WWW-Authenticate` header

### In scope — frontend, Phase 7 (sign-in)
7. **Dependencies:** `zustand` and `react-router` (v8, the current major) (D4)
8. **`context/userStore.js`:** Zustand store `{token, user}` with `signIn(token, user)` and `signOut()`, persisted to `localStorage` (key `link-manager-user`)
9. **`services/api.js`:** still the only module that calls `fetch`. It adds `Authorization: Bearer <token>` when signed in; on a `401` for a request that sent a token it calls `signOut()` (D6). New functions: `signIn(email)` and `listLinks({limit, offset})`
10. **Routing** (`BrowserRouter` in `main.jsx`, routes in `App.jsx`):
    - `/signin`: the sign-in page; a signed-in user is sent to `/`
    - `/`: the My links page; a signed-out user is sent to `/signin`
    - any other path → `/`
11. **`pages/SignIn.jsx`:** "Sign in with your email": one email field and a button. It calls `POST /api/session`, stores the token and user, and goes to `/`. It shows a loading state ("Signing in…", the button disabled) and the API's error. The API status check (Phase 2) moves to this page.
12. **Header:** when signed in, shows the email and a **Switch user** button that signs out and goes to `/signin`

### In scope — frontend, Phase 8 (My links list)
13. **`hooks/useLinks.js`:** loads the first 20 links, then more with `loadMore()` (D5). It exposes `links`, `status` (`loading` | `error` | `ready`), `error`, `hasMore`, `loadingMore`, `loadMoreError`, `retry` and `loadMore`. `hasMore` is true when the last page came back full.
14. **`components/StatusBadge.jsx`:** a pill with the status text; `pending` is yellow (`accent`). Other statuses get a neutral style until Phase 20 (D7).
15. **`components/LinkCard.jsx`:** the title (or the URL when there is no title), the URL's host, the URL as a link opening in a new tab (`rel="noopener noreferrer"`), the created date and a `StatusBadge`
16. **`pages/Links.jsx`:** "My links", mobile-first: a single column, cards full width, wider padding from `sm:`. States: loading, error with **Retry**, empty ("No links yet." with a hint that adding comes next), the list, and a **Load more** button with its own loading and error feedback.
17. **Tests (Vitest + RTL):** the store and its persistence; `api.js` sends the token, signs out on `401`, `signIn`, `listLinks`; sign-in success, error and loading; the redirects; Switch user; Links loading, error/retry, empty, list, load more (and its error); `StatusBadge`; `LinkCard`

### In scope — docs and specs
18. **Specs:** `tech-stack.md` (PyJWT, react-router, the identity rule, `401`, JWT removed from "Explicitly not used"), `mission.md` (identity), `roadmap.md` (Phase 7 wording, note that X-User-Email was replaced)
19. **README:** `JWT_SECRET` in setup, the token flow and `curl` examples with `Authorization`; frontend routes

### Out of scope
- Adding, editing or deleting links in the UI (Phases 9–10)
- Verifying email ownership (magic links, codes), refresh tokens, logout on the server or token revocation (D3)
- Statuses other than `pending` in the badge (Phase 20)

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| D1 | JWT with **PyJWT**, HS256, a secret from `JWT_SECRET`, valid **7 days** | User's choice. PyJWT is small and widely used; HS256 needs one shared secret only. |
| D2 | The Bearer token **replaces** `X-User-Email`; missing or bad tokens get `401` | User's choice. One way to identify the caller keeps the API rules simple. `401` is the correct code for missing or invalid credentials. |
| D3 | Sign-in stays email-only: anyone who types an address gets a token for it | User's choice, matching the mission: identity is not a security boundary. The token proves which email this browser chose, and that it chose it recently. |
| D4 | **react-router** v8 for `/signin` and `/` | User's choice. Real URLs, and Phase 18's tabs can become routes. |
| D5 | The list loads 20 links per page with a **Load more** button | User's choice. Uses the Phase 5 `limit`/`offset` paging. |
| D6 | A `401` on a request that carried a token signs the user out | The token expired or the user was deleted (for example after a DB reset); the sign-in page is the only way forward. |
| D7 | `StatusBadge` styles only `pending` now | Phase 20 adds the other three; anything else falls back to a neutral style. |
| D8 | `JWT_SECRET` has no default, so the API refuses to start without one | A missing secret is caught at startup instead of silently using a known value. |
| D9 | `sub` holds the user id as a string; the token is checked against the DB on every request | JWT requires `sub` to be a string. Looking the user up means a deleted user's token stops working. |

## Spec updates in this phase
- `tech-stack.md`: PyJWT and react-router in the stack; the identity rule (Bearer JWT, `401`); `401` in the status codes; `api.js` adds the `Authorization` header; the store holds the token and user; JWT removed from "Explicitly not used"
- `mission.md`: users and identity describe the token
- `roadmap.md`: Phase 7 describes the JWT sign-in; Phase 3 notes that the header was later replaced
