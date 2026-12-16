import { describe, it, expect } from "vitest";
import yaml from "js-yaml";
import { generateMobDb } from "../src/generate/mobdb.js";
import { generateItemDb } from "../src/generate/itemdb.js";

describe("mob_db.yml", () => {
  it("produit un YAML valide avec les champs verifies", () => {
    const text = generateMobDb([
      { id: 25001, aegis: "PORING_JOSH", name: "Poring de Josh", level: 5, hp: 120, atk: 8, atk2: 12, def: 2, baseExp: 40, jobExp: 20, drops: [{ index: 0, item: "Fiole_Josh", rate: 5000 }] },
    ]);
    const obj = yaml.load(text);
    expect(obj.Header.Type).toBe("MOB_DB");
    expect(obj.Header.Version).toBe(5);
    const m = obj.Body[0];
    expect(m.Id).toBe(25001);
    expect(m.AegisName).toBe("PORING_JOSH");
    expect(m.Drops[0]).toEqual({ Index: 0, Item: "Fiole_Josh", Rate: 5000 });
  });

  it("marque les champs non verifies avec un TODO", () => {
    const text = generateMobDb([{ id: 25001, aegis: "X", name: "X", mdef: 5 }]);
    expect(text).toContain("TODO: non verifie");
  });
});

describe("item_db.yml", () => {
  it("produit un YAML valide avec Header ITEM_DB Version 3", () => {
    const text = generateItemDb([
      { id: 50001, aegis: "Fiole_Josh", name: "Fiole de Josh", type: "Healing", buy: 200, weight: 10, script: "itemheal rand(120,180),0;" },
    ]);
    const obj = yaml.load(text);
    expect(obj.Header.Type).toBe("ITEM_DB");
    expect(obj.Header.Version).toBe(3);
    expect(obj.Body[0].Id).toBe(50001);
    expect(obj.Body[0].Type).toBe("Healing");
  });
});
