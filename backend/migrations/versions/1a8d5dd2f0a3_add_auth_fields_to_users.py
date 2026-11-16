"""add auth fields to users

Revision ID: 1a8d5dd2f0a3
Revises: fd37e40b1de4
Create Date: 2026-11-16 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "1a8d5dd2f0a3"
down_revision: Union[str, Sequence[str], None] = "fd37e40b1de4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("email", sa.String(length=255), nullable=True))
    op.add_column("users", sa.Column("password_hash", sa.String(length=255), nullable=True))
    op.add_column("users", sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False))

    op.execute(
        sa.text(
            "UPDATE users SET email = username || '@personal-jira.local', password_hash = '$2b$12$PWJ8wTNdCoAEiRkxNX5sD.I7Egsv95hhK5tCrp2H9zPyrjNe5376S' WHERE email IS NULL OR password_hash IS NULL"
        )
    )

    op.alter_column("users", "email", existing_type=sa.String(length=255), nullable=False)
    op.alter_column("users", "password_hash", existing_type=sa.String(length=255), nullable=False)
    op.create_index(op.f("ix_users_email"), "users", ["email"], unique=True)


def downgrade() -> None:
    op.drop_index(op.f("ix_users_email"), table_name="users")
    op.drop_column("users", "is_active")
    op.drop_column("users", "password_hash")
    op.drop_column("users", "email")
