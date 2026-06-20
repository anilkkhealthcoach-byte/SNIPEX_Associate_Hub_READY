@echo off
cd /d "%~dp0"
title SNIPEX Associate Hub
cls
echo ===== SNIPEX Associate Hub =====
echo Opening local website at http://localhost:5055
echo Admin: admin@snipex.local / Admin@12345
echo Demo : associate@snipex.local / Associate@123
echo.
start "" "http://localhost:5055"
node server.js
pause
