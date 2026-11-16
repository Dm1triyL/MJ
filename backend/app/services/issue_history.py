from sqlalchemy.orm import Session

from app.models.issue_history import IssueHistory


def add_issue_history(
    db: Session,
    issue_id: int,
    action: str,
    field_name: str | None = None,
    old_value=None,
    new_value=None,
    actor_id: int | None = None,
):
    history_entry = IssueHistory(
        issue_id=issue_id,
        actor_id=actor_id,
        action=action,
        field_name=field_name,
        old_value=str(old_value) if old_value is not None else None,
        new_value=str(new_value) if new_value is not None else None,
    )

    db.add(history_entry)