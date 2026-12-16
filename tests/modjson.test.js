import { describe, it, expect } from "vitest";
import { generateModJson } from "../src/generate/modjson.js";

const OFFICIAL = `{
  "name": "tougher-monsters",
  "version": "1.0.0",
  "author": "Ragnarok Offline",
  "description": "Poring hits back and drops better, and Prontera South Field grows teeth.",
  "requires": { "app": ">=1.0.6", "era": "any" }
}
`;

describe("mod.json", () => {
  it("reproduit exactement l'exemple officiel tougher-monsters", () => {
    const text = generateModJson({
      name: "tougher-monsters",
      version: "1.0.0",
      author: "Ragnarok Offline",
      description: "Poring hits back and drops better, and Prontera South Field grows teeth.",
      requires: { app: ">=1.0.6", era: "any" },
    });
    expect(text).toBe(OFFICIAL);
  });

  it("produit un JSON valide", () => {
    const obj = JSON.parse(generateModJson({ name: "x", version: "1.0.0" }));
    expect(obj.name).toBe("x");
  });
});
