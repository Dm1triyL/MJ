from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.security import get_current_user, get_password_hash
from app.models.issue import Issue
from app.models.user import User
from app.schemas.user import (
    UserCreate,
    UserManagementUpdate,
    UserRead,
)

router = APIRouter(prefix="/users", tags=["Users"])


def get_db():
    with Session(engine) as session:
        yield session


@router.get("", response_model=list[UserRead])
def list_users(
    active_only: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(User)
    if active_only:
        query = query.filter(User.is_active.is_(True))
    return query.order_by(User.username).all()


@router.post("", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    if db.query(User).filter(User.username == user_data.username).first():
        raise HTTPException(status_code=409, detail="Username already exists")
    if db.query(User).filter(User.email == user_data.email).first():
        raise HTTPException(status_code=409, detail="Email already exists")

    user = User(
        username=user_data.username,
        email=user_data.email,
        full_name=user_data.full_name,
        password_hash=get_password_hash(user_data.password),
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.get("/{user_id}", response_model=UserRead)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.patch("/{user_id}", response_model=UserRead)
def update_user(
    user_id: int,
    user_data: UserManagementUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    update_data = user_data.model_dump(exclude_unset=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields provided for update")

    if update_data.get("is_active") is False and user.id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot deactivate your own account")

    if "username" in update_data and update_data["username"] is not None:
        existing = db.query(User).filter(
            User.username == update_data["username"],
            User.id != user.id,
        ).first()
        if existing is not None:
            raise HTTPException(status_code=409, detail="Username already exists")

    if "email" in update_data and update_data["email"] is not None:
        existing = db.query(User).filter(
            User.email == update_data["email"],
            User.id != user.id,
        ).first()
        if existing is not None:
            raise HTTPException(status_code=409, detail="Email already exists")

    if "password" in update_data and update_data["password"] is not None:
        from app.core.security import get_password_hash

        user.password_hash = get_password_hash(update_data["password"])
        update_data.pop("password")

    for field, value in update_data.items():
        setattr(user, field, value)

    db.commit()
    db.refresh(user)
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if user.is_active:
        raise HTTPException(
            status_code=400,
            detail="Only inactive users can be deleted",
        )

    if db.query(Issue.id).filter(Issue.reporter_id == user_id).first() is not None:
        raise HTTPException(
            status_code=409,
            detail="User cannot be deleted because they reported issues",
        )

    db.delete(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="User is referenced by other records and cannot be deleted",
        ) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)
