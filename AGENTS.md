# AGENTS.md — Project Instructions

Personal Jira is a local project- and issue-tracking application: a React/TypeScript frontend, FastAPI backend, and PostgreSQL database.

## Context before work

1. Read this file, then [docs/INDEX.md](docs/INDEX.md).
2. Read only the documentation selected by the task map.
3. Treat the implementation, migrations, configuration and tests as authoritative. If documentation is stale or incomplete, inspect the relevant code and correct the documentation.
4. Follow source links in the docs rather than loading the repository broadly. Unknown behavior is not a feature; report it as `Unknown` or `Not implemented`.

## Change safely

- Keep changes scoped to the requested behavior. Do not silently change database schema, API contracts, access rules or core behavior.
- Preserve existing patterns and types. Handle errors explicitly; avoid success-shaped fallbacks and broad silent catches.
- Do not add secrets or expose values from `.env`. The checked-in `.env.example` contains placeholders.
- Backend commands belong in `backend/`; use `backend/.venv/Scripts/python.exe` on Windows. Frontend npm commands belong in `frontend/`.
- Run the smallest relevant existing build, lint or test check. Do not claim checks passed unless they ran successfully. No project test suite has been confirmed; see [docs/DEVELOPMENT_STATUS.md](docs/DEVELOPMENT_STATUS.md).

## Documentation

- Documentation is compact working memory, not a source-code encyclopedia. Prefer navigational links and verified constraints to exhaustive inventories.
- Update only the relevant docs when behavior, architecture, schema, API or business rules change. Update [docs/INDEX.md](docs/INDEX.md) for document-map changes.
- Add only confirmed, approved decisions to [docs/DECISIONS.md](docs/DECISIONS.md); do not infer decisions from technology choices.
- Mark gaps and uncertainty explicitly. Do not document planned behavior as implemented.

## Scope limits

- Do not modify unrelated files or revert other contributors' changes.
- For significant architectural or security-rule changes, explain impact and obtain approval first.
- In the completion report, state changed files, checks actually run, documentation changes and unresolved questions.
