#!/bin/sh
# Lance RO Mod Creator (Node.js >= 18 requis).
cd "$(dirname "$0")"
[ -d node_modules ] || npm install
exec npm start
