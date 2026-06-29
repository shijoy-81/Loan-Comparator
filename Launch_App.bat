@echo off
title Loan Document Comparator
echo.
echo  Starting Loan Document Comparator...
echo.

cd /d "%~dp0"

REM Check for .env
if not exist "server\.env" (
    echo  ERROR: server\.env not found!
    echo  Please create server\.env with your ANTHROPIC_API_KEY.
    echo  See server\.env.example for the format.
    echo.
    pause
    exit /b 1
)

REM Start server in a new window
start "LoanComparator - Server" cmd /k "cd /d "%~dp0server" && npm run dev"

REM Wait for server to be ready
timeout /t 3 /nobreak >nul

REM Start client in a new window
start "LoanComparator - Client" cmd /k "cd /d "%~dp0client" && npm run dev"

REM Wait for client to be ready then open browser
timeout /t 5 /nobreak >nul
start "" "http://localhost:5174"

echo  App launched at http://localhost:5174
echo  Close the two terminal windows to stop the app.
echo.
