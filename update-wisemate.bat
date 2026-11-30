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
  rem The build cache in .next sometimes goes bad. Clear it and try once more.
  echo.
  echo [wiseMate] Build failed. Clearing the build cache and trying again...
  echo.
  if exist ".next" rmdir /s /q ".next"
  call npm run build
  if errorlevel 1 (
    echo.
    echo [wiseMate] Build FAILED twice. Please screenshot this window and tell Claude.
    echo [wiseMate] wiseMate cannot start until this is fixed.
    pause
    exit /b 1
  )
  echo [wiseMate] The second try worked.
)

echo.
echo [wiseMate] Update done. Now run start-wisemate.bat
pause
