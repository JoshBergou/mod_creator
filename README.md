# RO Mod Creator

Outil local (serveur Express + interface web) pour creer des mods pour
Ragnarok Offline, sans serveur de jeu.

## Lancer

    npm install
    npm start

Ouvrir l'URL affichee par le serveur (port par defaut de server.js).

## Structure

- server/ : serveur Express local (fichiers statiques, /api/write, vendor).
- public/ : interface (HTML, CSS, JS modules, i18n).
- src/generate/ : generateurs de fichiers de mod (YAML, Lua, scripts NPC, client).
- src/buildMod.js : assemble le mod (chemin -> contenu) pour l'apercu, l'export et les tests.
- src/validate.js : validations (ids, plages, references, YAML, TODO non verifies).
- tests/ : tests Vitest (npm test).

## Onglets

Mod, NPC, Mob, Objet, Skill, Quete, Client, Apercu & Validation, Export.

## Export

- ZIP via JSZip.
- Ecriture directe dans state/mods/<nom>/ via le serveur local.
- Ecriture dans un dossier choisi (File System Access API, navigateurs compatibles).
- Option "registry" : copie sous registry/mods/<nom>/ + CHANGELOG.md.

Apres export : copier dans state/mods/, redemarrer le serveur depuis Settings
(ou l'application si le mod contient data/, System/ ou client/).

## i18n

Interface en francais. Les libelles par defaut sont dans le code (repli
francais de t(path, fallback)). Les catalogues public/js/i18n/fr.json et
en.json contiennent les cles globales ; en.json est un squelette a completer.

## Tests

    npm test

Les tests comparent les sorties aux exemples officiels du depot (mod.json,
mob_db.yml, item_db.yml), verifient les invariants des scripts et du plugin
client, et valident que le mod d'exemple s'assemble sans erreur.
Derniere execution : 25 tests, 7 fichiers, tous verts (Vitest).
