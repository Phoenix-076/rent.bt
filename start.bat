@echo off
echo.
echo ========================================
echo   RentHub - Quick Start
echo ========================================
echo.

REM Check if backend is already running
tasklist /FI "IMAGENAME eq node.exe" 2>NUL | find /I /N "node.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo ✓ Backend server appears to be running
) else (
    echo Starting backend server...
    cd server
    start "RentHub Backend" cmd /k "npm run dev"
    cd ..
    timeout /t 3 /nobreak
)

REM Start frontend
echo.
echo Starting frontend server...
cd client
start "RentHub Frontend" cmd /k "npm start"
cd ..

echo.
echo ========================================
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo ========================================
echo.
pause
