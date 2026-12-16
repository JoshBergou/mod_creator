import { describe, it, expect } from "vitest";
import yaml from "js-yaml";
import { generateSkillDb, generateSkillTreeYml, generateSkillLua } from "../src/generate/skilldb.js";

describe("skill_db / skill_tree / lua", () => {
  it("skill_db.yml est un YAML SKILL_DB Version 4 valide", () => {
    const text = generateSkillDb([
      { id: 3150, aegis: "DEMO_BURST", desc: "Burst", maxLevel: 5, model: "attack", spCost: 20, range: 1, ratio: 60 },
      { id: 3151, aegis: "DEMO_PASSIVE", desc: "Passive", maxLevel: 10, model: "passive" },
    ]);
    const obj = yaml.load(text);
    expect(obj.Header).toEqual({ Type: "SKILL_DB", Version: 4 });
    expect(obj.Body[0].Name).toBe("DEMO_BURST");
    expect(obj.Body[0].TargetType).toBe("Attack");
    expect(obj.Body[1].TargetType).toBeUndefined();
  });

  it("skill_tree.yml est un YAML SKILL_TREE_DB Version 1 valide", () => {
    const text = generateSkillTreeYml([{ job: "Swordsman", name: "DEMO_BURST", maxLevel: 5, requires: [{ name: "SM_BASH", level: 1 }] }]);
    const obj = yaml.load(text);
    expect(obj.Header).toEqual({ Type: "SKILL_TREE_DB", Version: 1 });
    expect(obj.Body[0].Job).toBe("Swordsman");
    expect(obj.Body[0].Tree[0].Requires[0]).toEqual({ Name: "SM_BASH", Level: 1 });
  });

  it("lua genere les formes verifiees skill()/status()", () => {
    const lua = generateSkillLua([
      { id: 3150, aegis: "DEMO_BURST", model: "attack", ratio: 60 },
      { id: 3151, aegis: "DEMO_PASSIVE", model: "passive" },
      { id: 3152, aegis: "DEMO_HEAL", model: "heal", healAmount: 500 },
      { id: 3153, aegis: "DEMO_MARK", model: "status", statusName: "DEMO_MARK", statusIcon: "EFST_COMBOATTACK" },
    ]);
    expect(lua).toContain('skill("DEMO_BURST"');
    expect(lua).toContain("ratio = function(c, stock) return stock + 60 * c.skill_lv end");
    expect(lua).toContain('skill("DEMO_PASSIVE"');
    expect(lua).toContain("c:bonus(");
    expect(lua).toContain("c:heal(");
    expect(lua).toContain('status("DEMO_MARK"');
    expect(lua).toContain("c:apply_status(");
  });
});
