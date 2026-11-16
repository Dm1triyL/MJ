
from sqlalchemy import create_engine

from app.core.config import DATABASE_URL


# Создаём движок подключения к PostgreSQL
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
)
