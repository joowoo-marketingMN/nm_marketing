@echo off
chcp 65001 >nul
title wiseMate package
cd /d "%~dp0"
echo.
echo Making an install package for another PC...
echo.
call npm run package
echo.
pause
