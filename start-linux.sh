#!/bin/sh
# Lanceur Linux - RO Mod Creator (Node.js >= 18 requis)
# Rendre executable si besoin : chmod +x start-linux.sh
cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js est requis pour lancer RO Mod Creator."
  echo "Installez-le depuis https://nodejs.org (ou le gestionnaire de paquets)."
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Premiere installation des dependances, veuillez patienter..."
  npm install || exit 1
fi

# Ouvre le navigateur une fois le serveur demarre.
( sleep 2; xdg-open "http://127.0.0.1:5173" >/dev/null 2>&1 ) &

exec npm start
