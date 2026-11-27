@echo off
chcp 65001 >nul
title wiseMate install
cd /d "%~dp0"

echo.
echo ============================================
echo    wiseMate install
echo ============================================
echo.
echo  Do not close this window. It takes 5-10 minutes.
echo.

rem --- 1) Is Node.js installed? ---
where node >nul 2>nul
if errorlevel 1 (
  echo [1/4] Node.js is NOT installed.
  echo.
  echo  wiseMate needs Node.js to run.
  echo  The download page will open. Install the "LTS" version,
  echo  then run this file again.
  echo.
  pause
  start https://nodejs.org/ko/download
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do echo [1/4] Node.js found (%%v)

rem --- 2) Download the parts the program needs ---
echo.
echo [2/4] Downloading required parts... (this takes the longest)
call npm install
if errorlevel 1 (
  echo.
  echo  [FAILED] Could not download the parts.
  echo  Check the internet connection and run this file again.
  echo  If it keeps failing, the company network may be blocking it.
  pause
  exit /b 1
)

rem --- 3) Build the program ---
echo.
echo [3/4] Building the program...
call npm run build
if errorlevel 1 (
  echo.
  echo  [FAILED] Could not build. Please screenshot the message above.
  pause
  exit /b 1
)

rem --- 4) Desktop shortcuts + auto start ---
echo.
echo [4/4] Creating desktop shortcuts...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\make-shortcuts.ps1"

echo.
echo ============================================
echo    Install finished
echo ============================================
echo.
echo  A "wiseMate" folder was created on your desktop.
echo  Korean instructions will open in Notepad now.
echo.
start notepad "%~dp0설치 안내.txt"
pause
