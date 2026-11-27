@echo off
chcp 65001 >nul
title wiseMate portable package
cd /d "%~dp0"
echo.
echo Making a run-anywhere package (no install needed on the other PC).
echo.
echo  IMPORTANT: close the "wiseMate server" window first.
echo.
pause
call npm run build
if errorlevel 1 (
  echo.
  echo  [FAILED] Build failed. Is the server still running?
  pause
  exit /b 1
)
call npm run portable
echo.
pause
