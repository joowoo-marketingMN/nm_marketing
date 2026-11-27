@echo off
title wiseMate - add user
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\add-user.ps1"
echo.
pause
