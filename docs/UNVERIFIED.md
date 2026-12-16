# Elements non verifies

Tout ce qui suit est genere avec un commentaire `TODO: non verifie` dans les
fichiers produits, ou signale comme avertissement par src/validate.js.

## mob_db.yml
- Mdef, Agi, Speed, Race, Size, Element, Str/Agi/Vit/Int/Dex/Luk : champs rAthena
  standards, absents des exemples et de la doc lus du depot
  (vendor/rathena/db/import-tmpl/ absent du depot, verifie par 404).
- Drop sans Index : ajout a la liste (max 10 slots, Rate >= 1) documente,
  mais Index recommande pour modifier une entree existante.

## item_db.yml
- Sell, Attack, Defense, Slots : noms de champs rAthena standards non confirmes
  dans les exemples du depot.

## NPC
- Ligne vendeur (`shop`) : aucun exemple officiel lu ; format standard rAthena,
  a confirmer en jeu.
- `percentheal 100, 100;` (soigneur) : n'apparait dans aucun exemple lu.
- Teleporteur : verifie (island-ferry/npc/ferry.txt, close2 + warp).
- Scripts de quete : verifies (docs/mods/CUSTOM_QUESTS.md, herbalist.txt).

## Skills
- Modele "summon" : la forme `c:summon(...)` vient de la recette doc verifiee,
  mais le placement/duree restent a caler en jeu.
- Les tableaux par niveau (SpCost par niveau, etc.) ne sont pas geres : seuls
  les champs scalaires le sont.

## Client
- `api.ui.window` : signature lue dans le code du depot ; le cycle de vie
  exact de la fenetre (`win.close`) est garde prudent.
- `api.server.request` : signature verifiee (patches/client/ExtensionRuntime.mjs),
  mais necessite un `bindatcmd` cote serveur pour repondre.
