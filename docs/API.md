# API

FastAPI registers feature routers under `/api/v1` in `backend/app/main.py`. JSON request/response shapes come from `backend/app/schemas/`; FastAPI's generated OpenAPI is available at its default `/docs` and `/openapi.json` routes. Feature endpoints below require a bearer token except registration/login. Error responses use FastAPI `detail`; validation failures are normally 422.

## Authentication

| Method and path | Contract |
| --- | --- |
| `POST /auth/register` | `UserCreate` → 201 `Token`; 409 for duplicate username/email. |
| `POST /auth/login` | `UserLogin` (username or email in `username` field) → `Token`; 401 for invalid credentials/inactive account. |
| `GET /auth/me` | → current `UserRead`. |
| `PATCH /auth/me` | `UserUpdate` → updated `UserRead`; 400 for empty update, 409 for duplicate username/email. |

`Token` contains `access_token`, `token_type` (`bearer`) and a user object. Password is never in `UserRead`.

## Projects and issues

| Method and path | Query/body | Result and notable errors |
| --- | --- | --- |
| `GET /projects/` | — | Ordered list of `ProjectRead`. |
| `POST /projects/` | `ProjectCreate` | 201 `ProjectRead`; duplicate key is intended to return 409. |
| `GET /projects/{project_id}` | — | One project; 404 if missing. |
| `PATCH /projects/{project_id}` | `ProjectUpdate` | Updated project; 400 empty body, 404 missing, 422 null name/status. |
| `DELETE /projects/{project_id}` | — | 204; 404 missing. Related rows have DB cascade behavior; see [DATABASE.md](DATABASE.md). |
| `GET /issues/` | Optional `project_id`, `assignee_id` | Issue list; unknown supplied project returns 404. |
| `GET /issues/search` | Optional `project_id`, `status`, `priority`, `issue_type`, `assignee_id`, `reporter_id` | Filtered issue list; unknown supplied project returns 404. |
| `POST /issues/` | `IssueCreate` | 201 `IssueRead`; validates project, reporter, active assignee, sprint/project and parent/type; records creation history. |
| `GET /issues/{issue_id}` | — | One issue; 404 missing. |
| `PATCH /issues/{issue_id}` | `IssueUpdate` | Updated issue; validates parent/type, sprint, assignee and non-null required fields; records changed fields. |
| `DELETE /issues/{issue_id}` | — | 204; 404 missing. |
| `GET /issues/{issue_id}/history/` | — | History list newest first; 404 if issue missing. |

## Sprints, comments, users and analytics

| Method and path | Query/body | Result and notable errors |
| --- | --- | --- |
| `POST /sprints/` | `SprintCreate` | 201 `SprintRead`; 404 missing project; schema rejects end before start. |
| `GET /sprints/` | Required `project_id > 0` | Project sprints ordered by start date/id; 404 missing project. |
| `GET /sprints/{sprint_id}` | — | Sprint; 404 missing. |
| `PATCH /sprints/{sprint_id}` | `SprintUpdate` | Updated sprint; 404 missing, 422 invalid/null dates or fields, 409 DB conflict. |
| `DELETE /sprints/{sprint_id}` | — | 204; 404 missing. Sprint FK on issues sets null. |
| `POST /comments/issues/{issue_id}/` | `CommentCreate` | 201 `CommentRead`; author is current user; 404 missing issue. |
| `GET /comments/issues/{issue_id}/` | — | Comments oldest first; 404 missing issue. |
| `PATCH /comments/{comment_id}` | `CommentUpdate` | Updated comment; 404 missing. |
| `DELETE /comments/{comment_id}` | — | 204; 404 missing. |
| `GET /users` | Optional `active_only` boolean | User list sorted by username. |
| `POST /users` | `UserCreate` | 201 `UserRead`; 409 duplicate username/email. |
| `GET /users/{user_id}` | — | User; 404 missing. |
| `PATCH /users/{user_id}` | `UserManagementUpdate` | User; 400 empty update/self-deactivation, 404 missing, 409 duplicate identity. |
| `DELETE /users/{user_id}` | — | 204; only inactive users without reported issues may be deleted; otherwise 400/409. |
| `GET /analytics/overview` | Optional `project_id`, `assignee_id` | `{summary, by_status, by_priority, by_type}`; counts issues, completion, overdue and story points. |

The user endpoints above require authentication but do not distinguish administrative roles; see [AUTHORIZATION.md](AUTHORIZATION.md). Not every possible database integrity failure is translated to a documented HTTP error.

## Health and root

- `GET /` → `{"message": "Personal Jira API is running"}`.
- `GET /api/v1/health` → status/application object. It does not check database availability.

For exact validation bounds and response fields, follow the corresponding schema in `backend/app/schemas/` and handler in `backend/app/api/v1/`. Frontend calls are wrapped in `frontend/src/api/`.
