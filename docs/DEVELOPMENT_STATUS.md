# Development Status

This is a source inventory, not a roadmap. Re-check the linked source before relying on details after implementation changes.

## Implemented

- Backend routes for auth/profile, users, projects, issues and issue history, sprints, comments and issue analytics.
- Frontend routes/pages for login/register, projects/details/board, issue creation/details, my tasks, dashboard, profile and users.
- PostgreSQL schema models and an Alembic migration chain for projects, users, issues, sprints, comments and issue history.
- Local startup via `start.bat`, PostgreSQL via `docker-compose.yml`.

## Partial or absent

- `frontend/src/pages/PlaceholderPage.tsx` is used for the authenticated wildcard route and displays “Coming soon”; no broader roadmap was found.
- Backend request/domain behavior is mostly in route handlers; no general service layer, background workers, external integrations or event handlers were found.
- Authentication exists, but roles, project membership and resource ownership checks were not found. See [AUTHORIZATION.md](AUTHORIZATION.md).
- No test files or test runner configuration were found in the project source. No CI workflow configuration was found. Test coverage and CI status are therefore unknown, not passing.
- Production deployment, observability and operational migration procedures are unknown.

## Operational and maintenance constraints

- `start.bat` starts PostgreSQL, Uvicorn and Vite but does not apply database migrations.
- Backend DB host/port and frontend API base URL are fixed to localhost in source/configuration.
- Backend JWT secret has a development fallback; startup seeds known demo accounts. These are unsafe defaults for deployment; see [AUTHORIZATION.md](AUTHORIZATION.md).
- `.env.example` documents PostgreSQL variable names only; backend also reads `SECRET_KEY` and `ACCESS_TOKEN_EXPIRE_MINUTES`.
- No automated check was run as part of this documentation-only task. Frontend build tooling is declared in `frontend/package.json`; backend dependencies are in `backend/requirements.txt`.
