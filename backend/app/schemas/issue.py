from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


IssueType = Literal[
    "Epic",
    "Story",
    "Task",
    "Bug",
    "Sub-task",
]

IssueStatus = Literal[
    "Backlog",
    "To Do",
    "In Progress",
    "Review",
    "Done",
]

IssuePriority = Literal[
    "Lowest",
    "Low",
    "Medium",
    "High",
    "Highest",
]


class IssueCreate(BaseModel):
    project_id: int
    parent_id: int | None = None

    issue_type: IssueType = "Task"

    summary: str = Field(min_length=1, max_length=255)
    description: str | None = None
    acceptance_criteria: str | None = None

    status: IssueStatus = "To Do"
    priority: IssuePriority | None = None

    story_points: int | None = Field(default=None, ge=0)
    sprint_id: int | None = None

    assignee_id: int | None = None
    reporter_id: int | None = None

    due_date: date | None = None


class IssueRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    number: int
    parent_id: int | None

    issue_type: IssueType

    summary: str
    description: str | None
    acceptance_criteria: str | None

    status: IssueStatus
    priority: IssuePriority | None

    story_points: int | None
    sprint_id: int | None

    assignee_id: int | None
    reporter_id: int

    due_date: date | None

    created_at: datetime
    updated_at: datetime


class IssueUpdate(BaseModel):
    parent_id: int | None = None
    issue_type: IssueType | None = None
    summary: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    acceptance_criteria: str | None = None
    status: IssueStatus | None = None
    priority: IssuePriority | None = None
    story_points: int | None = Field(default=None, ge=0)
    sprint_id: int | None = None
    assignee_id: int | None = None
    due_date: date | None = None