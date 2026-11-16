
from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.security import get_current_user
from app.models.issue import Issue


router = APIRouter(
    prefix="/analytics",
    tags=["Analytics"],
    dependencies=[Depends(get_current_user)],
)


def get_db():
    with Session(engine) as db:
        yield db


@router.get("/overview")
def get_analytics_overview(
    project_id: int | None = None,
    assignee_id: int | None = None,
    db: Session = Depends(get_db),
):
    filters = []

    if project_id is not None:
        filters.append(Issue.project_id == project_id)

    if assignee_id is not None:
        filters.append(Issue.assignee_id == assignee_id)

    # Общие показатели
    summary_query = select(
        func.count(Issue.id).label("total_issues"),

        func.sum(
            case((Issue.status == "Done", 1), else_=0)
        ).label("completed_issues"),

        func.sum(
            case((Issue.status == "In Progress", 1), else_=0)
        ).label("in_progress_issues"),

        func.sum(
            case(
                (
                    (Issue.due_date < date.today())
                    & (Issue.status != "Done"),
                    1,
                ),
                else_=0,
            )
        ).label("overdue_issues"),

        func.coalesce(
            func.sum(Issue.story_points), 0
        ).label("total_story_points"),

        func.coalesce(
            func.sum(
                case(
                    (
                        Issue.status == "Done",
                        func.coalesce(Issue.story_points, 0),
                    ),
                    else_=0,
                )
            ),
            0,
        ).label("completed_story_points"),
    ).where(*filters)

    summary = db.execute(summary_query).one()

    total_issues = summary.total_issues or 0
    completed_issues = summary.completed_issues or 0

    completion_percentage = (
        round(completed_issues / total_issues * 100, 2)
        if total_issues > 0
        else 0
    )

    # Распределение по статусам
    status_query = (
        select(
            Issue.status,
            func.count(Issue.id).label("count"),
        )
        .where(*filters)
        .group_by(Issue.status)
        .order_by(Issue.status)
    )

    by_status = [
        {"status": row.status, "count": row.count}
        for row in db.execute(status_query)
    ]

    # Распределение по приоритетам
    priority_label = func.coalesce(
        Issue.priority, "Unspecified"
    )

    priority_query = (
        select(
            priority_label.label("priority"),
            func.count(Issue.id).label("count"),
        )
        .where(*filters)
        .group_by(priority_label)
        .order_by(priority_label)
    )

    by_priority = [
        {"priority": row.priority, "count": row.count}
        for row in db.execute(priority_query)
    ]

    # Распределение по типам задач
    type_query = (
        select(
            Issue.issue_type,
            func.count(Issue.id).label("count"),
        )
        .where(*filters)
        .group_by(Issue.issue_type)
        .order_by(Issue.issue_type)
    )

    by_type = [
        {"issue_type": row.issue_type, "count": row.count}
        for row in db.execute(type_query)
    ]

    return {
        "summary": {
            "total_issues": total_issues,
            "completed_issues": completed_issues,
            "in_progress_issues": summary.in_progress_issues or 0,
            "overdue_issues": summary.overdue_issues or 0,
            "completion_percentage": completion_percentage,
            "total_story_points": summary.total_story_points,
            "completed_story_points": summary.completed_story_points,
        },
        "by_status": by_status,
        "by_priority": by_priority,
        "by_type": by_type,
    }
