from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Issue(Base):
    __tablename__ = "issues"

    __table_args__ = (
        UniqueConstraint(
            "project_id",
            "number",
            name="uq_issues_project_number",
        ),
        CheckConstraint(
            "issue_type IN ('Epic', 'Story', 'Task', 'Bug', 'Sub-task')",
            name="ck_issues_issue_type",
        ),
        CheckConstraint(
            "status IN ('Backlog', 'To Do', 'In Progress', 'Review', 'Done')",
            name="ck_issues_status",
        ),
        CheckConstraint(
            "priority IS NULL OR priority IN ('Lowest', 'Low', 'Medium', 'High', 'Highest')",
            name="ck_issues_priority",
        ),
        CheckConstraint(
            "story_points IS NULL OR story_points >= 0",
            name="ck_issues_story_points",
        ),
        CheckConstraint(
            "number > 0",
            name="ck_issues_number",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    project_id: Mapped[int] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    number: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    parent_id: Mapped[int | None] = mapped_column(
        ForeignKey("issues.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )

    issue_type: Mapped[str] = mapped_column(
        String(20),
        default="Task",
        server_default="Task",
        nullable=False,
    )

    summary: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    acceptance_criteria: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="To Do",
        server_default="To Do",
        nullable=False,
    )

    priority: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True,
    )

    story_points: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    sprint_id: Mapped[int | None] = mapped_column(
         ForeignKey(
         "sprints.id",
         name="fk_issues_sprint_id_sprints",
            ondelete="SET NULL",
         ),
        nullable=True,
    )

    assignee_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    reporter_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
    )

    due_date: Mapped[Date | None] = mapped_column(
        Date,
        nullable=True,
    )

    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )