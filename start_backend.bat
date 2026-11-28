@echo off
title SmartCare AI - Backend (FastAPI)
echo ===================================================
echo   SmartCare AI - Backend Service
echo   Local Educational Health Monitoring Prototype
echo ===================================================
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo [ERROR] Virtual environment .venv not found.
    echo Run: python -m venv .venv
    echo Then: .\.venv\Scripts\pip install -r requirements.txt
    pause
    exit /b 1
)

echo Starting FastAPI server at http://localhost:8000
echo Swagger UI docs available at: http://localhost:8000/docs
echo Press Ctrl+C to terminate.
echo.
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
