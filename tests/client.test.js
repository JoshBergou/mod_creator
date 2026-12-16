import { describe, it, expect } from "vitest";
import { generateClientPlugin } from "../src/generate/clientplugin.js";

describe("plugin client", () => {
  it("compteur : initialize, controle de version, cleanup", () => {
    const src = generateClientPlugin("counter");
    expect(src).toContain("export default function initialize(parameters, api)");
    expect(src).toContain("api?.version !== 1");
    expect(src).toContain("api.cleanup(");
    expect(src).toContain('api.on("map:enter"');
  });

  it("infowindow utilise api.ui.window", () => {
    expect(generateClientPlugin("infowindow")).toContain("api.ui.window(");
  });

  it("request utilise api.server.request", () => {
    expect(generateClientPlugin("request")).toContain("api.server.request(");
  });
});
