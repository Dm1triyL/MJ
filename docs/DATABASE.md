# Database

PostgreSQL 16 is the configured database. SQLAlchemy models are in `backend/app/models/`; migration history is in `backend/migrations/versions/`. Integer primary keys are used throughout. Timestamps use timezone-aware `DateTime` with server `now()` defaults; `updated_at` model columns also use SQLAlchemy `onupdate`.

## Main entities

| Table | Purpose and key fields | Relationships and integrity |
| --- | --- | --- |
| `users` | `id`; unique required `username` (80), `email` (255); `full_name` (120), `password_hash` (255), `is_active` (true by default), `created_at`. | No role field. Unique constraints on username and email (email unique index is created by migration). |
| `projects` | `id`; required `name` (120), unique/indexed `key` (10), `next_issue_number` (starts at 1), optional description, status (default `active`), created/updated timestamps. | Status check: `active`, `on_hold`, `completed`, `archived`. |
| `issues` | `id`, project-scoped positive `number`, optional `parent_id`; type, summary, optional description/acceptance criteria, status, optional priority/story points/sprint/assignee/due date, required reporter, timestamps. | Unique `(project_id, number)`. Project FK cascades delete; parent FK cascades; sprint FK sets null; assignee FK sets null; reporter FK has no declared delete action. |
| `sprints` | `id`, project, name, optional goal, required start/end dates, status default `Planned`, timestamps. | Project FK cascades. Date check `end_date >= start_date`; PostgreSQL partial unique index allows at most one `Active` sprint per project. |
| `comments` | `id`, issue, author, required body, created/updated timestamps. | Issue and author FKs cascade delete; index on `issue_id`. |
| `issue_history` | `id`, issue, optional actor, required action, optional field name and old/new string values, created timestamp. | Issue FK cascades; actor FK sets null; index on `issue_id`. No DB check constraint for `action`. |

Issue type check/schema values: `Epic`, `Story`, `Task`, `Bug`, `Sub-task`. Status values: `Backlog`, `To Do`, `In Progress`, `Review`, `Done`. Priority values: `Lowest`, `Low`, `Medium`, `High`, `Highest`, or null. Story points are nullable and nonnegative. These are strings guarded by checks/literals, not database enum types.

## Migration and model caveats

- `projects.next_issue_number` is introduced by the second migration, after the initial projects table.
- The user auth migration adds email and password hash as nullable, fills existing rows, then makes them non-null; it creates a unique email index.
- The ORM declares `Issue.sprint_id` at table definition time; a later migration adds its FK after creating `sprints`.
- `IssueHistory.action` is an unconstrained string in the database; currently observed writes use `created` and `updated`.
- `ProjectRead` does not expose `next_issue_number`; issue numbers are generated from it in the issue route. Avoid treating the counter as a public API field.

When changing schema, update the ORM model and create/review a migration; do not rely on `create_all` (none was found). Confirm migration behavior against the actual database before deployment.
