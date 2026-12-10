# Phases 7 and 8: Email sign-in with JWT, and the My links list — Plan

See [requirements.md](requirements.md) for the scope and decisions, and [validation.md](validation.md) for the merge checks.

## 1. Spec ✅
1.1 Write `requirements.md`, `plan.md` and `validation.md`

1.2 Update `tech-stack.md`, `mission.md` and `roadmap.md` (requirements §18)

1.3 Commit: `Add Phase 7 and 8 sign-in and links list spec`

## 2. Backend: JWT sign-in ✅
2.1 `requirements.txt`: `PyJWT>=2.10,<3`; install. `config.py`: `jwt_secret`, `jwt_expire_days`; `.env.example`; add a generated `JWT_SECRET` to the local `.env`

2.2 `services/auth.py`: `create_access_token`, `read_user_id`

2.3 `schemas/user.py`: `SessionResponse(access_token, token_type, user)`; `routers/session.py` returns it

2.4 `routers/deps.py`: `get_current_user` reads the Bearer token (`HTTPBearer(auto_error=False)`), `401` with `WWW-Authenticate: Bearer`

2.5 Tests: `conftest.py` fixtures `ana`, `bob` and `headers_for`; switch every test from `X-User-Email` to them; rewrite `test_current_user.py`; add `test_auth_service.py`

2.6 Commit: `Replace the X-User-Email header with a JWT bearer token`

## 3. Frontend: store and API client ✅
3.1 `npm install zustand react-router`

3.2 `context/userStore.js` with `persist`

3.3 `services/api.js`: the `Authorization` header, sign-out on `401`, `signIn`, `listLinks`

3.4 Tests: `userStore.test.js`, more cases in `api.test.js`; `src/test/setup.js` resets the store and `localStorage`

3.5 Commit: `Add the user store and token handling in the API client`

## 4. Frontend: routing and sign-in (Phase 7) ✅
4.1 `main.jsx`: `BrowserRouter`. `App.jsx`: the header (email + Switch user) and the routes with redirects

4.2 `pages/SignIn.jsx` (with `ApiStatus` below the form)

4.3 Tests: `pages/SignIn.test.jsx`, `App.test.jsx` (redirects, Switch user)

4.4 Commit: `Add the sign-in page, routes and Switch user`

## 5. Frontend: My links list (Phase 8) ✅
5.1 `hooks/useLinks.js`

5.2 `components/StatusBadge.jsx`, `components/LinkCard.jsx`

5.3 `pages/Links.jsx` with every state

5.4 Tests: `StatusBadge.test.jsx`, `LinkCard.test.jsx`, `pages/Links.test.jsx`

5.5 Commit: `Add the My links list with load more`

## 6. README ✅
6.1 Backend: `JWT_SECRET`, the token flow, `curl` with `Authorization`. Frontend: the routes and how to sign in

6.2 Commit: `Document JWT sign-in and the links page in README`

## 7. Validate and hand over ✅
7.1 Run every check in `validation.md`

7.2 Mark the plan groups ✅; list the local commits for the user to test and push. **Do not push.**
