// Genere mod.json.
//
// PREUVE du format : examples/mods/tougher-monsters/mod.json et quest-npc/mod.json
// du depot Flux159/ragnarokoffline.app (name, version, author, description,
// requires { app, era }). Regles de nom : docs/MOD_REGISTRY.md ("lowercase
// letters, digits, - and _"). Aucun champ non prouve n'est emis ici.
import { isValidSlug } from "../../public/js/escape.js";

export function generateModJson(meta) {
  const m = meta || {};
  if (!isValidSlug(m.name)) {
    throw new Error("Nom de mod invalide : minuscules, chiffres, tirets ou underscores.");
  }
  const requires = {
    app: String(m.requiresApp || (m.requires && m.requires.app) || ">=1.0.6"),
    era: m.era || (m.requires && m.requires.era) || "any",
  };
  // Format manuel pour rester fidele a l'exemple officiel ("requires" sur
  // une seule ligne) : JSON.stringify indenterait les cles imbriquees.
  const lines = [
    "{",
    '  "name": ' + JSON.stringify(m.name) + ",",
    '  "version": ' + JSON.stringify(String(m.version || "1.0.0")) + ",",
    '  "author": ' + JSON.stringify(String(m.author || "")) + ",",
    '  "description": ' + JSON.stringify(String(m.description || "")) + ",",
    '  "requires": { "app": ' + JSON.stringify(requires.app) + ', "era": ' + JSON.stringify(requires.era) + " }",
    "}",
  ];
  return lines.join("\n") + "\n";
}
