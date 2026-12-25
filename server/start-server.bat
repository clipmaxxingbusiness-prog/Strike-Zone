@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is missing. Get it from https://nodejs.org, install it, then open this file again.
  pause
  exit /b
)
node server.js
pause
