from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.security import get_current_user
from app.models.issue import Issue
from app.models.project import Project
from app.models.user import User
from app.models.sprint import Sprint
from app.schemas.issue import IssueCreate, IssueRead, IssueUpdate
from app.services.issue_history import add_issue_history
from app.models.issue_history import IssueHistory
from app.schemas.issue_history import IssueHistoryRead


router = APIRouter(
    prefix="/issues",
    tags=["Issues"],
    dependencies=[Depends(get_current_user)],
)


def get_db():
    with Session(engine) as session:
        yield session


ALLOWED_CHILD_TYPES = {
    "Epic": {"Story", "Task"},
    "Story": {"Sub-task"},
    "Task": {"Sub-task"},
    "Bug": {"Sub-task"},
    "Sub-task": set(),
}


def validate_parent_relationship(
    db: Session,
    project_id: int,
    child_type: str,
    parent_id: int | None,
    issue_id: int | None = None,
):
    # Если родитель не указан, проверка не нужна
    if parent_id is None:
        return

    # Задача не может быть родителем самой себя
    if issue_id is not None and parent_id == issue_id:
        raise HTTPException(
            status_code=400,
            detail="An issue cannot be its own parent",
        )

    parent = db.get(Issue, parent_id)

    if parent is None or parent.project_id != project_id:
        raise HTTPException(
            status_code=404,
            detail="Parent issue not found in this project",
        )

    # Проверяем допустимость типа дочерней задачи
    allowed_types = ALLOWED_CHILD_TYPES[parent.issue_type]

    if child_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=(
                f"{parent.issue_type} cannot have "
                f"{child_type} as a child"
            ),
        )

    # Проверяем, что в цепочке родителей нет циклической ссылки
    current_parent_id = parent.parent_id

    while current_parent_id is not None:
        if current_parent_id == issue_id:
            raise HTTPException(
                status_code=400,
                detail="Circular parent relationship is not allowed",
            )

        current_parent = db.get(Issue, current_parent_id)

        if current_parent is None:
            break

        current_parent_id = current_parent.parent_id


def validate_sprint_relationship(
    db: Session,
    project_id: int,
    sprint_id: int | None,
):
    if sprint_id is None:
        return

    sprint = db.get(Sprint, sprint_id)

    if sprint is None or sprint.project_id != project_id:
        raise HTTPException(
            status_code=400,
            detail="Sprint not found in this project",
        )


def generate_issue_number(
    db: Session,
    project_id: int,
) -> int:
    statement = (
        update(Project)
        .where(Project.id == project_id)
        .values(
            next_issue_number=Project.next_issue_number + 1
        )
        .returning(Project.next_issue_number - 1)
    )

    result = db.execute(statement).scalar_one_or_none()

    if result is None:
        raise ValueError("Project not found")

    return result


@router.post("/", response_model=IssueRead, status_code=201)
def create_issue(
    issue_data: IssueCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = db.get(Project, issue_data.project_id)

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found",
        )

    reporter_id = issue_data.reporter_id or current_user.id
    reporter = db.get(User, reporter_id)

    if reporter is None:
        raise HTTPException(
            status_code=404,
            detail="Reporter not found",
        )

    validate_sprint_relationship(
        db=db,
        project_id=issue_data.project_id,
        sprint_id=issue_data.sprint_id,
    )

    if issue_data.assignee_id is not None:
        assignee = db.get(User, issue_data.assignee_id)

        if assignee is None:
            raise HTTPException(
                status_code=404,
                detail="Assignee not found",
            )
        if not assignee.is_active:
            raise HTTPException(status_code=400, detail="Assignee is inactive")

    validate_parent_relationship(
        db=db,
        project_id=issue_data.project_id,
        child_type=issue_data.issue_type,
        parent_id=issue_data.parent_id,
    )

    try:
        issue_number = generate_issue_number(
            db,
            issue_data.project_id,
        )

        payload = issue_data.model_dump(exclude={"reporter_id"})
        new_issue = Issue(
            **payload,
            reporter_id=reporter_id,
            number=issue_number,
        )

        db.add(new_issue)
        db.flush()
        add_issue_history(
            db=db,
            issue_id=new_issue.id,
            action="created",
            new_value=new_issue.summary,
            actor_id=current_user.id,
        )
        db.commit()
        db.refresh(new_issue)

    except Exception:
        db.rollback()
        raise

    return new_issue


@router.get("/search", response_model=list[IssueRead])
def search_issues(
    project_id: int | None = None,
    status: str | None = None,
    priority: str | None = None,
    issue_type: str | None = None,
    assignee_id: int | None = None,
    reporter_id: int | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Issue)

    if project_id is not None:
        project = db.get(Project, project_id)

        if project is None:
            raise HTTPException(
                status_code=404,
                detail="Project not found",
            )

        query = query.filter(Issue.project_id == project_id)

    if assignee_id is not None:
        query = query.filter(Issue.assignee_id == assignee_id)

    if reporter_id is not None:
        query = query.filter(Issue.reporter_id == reporter_id)

    if status is not None:
        query = query.filter(Issue.status == status)

    if priority is not None:
        query = query.filter(Issue.priority == priority)

    if issue_type is not None:
        query = query.filter(Issue.issue_type == issue_type)

    return query.order_by(
        Issue.project_id,
        Issue.number,
    ).all()


@router.get("/", response_model=list[IssueRead])
def get_issues(
    project_id: int | None = None,
    assignee_id: int | None = None,
    db: Session = Depends(get_db),
):
    if project_id is not None:
        project = db.get(Project, project_id)

        if project is None:
            raise HTTPException(
                status_code=404,
                detail="Project not found",
            )

    query = db.query(Issue)

    if project_id is not None:
        query = query.filter(Issue.project_id == project_id)

    if assignee_id is not None:
        query = query.filter(Issue.assignee_id == assignee_id)

    return query.order_by(Issue.number).all()

@router.get("/{issue_id}", response_model=IssueRead)
def get_issue(
    issue_id: int,
    db: Session = Depends(get_db),
):
    issue = db.get(Issue, issue_id)

    if issue is None:
        raise HTTPException(
            status_code=404,
            detail="Issue not found",
        )

    return issue


@router.get(
    "/{issue_id}/history/",
    response_model=list[IssueHistoryRead],
)
def get_issue_history(
    issue_id: int,
    db: Session = Depends(get_db),
):
    # Проверяем существование задачи
    issue = db.get(Issue, issue_id)

    if issue is None:
        raise HTTPException(
            status_code=404,
            detail="Issue not found",
        )

    history = (
        db.query(IssueHistory)
        .filter(IssueHistory.issue_id == issue_id)
        .order_by(
            IssueHistory.created_at.desc(),
            IssueHistory.id.desc(),
        )
        .all()
    )

    return history



@router.patch("/{issue_id}", response_model=IssueRead)
def update_issue(
    issue_id: int,
    issue_data: IssueUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    issue = db.get(Issue, issue_id)

    if issue is None:
        raise HTTPException(
            status_code=404,
            detail="Issue not found",
        )

    update_data = issue_data.model_dump(exclude_unset=True)

    # Проверяем, что обязательные поля не переданы как null
    non_nullable_fields = {"issue_type", "summary", "status"}

    for field in non_nullable_fields:
        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=400,
                detail=f"{field} cannot be null",
            )

    # Проверяем, что задачу не пытаются вручную убрать из спринта
    if "sprint_id" in update_data and update_data["sprint_id"] is None:
        raise HTTPException(
            status_code=400,
            detail="sprint_id cannot be null. Delete the sprint to return issues to backlog.",
        )

    # Проверяем родительскую задачу
    new_parent_id = update_data.get("parent_id", issue.parent_id)
    new_issue_type = update_data.get("issue_type", issue.issue_type)

    validate_parent_relationship(
        db=db,
        project_id=issue.project_id,
        child_type=new_issue_type,
        parent_id=new_parent_id,
        issue_id=issue.id,
    )

    # Проверяем принадлежность спринта проекту
    if "sprint_id" in update_data:
        validate_sprint_relationship(
            db=db,
            project_id=issue.project_id,
            sprint_id=update_data["sprint_id"],
        )

    # Проверяем существующие дочерние задачи
    if "issue_type" in update_data:
        children = (
            db.query(Issue)
            .filter(Issue.parent_id == issue.id)
            .all()
        )

        allowed_child_types = ALLOWED_CHILD_TYPES[new_issue_type]

        for child in children:
            if child.issue_type not in allowed_child_types:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Cannot change issue type to {new_issue_type}: "
                        f"existing child {child.id} has type {child.issue_type}"
                    ),
                )

    # Проверяем исполнителя
    if "assignee_id" in update_data and update_data["assignee_id"] is not None:
        assignee = db.get(User, update_data["assignee_id"])

        if assignee is None:
            raise HTTPException(
                status_code=404,
                detail="Assignee not found",
            )
        if not assignee.is_active:
            raise HTTPException(status_code=400, detail="Assignee is inactive")

    try:
        # Сохраняем историю и применяем каждое изменение
        for field, new_value in update_data.items():
            old_value = getattr(issue, field)

            if old_value == new_value:
                continue

            add_issue_history(
                db=db,
                issue_id=issue.id,
                action="updated",
                field_name=field,
                old_value=old_value,
                new_value=new_value,
                actor_id=current_user.id,
            )

            setattr(issue, field, new_value)

        db.commit()
        db.refresh(issue)

    except Exception:
        db.rollback()
        raise

    return issue



@router.delete("/{issue_id}", status_code=204)
def delete_issue(
    issue_id: int,
    db: Session = Depends(get_db),
):
    issue = db.get(Issue, issue_id)

    if issue is None:
        raise HTTPException(
            status_code=404,
            detail="Issue not found",
        )

    db.delete(issue)
    db.commit()

    return None