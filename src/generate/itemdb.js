// Genere db/item_db.yml et System/itemInfo.lua.
// PREUVE item_db : examples/mods/custom-item/db/item_db.yml (ITEM_DB
// Version 3 ; Id, AegisName, Name, Type, Buy, Weight, Script).
// PREUVE itemInfo : examples/mods/custom-item/System/itemInfo.lua (tbl,
// entrees seules, UTF-8).
// Sell/Attack/Defense/Slots : TODO: non verifie (voir mobdb.js).
import { yamlScalar as y, jsString as j } from "../../public/js/escape.js";

export function generateItemDb(items) {
  const out = ["Header:", "  Type: ITEM_DB", "  Version: 3", "", "Body:"];
  for (const it of items) {
    out.push(`  - Id: ${Number(it.id) || 0}`);
    out.push(`    AegisName: ${y(it.aegis || "")}`);
    out.push(`    Name: ${y(it.name || "")}`);
    if (it.type) out.push(`    Type: ${y(it.type)}`);
    if (it.buy) out.push(`    Buy: ${Number(it.buy)}`);
    if (it.sell) {
      out.push("    # TODO: non verifie : champ rAthena standard absent des exemples du depot.");
      out.push(`    Sell: ${Number(it.sell)}`);
    }
    if (it.weight) out.push(`    Weight: ${Number(it.weight)}`);
    if (it.atk || it.def || it.slots) {
      out.push("    # TODO: non verifie : noms de champs rAthena standards non confirmes dans le depot.");
      if (it.atk) out.push(`    Attack: ${Number(it.atk)}`);
      if (it.def) out.push(`    Defense: ${Number(it.def)}`);
      if (it.slots) out.push(`    Slots: ${Number(it.slots)}`);
    }
    if (it.script) {
      out.push("    Script: |");
      for (const line of String(it.script).split("\n")) out.push("      " + line);
    }
  }
  return out.join("\n") + "\n";
}

export function generateItemInfo(items) {
  const out = [
    "-- Noms et descriptions cote client, ENTREES SEULES (verifie :",
    "-- examples/mods/custom-item/System/itemInfo.lua). UTF-8.",
    "tbl = {",
  ];
  for (const it of items) {
    const desc = (it.infoDesc && it.infoDesc.length ? it.infoDesc : [it.name || ""]).map((l) => "\t\t\t" + j(l) + ",").join("\n");
    out.push(`\t[${Number(it.id) || 0}] = {`);
    out.push(`\t\tunidentifiedDisplayName = ${j(it.infoName || it.name || "")},`);
    out.push(`\t\tunidentifiedResourceName = ${j(it.infoResource || "")},`);
    out.push(`\t\tunidentifiedDescriptionName = { ${j(it.infoName || it.name || "")} },`);
    out.push(`\t\tidentifiedDisplayName = ${j(it.infoName || it.name || "")},`);
    out.push(`\t\tidentifiedResourceName = ${j(it.infoResource || "")},`);
    out.push("\t\tidentifiedDescriptionName = {");
    out.push(desc);
    out.push("\t\t},");
    out.push(`\t\tslotCount = ${Number(it.slots) || 0},`);
    out.push("\t\tClassNum = 0");
    out.push("\t}");
  }
  out.push("}");
  return out.join("\n") + "\n";
}
