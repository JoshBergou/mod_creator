import { describe, it, expect } from "vitest";
import yaml from "js-yaml";
import { generateQuestDb, generateQuestLub } from "../src/generate/questdb.js";
import { buildQuestScript, buildWarpScript, buildTalkScript } from "../src/generate/npcscript.js";

describe("quest_db.yml", () => {
  it("produit un YAML QUEST_DB Version 3 valide", () => {
    const text = generateQuestDb([{ id: 105001, title: "Les Porings de Josh", type: "hunt", targets: [{ mob: "PORING", count: 10 }] }]);
    const obj = yaml.load(text);
    expect(obj.Header).toEqual({ Type: "QUEST_DB", Version: 3 });
    expect(obj.Body[0].Id).toBe(105001);
    expect(obj.Body[0].Targets[0]).toEqual({ Mob: "PORING", Count: 10 });
  });

  it("le .lub contient les entrees QuestInfoList", () => {
    const lub = generateQuestLub([{ id: 105001, title: "T", lubSummary: "S", rewardBaseExp: 100, rewardItems: [{ item: "Fiole_Josh", count: 2 }] }], () => 50001);
    expect(lub).toContain("QuestInfoList = {");
    expect(lub).toContain("[105001] = {");
    expect(lub).toContain("ItemID = 50001");
  });
});

describe("scripts NPC", () => {
  it("script de quete : tabulations, checkquest, questinfo", () => {
    const s = buildQuestScript({ id: 105001, title: "Q", npcName: "Josh", npcTag: "q", map: "prontera", x: 150, y: 185, facing: 4, type: "hunt", targets: [{ mob: "PORING", count: 10 }] });
    expect(s).toMatch(/prontera,150,185,4\tscript\tJosh#q\t/);
    expect(s).toContain("switch (checkquest(105001))");
    expect(s).toContain("setquest 105001;");
    expect(s).toContain("completequest 105001;");
    expect(s).toContain('questinfo QTYPE_QUEST, QMARK_YELLOW, "checkquest(105001) == -1";');
  });

  it("warp : close2 puis warp", () => {
    const s = buildWarpScript({ model: "warp", name: "Ferry", tag: "f", map: "izlu2dun", x: 100, y: 100, facing: 4, sprite: "4_F_KAFRA1", destMap: "prontera", destX: 150, destY: 190, dialogues: [{ text: "Embarquer ?" }] });
    expect(s).toContain("\tclose2;");
    expect(s).toMatch(/\twarp "prontera", 150, 190;/);
  });

  it("echappe les guillemets dans les textes", () => {
    const s = buildTalkScript({ name: "Guide", tag: "g", map: "prontera", x: 1, y: 2, facing: 4, sprite: "4_F_KAFRA1", dialogues: [{ text: 'Il dit "bonjour"' }] });
    expect(s).toContain('\\"bonjour\\"');
  });
});
