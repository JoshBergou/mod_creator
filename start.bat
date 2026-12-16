@echo off
rem Lance RO Mod Creator (Node.js >= 18 requis : https://nodejs.org)
cd /d "%~dp0"
if not exist node_modules call npm install
call npm start
pause
