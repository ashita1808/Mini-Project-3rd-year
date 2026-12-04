@echo off
setlocal
set "ROOT=%~dp0"

if not exist "%ROOT%backend\.venv\Scripts\python.exe" (
    where py >nul 2>nul
    if errorlevel 1 (
        where python >nul 2>nul
        if errorlevel 1 (
            echo Python 3 is required. Install Python and try again.
            pause
            exit /b 1
        )
        python -m venv "%ROOT%backend\.venv"
    ) else (
        py -3 -m venv "%ROOT%backend\.venv"
    )
    if errorlevel 1 (
        echo Could not create the backend virtual environment.
        pause
        exit /b 1
    )
)

if not exist "%ROOT%backend\.env" (
    copy "%ROOT%backend\.env.example" "%ROOT%backend\.env" >nul
)
if not exist "%ROOT%frontend\.env.local" (
    copy "%ROOT%frontend\.env.example" "%ROOT%frontend\.env.local" >nul
)

"%ROOT%backend\.venv\Scripts\python.exe" -m pip install -r "%ROOT%backend\requirements.txt"
if errorlevel 1 (
    echo Backend dependency installation failed.
    pause
    exit /b 1
)

if not exist "%ROOT%frontend\node_modules" (
    where npm >nul 2>nul
    if errorlevel 1 (
        echo Node.js and npm are required. Install them and try again.
        pause
        exit /b 1
    )
    call npm ci --prefix "%ROOT%frontend"
    if errorlevel 1 (
        echo Frontend dependency installation failed.
        pause
        exit /b 1
    )
)

start "CareBridge Backend" cmd.exe /k ""%ROOT%backend\.venv\Scripts\python.exe" -m uvicorn app.main:app --app-dir "%ROOT%backend" --reload --host 127.0.0.1 --port 8000"
start "CareBridge Frontend" cmd.exe /k "cd /d ""%ROOT%frontend"" && npm run dev -- --host 127.0.0.1"

echo CareBridge is starting. Open http://127.0.0.1:5173 when both windows are ready.
