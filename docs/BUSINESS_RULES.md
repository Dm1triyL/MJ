# Business Rules

Only rules enforced by current schemas, route handlers or database constraints are listed. Relevant implementations are in `backend/app/api/v1/`, `backend/app/schemas/` and `backend/app/models/`.

## Projects and issues

- A project key is unique; project status is one of `active`, `on_hold`, `completed`, `archived`.
- Issue numbers are allocated per project using `projects.next_issue_number`; `(project_id, number)` is unique and number must be positive.
- Issue type values: `Epic`, `Story`, `Task`, `Bug`, `Sub-task`. Allowed parent → child types are Epic → Story/Task, Story → Sub-task, Task → Sub-task, Bug → Sub-task. Sub-task cannot parent children. Parent must exist in the same project, cannot be self, and updates check for cycles.
- Issue status values: `Backlog`, `To Do`, `In Progress`, `Review`, `Done`; priority is nullable and otherwise one of `Lowest`, `Low`, `Medium`, `High`, `Highest`. Story points are nullable/nonnegative.
- A selected sprint must belong to the same project as its issue. Assigned user must exist and be active. Reporter must exist; the API accepts an optional reporter ID, defaulting to current user when omitted.
- `sprint_id` cannot be explicitly nulled by issue PATCH. The API's error text says deleting the sprint returns issues to backlog, while the actual FK action sets their sprint to null; status is not changed automatically.
- Issue create and field changes write `issue_history`; unchanged values are skipped. Issue deletion cascades to children, comments and history through FKs.

## Sprints

- Status is `Planned`, `Active` or `Completed`; create always starts `Planned`.
- End date must not precede start date.
- A PostgreSQL partial unique index allows at most one `Active` sprint in a project. No automatic date-based transition or sprint completion workflow was found.
- Deleting a project cascades to its sprints; deleting a sprint sets linked issue sprint IDs to null.

## Comments and users

- Comments require a non-empty body at the API schema. Creation associates the authenticated user as author.
- Username and email are unique. Registration and user creation activate accounts and enforce minimum password length 6 at the request schema.
- User deletion is restricted to inactive accounts; users who reported issues cannot be deleted. Other FK references may also prevent deletion (translated to 409).
- An account cannot deactivate itself through user-management PATCH.

## Analytics

- Overdue means `due_date < date.today()` and status not `Done`; completion percentage is done issues divided by total issues, rounded to two decimals (0 when there are no issues).
- Story point totals treat null points as zero; completed points count only `Done` issues.

## Not enforced / unknown

- Status transition rules, permissions by role, project ownership, issue hierarchy depth limits, sprint date semantics, and automatic workflow behavior are not implemented or were not found.
- See [AUTHORIZATION.md](AUTHORIZATION.md) for the important distinction between authentication and resource-level authorization.
