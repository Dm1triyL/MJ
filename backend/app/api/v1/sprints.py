from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.core.database import engine
from app.core.security import get_current_user
from app.models.project import Project
from app.models.sprint import Sprint
from app.schemas.sprint import SprintCreate, SprintRead, SprintUpdate


router = APIRouter(
    prefix="/sprints",
    tags=["Sprints"],
    dependencies=[Depends(get_current_user)],
)


def get_db():
    with Session(engine) as session:
        yield session


@router.post(
    "/",
    response_model=SprintRead,
    status_code=status.HTTP_201_CREATED,
)
def create_sprint(
    sprint_data: SprintCreate,
    db: Session = Depends(get_db),
):
    # Проверяем существование проекта
    project = db.get(Project, sprint_data.project_id)

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )

    # Создаём спринт
    sprint = Sprint(
        project_id=sprint_data.project_id,
        name=sprint_data.name,
        goal=sprint_data.goal,
        start_date=sprint_data.start_date,
        end_date=sprint_data.end_date,
    )

    db.add(sprint)
    db.commit()
    db.refresh(sprint)

    return sprint
@router.get(
    "/",
    response_model=list[SprintRead],
)
def get_sprints(
    project_id: int = Query(..., gt=0),
    db: Session = Depends(get_db),
):
    project = db.get(Project, project_id)

    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )

    statement = (
        select(Sprint)
        .where(Sprint.project_id == project_id)
        .order_by(Sprint.start_date, Sprint.id)
    )

    return db.scalars(statement).all()


@router.get(
    "/{sprint_id}",
    response_model=SprintRead,
)
def get_sprint(
    sprint_id: int,
    db: Session = Depends(get_db),
):
    sprint = db.get(Sprint, sprint_id)

    if sprint is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sprint not found",
        )

    return sprint


@router.patch(
    "/{sprint_id}",
    response_model=SprintRead,
)
def update_sprint(
    sprint_id: int,
    sprint_data: SprintUpdate,
    db: Session = Depends(get_db),
):
    sprint = db.get(Sprint, sprint_id)

    if sprint is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sprint not found",
        )

    update_data = sprint_data.model_dump(exclude_unset=True)

    # Проверяем, что обязательные поля не переданы как null
    required_fields = {"name", "start_date", "end_date", "status"}

    for field in required_fields:
        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null",
            )

    # Проверяем даты с учётом уже сохранённых значений
    new_start_date = update_data.get("start_date", sprint.start_date)
    new_end_date = update_data.get("end_date", sprint.end_date)

    if new_end_date < new_start_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="End date cannot be earlier than start date",
        )

    for field, value in update_data.items():
        setattr(sprint, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot update sprint because it conflicts with existing data",
        )

    db.refresh(sprint)

    return sprint


@router.delete(
    "/{sprint_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_sprint(
    sprint_id: int,
    db: Session = Depends(get_db),
):
    sprint = db.get(Sprint, sprint_id)

    if sprint is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sprint not found",
        )

    db.delete(sprint)
    db.commit()