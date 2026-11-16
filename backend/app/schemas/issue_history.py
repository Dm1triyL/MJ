from datetime import datetime

from pydantic import BaseModel, ConfigDict


class IssueHistoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    issue_id: int
    actor_id: int | None
    action: str
    field_name: str | None
    old_value: str | None
    new_value: str | None
    created_at: datetime