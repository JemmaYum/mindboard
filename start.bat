REM MindBoard Windows launcher: installs dependencies if needed, starts Vite, and opens the app.
@echo off
setlocal

set "PORT=5173"
set "URL=http://localhost:%PORT%/"

cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo.
  echo [MindBoard] npm was not found. Please install Node.js first:
  echo https://nodejs.org/
  echo.
  pause
  exit /b 1
)

netstat -ano | findstr /R /C:":%PORT% .*LISTENING" >nul
if not errorlevel 1 (
  echo.
  echo [MindBoard] Port %PORT% is already in use.
  echo Please close the other app using %URL%, or edit start.bat to use another port.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo.
  echo [MindBoard] node_modules not found. Installing dependencies...
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo [MindBoard] npm install failed. Please check the error above.
    echo.
    pause
    exit /b 1
  )
)

echo.
echo [MindBoard] Starting local server at %URL%
echo [MindBoard] Keep this window open while using the app.
echo.

start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process '%URL%'"
call npm run dev -- --host 0.0.0.0 --port %PORT% --strictPort

echo.
echo [MindBoard] Server stopped.
pause
