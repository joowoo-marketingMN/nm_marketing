@echo off
chcp 65001 >nul
title wiseMate update
cd /d "%~dp0"

rem Run this after the program code was changed.
rem First close the "wiseMate server" window, then run this file.

echo [wiseMate] Backing up data...
call npm run backup

echo [wiseMate] Building the new version...
call npm run build
if errorlevel 1 (
  echo.
  echo [wiseMate] Build FAILED. The previous version was not changed. Please tell Claude.
  pause
  exit /b 1
)

echo.
echo [wiseMate] Update done. Now run start-wisemate.bat
pause
