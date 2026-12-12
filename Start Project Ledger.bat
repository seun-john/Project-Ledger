@echo off
setlocal
title Project Ledger
cd /d "%~dp0"

echo Starting Project Ledger...
echo.
echo Keep this window open while you use the app.
echo Closing this window turns the app off.
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required for this launcher.
  echo Install the current Node.js LTS release, then double-click this file again.
  pause
  exit /b 1
)

if not exist ".env" copy /y ".env.example" ".env" >nul

if not exist "node_modules" (
  echo Installing dependencies for this copy...
  call npm install
  if errorlevel 1 goto :failed
)

if not exist "prisma\dev.db" (
  echo Preparing the local database...
  call npm run setup
  if errorlevel 1 goto :failed
)

rem Run a production build, bound to this computer only (127.0.0.1), so other
rem devices on the same Wi-Fi cannot reach the client data. The build is made
rem once; delete the ".next" folder to rebuild after updating the app.
if not exist ".next\BUILD_ID" (
  echo Building the app. This takes a minute the first time...
  call npm run build
  if errorlevel 1 goto :failed
)

start "" cmd /c "timeout /t 5 /nobreak >nul && start http://127.0.0.1:3000"
call npm start
goto :end

:failed
echo.
echo Setup did not finish successfully. Review the message above and try again.
pause

:end
endlocal
