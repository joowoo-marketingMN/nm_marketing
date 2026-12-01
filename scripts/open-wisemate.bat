@echo off
chcp 65001 >nul
rem Waits until the wiseMate server answers on port 3000, then opens it
rem in a borderless app window (Chrome/Edge "app mode").
rem Started hidden by "wiseMate 조용히 켜기.vbs"; can also be run on its own.

set URL=http://localhost:3000

rem Wait up to 90 seconds for the server to come up.
set /a TRIES=0
:wait
netstat -an | findstr /C:":3000" | findstr /C:"LISTENING" >nul
if not errorlevel 1 goto ready
set /a TRIES+=1
if %TRIES% geq 90 (
  rem Server never came up. Fall back to a normal browser window so the
  rem user at least sees something instead of nothing happening.
  start "" "%URL%"
  exit /b 1
)
timeout /t 1 /nobreak >nul
goto wait

:ready
rem Find a browser that supports app mode.
set BROWSER=
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe
if not defined BROWSER if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe
if not defined BROWSER if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set BROWSER=%LocalAppData%\Google\Chrome\Application\chrome.exe
if not defined BROWSER if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe
if not defined BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe

if defined BROWSER (
  start "" "%BROWSER%" --app=%URL% --window-size=1400,900
) else (
  rem No Chrome or Edge - just open the default browser.
  start "" "%URL%"
)
exit /b 0
