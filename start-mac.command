#!/bin/sh
# Lanceur macOS - RO Mod Creator (Node.js >= 18 requis)
# Double-cliquez ce fichier. Si macOS bloque le fichier au premier
# lancement : clic droit puis "Ouvrir".
cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js est requis pour lancer RO Mod Creator."
  echo "Installez-le depuis https://nodejs.org puis relancez ce fichier."
  [ -t 0 ] && read -r _
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Premiere installation des dependances, veuillez patienter..."
  npm install || { [ -t 0 ] && read -r _; exit 1; }
fi

# Ouvre le navigateur une fois le serveur demarre.
( sleep 2; open "http://127.0.0.1:5173" >/dev/null 2>&1 ) &

exec npm start
