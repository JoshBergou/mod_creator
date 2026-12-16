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

## Lecteur .grf et sprites (src/grf/, onglet Sprites (GRF))
- Lecteur adapte de character-forge-npc (MIT), eprouve en amont sur de vrais
  data.grf : GRF 2.0/3.0, DES donnees (flags 2/4), ressources kRO protegees
  (0x80, cles standard + verification XXH128). Nos tests portent sur des GRF
  synthetiques ; aucun vrai data.grf n'a ete ouvert dans l'environnement de
  redaction.
- Rendu ACT : le canvas (drawComposition) n'est pas teste sous Node (pas de
  canvas) ; logique de composition (composeAction) testee. Le rendu en jeu
  n'est pas concerne : l'apercu sert seulement a verifier le sprite.
- Encodage des noms : essais automatiques euc-kr puis windows-1252 puis
  utf-8 ; un GRF aux noms dans un autre encodage listera des noms incorrects.
