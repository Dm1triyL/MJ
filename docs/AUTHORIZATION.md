# Authentication and Authorization

## Authentication

- `POST /api/v1/auth/register` and `/login` are public. Login accepts a username or email in the `username` request field.
- Passwords are hashed/verified with Passlib bcrypt in `backend/app/core/security.py`.
- Successful login/register returns a signed JWT: HS256, subject is the username, with issued-at and expiry claims. Default expiry is 10,080 minutes (7 days).
- Protected routes use `HTTPBearer` and `get_current_user`, which validates the JWT, loads the subject username and rejects missing, invalid, unknown or inactive users with 401.
- The frontend stores the bearer token in `localStorage` under `personal-jira-token` and attaches it to Axios requests in `frontend/src/api/client.ts`. `frontend/src/App.tsx` loads `/auth/me`; without a current user it redirects all routes to login.

## Access checks actually present

- `/projects`, `/issues`, `/sprints`, `/comments` and `/analytics` routers apply `get_current_user` as a router dependency.
- `/users` endpoints and `/auth/me` use the same dependency at handler level.
- Registration/login are public.
- No roles, permissions, ownership checks, project membership, or tenant boundary were found. Any authenticated user can call user-management endpoints and can read, modify or delete projects/issues/sprints/comments, subject only to endpoint-specific data validation.
- Comment update/delete handlers do not compare the caller with `author_id`. User listing and management also have no admin-role gate.

## Configuration and limits

- `SECRET_KEY` is read from the environment, but defaults to a hard-coded development value in `backend/app/core/security.py`. Set a strong deployment-specific secret; never use the fallback for a deployed service.
- `ACCESS_TOKEN_EXPIRE_MINUTES` defaults to 10080. No refresh-token or server-side revocation/session store was found.
- `backend/app/main.py` seeds `demo` and `local_user` accounts with the same known development password on startup when absent. This is local-development behavior and must not be relied on as secure provisioning.
- The root `.env` is ignored by Git; `.env.example` names only PostgreSQL variables. Never copy actual secret values into docs or source.

See [API.md](API.md) for route contracts and [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) for security-relevant known gaps. This document records observed implementation, not a claim of production security.
