@echo off
title SmartCare AI - Frontend (Vite + React)
echo ===================================================
echo   SmartCare AI - Web Dashboard
echo   Calm Editorial Yonobi-Inspired Interface
echo ===================================================
cd /d "%~dp0frontend"

if not exist "node_modules" (
    echo [INFO] Installing frontend dependencies...
    npm install
)

echo Starting Vite development server...
echo Local UI will be accessible at: http://localhost:5173
echo Press Ctrl+C to terminate.
echo.
npm run dev
