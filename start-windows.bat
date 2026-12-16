@echo off
rem Lanceur Windows - RO Mod Creator (Node.js >= 18 requis)
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js est requis pour lancer RO Mod Creator.
  echo Installez-le depuis https://nodejs.org puis relancez ce fichier.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Premiere installation des dependances, veuillez patienter...
  call npm install
  if errorlevel 1 (
    echo Echec de l'installation. Verifiez votre connexion puis relancez.
    pause
    exit /b 1
  )
)

rem Ouvre le navigateur une fois le serveur demarre.
start "" cmd /c "timeout /t 2 >nul & start "" http://127.0.0.1:5173"

call npm start
pause
