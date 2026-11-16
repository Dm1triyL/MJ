from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import engine
from app.models.comment import Comment
from app.models.issue import Issue
from app.models.user import User
from app.schemas.comment import (
    CommentCreate,
    CommentRead,
    CommentUpdate,
)


router = APIRouter(
    prefix="/comments",
    tags=["Comments"],
)


def get_db():
    with Session(engine) as session:
        yield session


@router.post(
    "/issues/{issue_id}/",
    response_model=CommentRead,
    status_code=201,
)
def create_comment(
    issue_id: int,
    comment_data: CommentCreate,
    db: Session = Depends(get_db),
):
    # Проверяем существование задачи
    issue = db.get(Issue, issue_id)

    if issue is None:
        raise HTTPException(
            status_code=404,
            detail="Issue not found",
        )

    # Проверяем существование автора
    author = db.get(User, comment_data.author_id)

    if author is None:
        raise HTTPException(
            status_code=404,
            detail="Author not found",
        )

    new_comment = Comment(
        issue_id=issue_id,
        author_id=comment_data.author_id,
        body=comment_data.body,
    )

    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)

    return new_comment


@router.get(
    "/issues/{issue_id}/",
    response_model=list[CommentRead],
)
def get_comments(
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

    comments = (
        db.query(Comment)
        .filter(Comment.issue_id == issue_id)
        .order_by(Comment.created_at)
        .all()
    )

    return comments


@router.patch(
    "/{comment_id}",
    response_model=CommentRead,
)
def update_comment(
    comment_id: int,
    comment_data: CommentUpdate,
    db: Session = Depends(get_db),
):
    comment = db.get(Comment, comment_id)

    if comment is None:
        raise HTTPException(
            status_code=404,
            detail="Comment not found",
        )

    comment.body = comment_data.body

    db.commit()
    db.refresh(comment)

    return comment


@router.delete(
    "/{comment_id}",
    status_code=204,
)
def delete_comment(
    comment_id: int,
    db: Session = Depends(get_db),
):
    comment = db.get(Comment, comment_id)

    if comment is None:
        raise HTTPException(
            status_code=404,
            detail="Comment not found",
        )

    db.delete(comment)
    db.commit()

    return None