@echo off
title MangaRed - Pure JS
cd /d "%~dp0"

:: Kill any leftover python http.server processes
powershell -Command "Get-Process -Name python -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -match 'http\.server' } | Stop-Process -Force -ErrorAction SilentlyContinue" 2>nul

set PORT=%1
if "%PORT%"=="" set PORT=8000

echo =============================================
echo   MangaRed - Pure JavaScript Edition
echo =============================================
echo.
echo   Site:  http://localhost:%PORT%
echo   Dir:   %CD%
echo   Ports: pass as argument, e.g.: %~nx0 3000
echo.
echo   Press Ctrl+C to stop
echo =============================================
echo.

where python >nul 2>nul
if %errorlevel% neq 0 goto no_python

python --version 2>&1 | findstr "3\." >nul
if %errorlevel% neq 0 (
    echo Python 3 required. Installed:
    python --version
    pause
    exit /b 1
)

python -m http.server %PORT% --bind 127.0.0.1
if %errorlevel% neq 0 (
    echo.
    echo Port %PORT% is busy or cannot be used.
    echo Try: %~nx0 3000
    echo.
    pause
)
exit /b 0

:no_python
where npx >nul 2>nul
if %errorlevel% equ 0 (
    npx serve . -l %PORT% --cors
    exit /b 0
)
echo Python 3 or Node.js is required.
echo Install one, or use: npm install -g serve
pause
