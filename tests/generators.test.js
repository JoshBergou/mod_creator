// Tests des generateurs. Les fixtures viennent d'exemples officiels du depot
// Flux159/ragnarokoffline.app ; la comparaison est STRUCTURELLE (YAML) pour
// ignorer les commentaires. Execute avec : npm test (Vitest).
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { generateModJson } from "../src/generate/modjson.js";
import { generateMobDb } from "../src/generate/mobdb.js";
import { generateItemDb } from "../src/generate/itemdb.js";
import { generateSkillDb, generateSkillTreeYml } from "../src/generate/skilldb.js";
import { generateQuestDb } from "../src/generate/questdb.js";
import { buildNpcScript, generateSpawns } from "../src/generate/npcscript.js";
import { buildModFiles, TODO_MARKER } from "../src/buildMod.js";

const fix = (name) => fs.readFileSync(path.join(__dirname, "fixtures", name), "utf8");

describe("mod.json", () => {
  it("reproduit l'exemple officiel tougher-monsters au texte pres", () => {
    const out = generateModJson({
      name: "tougher-monsters", version: "1.0.0", author: "Ragnarok Offline",
      description: "Poring hits back and drops better, and Prontera South Field grows teeth.",
      requiresApp: ">=1.0.6", era: "any",
    });
    expect(out).toBe(fix("tougher-monsters-mod.json"));
  });
});

describe("mob_db.yml", () => {
  it("produit la structure de l'exemple officiel tougher-monsters", () => {
    const mobs = [{
      id: 1002, aegis: "PORING", name: "Poring", level: 8, hp: 220,
      atk: 24, atk2: 34, def: 5, agi: 12, baseExp: 24, jobExp: 16,
      drops: [{ index: 0, item: "Jellopy", rate: 9000 }, { index: 1, item: "Red_Potion", rate: 2000 }],
    }];
    expect(yaml.load(generateMobDb(mobs))).toEqual(yaml.load(fix("tougher-monsters-mob_db.yml")));
  });
});

describe("item_db.yml", () => {
  it("produit la structure de l'exemple officiel custom-item", () => {
    const items = [{ id: 50001, aegis: "Islander_Brew", name: "Islander Brew", type: "Healing", buy: 400, weight: 70, script: "itemheal rand(120,180),0;" }];
    expect(yaml.load(generateItemDb(items))).toEqual(yaml.load(fix("custom-item-item_db.yml")));
  });
});

describe("skill_db.yml / skill_tree.yml", () => {
  it("suit le format custom-skills (Header Version 4/1, champs verifies)", () => {
    const db = yaml.load(generateSkillDb([{ id: 3103, aegis: "GCR_VENOM_BURST", desc: "Venom Burst", maxLevel: 5, model: "attack", spCost: 30, range: 1, afterCastActDelay: 1000, cooldown: 2000 }]));
    expect(db.Header).toEqual({ Type: "SKILL_DB", Version: 4 });
    const entry = db.Body[0];
    expect(entry.TargetType).toBe("Attack");
    expect(entry.Requires.SpCost).toBe(30);
    const tree = yaml.load(generateSkillTreeYml([{ job: "Guillotine_Cross", name: "GCR_VENOM_BURST", maxLevel: 5, requires: [{ name: "GC_CROSSIMPACT", level: 1 }] }]));
    expect(tree.Header).toEqual({ Type: "SKILL_TREE_DB", Version: 1 });
    expect(tree.Body[0].Job).toBe("Guillotine_Cross");
  });
});

describe("quest_db.yml + script NPC", () => {
  it("suit le format CUSTOM_QUESTS.md et produit un script a tabulations", () => {
    const db = yaml.load(generateQuestDb([{ id: 105001, title: "Mira", type: "hunt", targets: [{ mob: "PORING", count: 10 }] }]));
    expect(db.Header).toEqual({ Type: "QUEST_DB", Version: 3 });
    expect(db.Body[0].Targets[0]).toEqual({ Mob: "PORING", Count: 10 });
    const script = buildNpcScript({ model: "quest", questId: 105001, name: "Mira", tag: "q" }, { quests: [{ id: 105001, title: "Mira", type: "hunt", npcName: "Mira", npcTag: "q", targets: [{ mob: "PORING", count: 10 }], dialogues: [{ text: "Bonjour" }] }] });
    expect(script).toMatch(/\tscript\t/);
    expect(script).toContain("setquest 105001;");
    expect(script).toContain("checkquest(105001, HUNTING)");
    expect(script).toContain('mes "Bonjour";');
  });
});

describe("spawns.txt", () => {
  it("suit le format verifie de tougher-monsters", () => {
    const s = generateSpawns([{ id: 25001, aegis: "PORING_JOSH", name: "Poring de Josh", spawn: { map: "prt_fild08", x: 0, y: 0, amount: 8, delay: 60000 } }]);
    expect(s).toContain("prt_fild08,0,0,0,0\tmonster\tPoring de Josh\t25001,8,60000,0,0");
  });
});

describe("buildModFiles", () => {
  it("assemble un mod complet et signale les TODO non verifies", () => {
    const { files, todos } = buildModFiles({
      meta: { name: "demo-josh", version: "1.0.0", author: "J", description: "d", requiresApp: ">=1.0.6", era: "any" },
      npcs: [], mobs: [], items: [], skills: [{ id: 3100, aegis: "JSH_FRAPPE", desc: "x", maxLevel: 5, model: "summon", summonMob: "PORING" }],
      skillTree: [], quests: [], client: null,
    });
    expect(files["mod.json"]).toBeDefined();
    expect(files["db/skill_db.yml"]).toBeDefined();
    expect(files["lua/skills.lua"]).toContain(TODO_MARKER);
    expect(todos.some((p) => p.includes("lua/skills.lua"))).toBe(true);
  });
});
