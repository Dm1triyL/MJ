# Documentation Index

Use this page to load only the context needed for a task. Source code is authoritative; when a note is uncertain or conflicts with implementation, follow the linked source.

## Documents

| Document | Read when you need to… |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Trace a request, locate a layer, understand component boundaries or local startup. |
| [DATABASE.md](DATABASE.md) | Change a model, relationship, constraint or Alembic migration. |
| [API.md](API.md) | Add or consume an endpoint, schema or HTTP contract. |
| [AUTHORIZATION.md](AUTHORIZATION.md) | Change login/session handling or evaluate access checks. |
| [BUSINESS_RULES.md](BUSINESS_RULES.md) | Change issue, sprint, project, user or analytics behavior. |
| [DECISIONS.md](DECISIONS.md) | Check whether a technical direction has an explicitly recorded approval. |
| [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) | Check implementation coverage, test availability and verified limitations. |

## Task map

| Task | Start with | Follow as needed |
| --- | --- | --- |
| API/UI feature | [ARCHITECTURE.md](ARCHITECTURE.md), [API.md](API.md) | [AUTHORIZATION.md](AUTHORIZATION.md), [BUSINESS_RULES.md](BUSINESS_RULES.md), [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) |
| Schema or data change | [DATABASE.md](DATABASE.md) | [BUSINESS_RULES.md](BUSINESS_RULES.md), [API.md](API.md) |
| Authentication/access change | [AUTHORIZATION.md](AUTHORIZATION.md) | [API.md](API.md), [DATABASE.md](DATABASE.md) |
| Domain behavior change | [BUSINESS_RULES.md](BUSINESS_RULES.md) | [DATABASE.md](DATABASE.md), [API.md](API.md) |
| Startup/build/test issue | [ARCHITECTURE.md](ARCHITECTURE.md), [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) | Relevant source/configuration |
| Architectural proposal | [ARCHITECTURE.md](ARCHITECTURE.md), [DECISIONS.md](DECISIONS.md) | Obtain approval before significant changes |

## Source map

- Backend composition and router registration: `backend/app/main.py`
- Route handlers and request logic: `backend/app/api/v1/`
- Pydantic contracts: `backend/app/schemas/`
- ORM models and shared security/database setup: `backend/app/models/`, `backend/app/core/`
- Domain helper: `backend/app/services/issue_history.py`
- Database history: `backend/migrations/versions/`
- Frontend routing and session state: `frontend/src/App.tsx`
- Frontend HTTP client and feature API wrappers: `frontend/src/api/`
- Local database and app startup: `docker-compose.yml`, `start.bat`

## Scope and gaps

The docs describe verified implementation, not a full inventory. There is no confirmed automated test suite or CI configuration; details and unverified areas are in [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md).
