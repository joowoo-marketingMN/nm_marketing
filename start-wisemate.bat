@echo off
chcp 65001 >nul
title wiseMate server (do not close)
cd /d "%~dp0"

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
pause
