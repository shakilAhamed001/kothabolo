@echo off
rem Double-click this file to start KothaBolo.
title KothaBolo
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. The download page opens now.
  echo Install the LTS version, then double-click this file again.
  start "" https://nodejs.org
  pause
  exit /b 1
)

if not exist package.json (
  echo Please extract the zip file first: right-click it and choose "Extract All".
  echo Then open the new folder and double-click this file there.
  pause
  exit /b 1
)

call npm start
echo.
echo KothaBolo has stopped.
pause
