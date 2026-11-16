
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import URL


# Определяем корень проекта
PROJECT_ROOT = Path(__file__).resolve().parents[3]

# Загружаем переменные из .env
load_dotenv(PROJECT_ROOT / ".env")


# Формируем адрес подключения к PostgreSQL
DATABASE_URL = URL.create(
    drivername="postgresql+psycopg",
    username=os.getenv("POSTGRES_USER"),
    password=os.getenv("POSTGRES_PASSWORD"),
    host="localhost",
    port=5432,
    database=os.getenv("POSTGRES_DB"),
)
