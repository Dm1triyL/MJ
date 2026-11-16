from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


ProjectStatus = Literal[
    "active",
    "on_hold",
    "completed",
    "archived",
]


class ProjectCreate(BaseModel):
    name: str = Field(max_length=120)
    key: str = Field(max_length=10)
    description: str | None = None
    status: ProjectStatus = "active"


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=120)
    description: str | None = None
    status: ProjectStatus | None = None


class ProjectRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    key: str
    description: str | None
    status: ProjectStatus
    created_at: datetime
    updated_at: datetime