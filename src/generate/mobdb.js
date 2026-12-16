// Genere db/mob_db.yml.
// PREUVE : examples/mods/tougher-monsters/db/mob_db.yml (Header MOB_DB
// Version 5 ; Id, AegisName, Name, Level, Hp, Attack, Attack2, Defense, Agi,
// BaseExp, JobExp, Drops{Index,Item,Rate}).
// Les champs ci-dessous marques "TODO: non verifie" existent dans rAthena
// mais ne sont visibles dans AUCUN exemple ni doc lu du depot
// (vendor/rathena/db/import-tmpl/ est absent du depot, verifie par 404).
import { yamlScalar as y } from "../../public/js/escape.js";

export function generateMobDb(mobs) {
  const out = ["Header:", "  Type: MOB_DB", "  Version: 5", "", "Body:"];
  for (const m of mobs) {
    out.push(`  - Id: ${Number(m.id) || 0}`);
    out.push(`    AegisName: ${y(m.aegis || "")}`);
    out.push(`    Name: ${y(m.name || "")}`);
    if (m.level !== undefined && m.level !== null && m.level !== "") out.push(`    Level: ${Number(m.level)}`);
    if (m.hp) out.push(`    Hp: ${Number(m.hp)}`);
    if (m.atk) out.push(`    Attack: ${Number(m.atk)}`);
    if (m.atk2) out.push(`    Attack2: ${Number(m.atk2)}`);
    if (m.def) out.push(`    Defense: ${Number(m.def)}`);
    if (m.baseExp) out.push(`    BaseExp: ${Number(m.baseExp)}`);
    if (m.jobExp) out.push(`    JobExp: ${Number(m.jobExp)}`);
    const unverified = [];
    if (m.mdef) unverified.push(`    Mdef: ${Number(m.mdef)}`);
    if (m.agi) unverified.push(`    Agi: ${Number(m.agi)}`);
    if (m.speed) unverified.push(`    Speed: ${Number(m.speed)}`);
    if (m.race) unverified.push(`    Race: ${y(m.race)}`);
    if (m.size) unverified.push(`    Size: ${y(m.size)}`);
    if (m.element) unverified.push(`    Element: ${y(m.element)}`);
    for (const st of ["str", "agi2", "vit", "int", "dex", "luk"]) {
      if (m[st]) unverified.push(`    ${st.toUpperCase()}: ${Number(m[st])}`);
    }
    if (unverified.length) {
      out.push("    # TODO: non verifie : champs rAthena standards absents des");
      out.push("    # exemples et de la doc lue du depot (import-tmpl non livre).");
      out.push(...unverified);
    }
    if (m.drops && m.drops.length) {
      // Docs : sans Index la drop est AJOUTEE (max 10 slots) ; Rate >= 1
      // (0 refuse, et l'entree entiere est abandonnee). Verifie.
      out.push("    Drops:");
      for (const d of m.drops) {
        if (d.index !== undefined && d.index !== null && d.index !== "") out.push(`      - Index: ${Number(d.index)}`);
        else out.push("      - # TODO: non verifie : sans Index, ajout a la liste (max 10)");
        if (d.index !== undefined && d.index !== null && d.index !== "") out.push(`        Item: ${y(d.item || "")}`);
        else out.push(`        Item: ${y(d.item || "")}`);
        out.push(`        Rate: ${Math.max(1, Number(d.rate) || 1)}`);
      }
    }
  }
  return out.join("\n") + "\n";
}
