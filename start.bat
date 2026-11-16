
@echo off
chcp 65001 > nul
title Personal Jira Launcher

cd /d "%~dp0"

echo =====================================
echo       PERSONAL JIRA - START
echo =====================================

echo.
echo [1/3] Starting PostgreSQL...

docker compose up -d --wait db

if errorlevel 1 (
    echo ERROR: Could not start PostgreSQL.
    pause
    exit /b 1
)

echo.
echo [2/3] Starting Backend...

start "Personal Jira Backend" cmd /k "cd /d "%~dp0backend" && .venv\Scripts\activate.bat && python -m uvicorn app.main:app --reload"

echo.
echo [3/3] Starting Frontend...

start "Personal Jira Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev -- --host 127.0.0.1 --port 5174 --strictPort"

echo.
echo Waiting for application to start...
timeout /t 5 /nobreak > nul

start "" "http://localhost:5174"

echo.
echo Personal Jira launch commands completed.
