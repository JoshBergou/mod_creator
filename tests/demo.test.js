import { describe, it, expect } from "vitest";
import { demoProject } from "../public/js/demoProject.js";
import { buildModFiles } from "../src/buildMod.js";
import { validateProject } from "../src/validate.js";

describe("mod d'exemple", () => {
  it("s'assemble en un mod complet exportable sans erreur", () => {
    const p = demoProject();
    const { files, todos } = buildModFiles(p);
    for (const path of [
      "mod.json", "db/mob_db.yml", "npc/spawns.txt", "db/item_db.yml",
      "System/itemInfo.lua", "db/skill_db.yml", "db/skill_tree.yml",
      "lua/skills.lua", "db/quest_db.yml", "System/OngoingQuestInfoList.lub",
      "client/index.js",
    ]) {
      expect(files[path], path).toBeDefined();
    }
    expect(Object.keys(files).some((k) => k.startsWith("npc/") && k.endsWith("-105001.txt"))).toBe(true);
    expect(todos).toEqual([]);
    const res = validateProject(p);
    expect(res.errors).toEqual([]);
  });

  it("l'option registry ajoute la copie registry/mods/<nom>/", () => {
    const { files } = buildModFiles(demoProject(), { registry: true });
    expect(files["registry/ro-demo-mod/mod.json"]).toBeDefined();
    expect(files["registry/ro-demo-mod/CHANGELOG.md"]).toBeDefined();
  });
});
