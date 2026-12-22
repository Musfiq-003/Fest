@echo off
setlocal

title Dr. M I Patwari National Fest 2027 - Launcher
cd /d "%~dp0"

echo ==================================================
echo  Dr. M I Patwari National Fest - 2027
echo  Starting Django Backend + React Frontend...
echo ==================================================
echo.

if not exist "backend\manage.py" (
    echo [ERROR] backend\manage.py not found in "%~dp0"
    pause
    exit /b 1
)

if not exist "frontend\package.json" (
    echo [ERROR] frontend\package.json not found in "%~dp0"
    pause
    exit /b 1
)

where python >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Python is not installed or not on PATH.
    pause
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js / npm is not installed or not on PATH.
    pause
    exit /b 1
)

if not exist "frontend\node_modules" (
    echo [SETUP] Installing frontend dependencies...
    pushd "%~dp0frontend"
    call npm install
    popd
)

echo [1/2] Launching Django backend on http://127.0.0.1:8000/ ...
start "Fest Backend (Django :8000)" /D "%~dp0backend" cmd /k "python manage.py runserver 127.0.0.1:8000"

echo [2/2] Launching React frontend on http://127.0.0.1:5173/ ...
start "Fest Frontend (React :5173)" /D "%~dp0frontend" cmd /k "npm run dev"

echo.
echo Waiting for servers to initialize...
timeout /t 4 /nobreak >nul

echo Opening http://127.0.0.1:5173/ in your browser...
start "" "http://127.0.0.1:5173/"

echo.
echo Both servers have been started in separate windows.
echo Close those two server windows when you want to stop the project.
timeout /t 3 /nobreak >nul
endlocal
