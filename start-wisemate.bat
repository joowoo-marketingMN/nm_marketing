@echo off
chcp 65001 >nul
title wiseMate server (do not close)
cd /d "%~dp0"

rem 0) Already running? Then do nothing.
rem    (Windows startup may run this while the user also clicked the desktop icon.)
netstat -an | findstr /C:":3000" | findstr /C:"LISTENING" >nul
if not errorlevel 1 (
  echo [wiseMate] Already running. Open http://localhost:3000
  timeout /t 5 >nul
  exit /b 0
)

rem 1) Build once if it has never been built
if not exist ".next\BUILD_ID" (
  echo [wiseMate] First run - building the program...
  call npm run build
)

rem 2) Back up the data before starting
echo [wiseMate] Backing up data...
call npm run backup

rem 3) Start the server
echo.
echo [wiseMate] Running.  This PC: http://localhost:3000
echo [wiseMate] Closing this window stops wiseMate for everyone.
echo.
call npm run start

rem When started with no window ("quiet"), there is nobody to see a pause.
rem Stopping here would leave an invisible process waiting forever.
if /i "%~1"=="quiet" exit /b 0
pause
