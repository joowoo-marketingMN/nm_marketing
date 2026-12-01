@echo off
chcp 65001 >nul
title wiseMate - stop
setlocal enabledelayedexpansion

rem Stops the wiseMate server. Needed because the server now runs with no window.
rem Only kills node.exe that is listening on port 3000 - nothing else.

set FOUND=0
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /C:":3000" ^| findstr /C:"LISTENING"') do (
  for /f "tokens=1" %%n in ('tasklist /fi "PID eq %%p" /nh 2^>nul') do (
    if /i "%%n"=="node.exe" (
      taskkill /PID %%p /F >nul 2>&1
      set FOUND=1
    )
  )
)

if "!FOUND!"=="1" (
  echo [wiseMate] Stopped. Nobody can open it until you start it again.
) else (
  echo [wiseMate] It was not running.
)
rem (timeout fails when this runs without a real console, so use ping to wait)
ping -n 5 127.0.0.1 >nul
