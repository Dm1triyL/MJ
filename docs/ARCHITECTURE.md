# Architecture

## Shape and request flow

```mermaid
flowchart LR
  Browser["React UI<br/>frontend/src"] -->|Axios / JSON + Bearer token| API["FastAPI<br/>backend/app/main.py"]
  API --> Routes["/api/v1 route modules"]
  Routes --> Schemas["Pydantic schemas"]
  Routes --> ORM["SQLAlchemy models / Session"]
  ORM --> DB[("PostgreSQL 16")]
  Routes --> History["Issue-history helper"]
  DB -. migrations .- Alembic["Alembic revisions"]
```

The frontend and backend are separate local processes. The browser calls a fixed `http://localhost:8000/api/v1` base URL through `frontend/src/api/client.ts`; the backend allows browser origins on localhost ports 5173 and 5174. No server-side frontend rendering or background worker is present in the inspected source.

## Responsibilities and change paths

- `backend/app/main.py` creates the FastAPI app, seeds local users at startup, configures CORS and mounts feature routers.
- `backend/app/api/v1/` contains HTTP handlers and most domain validation/transaction logic. The only inspected service helper is `backend/app/services/issue_history.py`, used by issue create/update handlers.
- `backend/app/schemas/` defines Pydantic validation and response serialization. `backend/app/models/` defines SQLAlchemy tables and constraints.
- `backend/app/core/security.py` validates bearer JWTs, hashes passwords and provides a database dependency. Route modules also define their own `get_db` helpers.
- `frontend/src/App.tsx` owns routes and current-user state. `frontend/src/api/` contains Axios wrappers; pages/components implement view workflows.
- `backend/migrations/versions/` evolves the database. `backend/migrations/env.py` loads model metadata and uses the configured database URL for online migrations.

For a feature change, trace page/component → frontend API wrapper → registered FastAPI route → schema/model/database. Read [API.md](API.md), [DATABASE.md](DATABASE.md), [AUTHORIZATION.md](AUTHORIZATION.md), and [BUSINESS_RULES.md](BUSINESS_RULES.md) only as relevant.

## Local runtime

- `docker-compose.yml` runs PostgreSQL 16, publishes port 5432, and persists data in `postgres_data`.
- `start.bat` starts that database, then launches Uvicorn from `backend/` and Vite from `frontend/`; it does not run Alembic migrations.
- Backend settings in `backend/app/core/config.py` load the root `.env`; DB host and port are fixed to `localhost:5432`.
- Frontend dev/build scripts are in `frontend/package.json`.

## Constraints to keep in mind

- HTTP handlers own substantial domain behavior; no general-purpose service layer was found.
- The frontend API base URL is hard-coded, rather than configured via Vite environment variables.
- Database access uses synchronous SQLAlchemy sessions from synchronous route handlers.
- API routers share a single backend process and one configured database; tenant or project-level isolation was not found.
- Migrations are separate from app startup. A fresh or changed schema requires an explicit migration operation; deployment procedure beyond the local launcher is unknown.
- The local launcher and CORS configuration are development-oriented. Production topology is unknown.

See [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) for confirmed gaps; potential risks are not proof of an observed production failure.
