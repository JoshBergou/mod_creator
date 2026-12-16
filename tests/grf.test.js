// Tests du lecteur GRF (format reel : en-tete de 46 octets, table zlib,
// entrees a offset de donnees ABSOLU) et des parseurs SPR/ACT.
// Format de reference : src/grf/grf-archive.js, adapte de
// character-forge-npc (eprouve sur de vrais data.grf).
import { describe, it, expect } from "vitest";
import zlib from "node:zlib";
import { openGrf, readGrfEntry, safeGrfPath } from "../src/grf/grf-archive.js";
import { parseSpr, parseAct, rgbaImage, createPart, composeAction } from "../src/grf/sprite-engine.js";

const HEADER_SIZE = 46;

function le32(value) {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, value, true);
  return b;
}

// Construit une archive GRF 2.0 synthetique au vrai format.
// entries : [{ name, data, flags }] ; les offsets stockes dans les
// enregistrements sont relatifs a la fin de l'en-tete (46 octets), comme
// dans les vraies archives. Les donnees sont placees AVANT la table : leur
// offset ne depend donc pas de la taille compresse de la table.
function buildGrf(entries) {
  const tableParts = [], dataParts = [];
  let dataRel = 0;
  entries.forEach((entry, i) => {
    const name = Buffer.from(entry.name, "binary");
    tableParts.push(name, Buffer.from([0]));
    const comp = zlib.deflateSync(Buffer.from(entry.data));
    const padding = (8 - (comp.length % 8)) % 8;
    const stored = Buffer.concat([comp, Buffer.alloc(padding)]);
    const record = Buffer.alloc(17);
    record.writeUInt32LE(comp.length, 0);
    record.writeUInt32LE(stored.length, 4);
    record.writeUInt32LE(entry.data.length, 8);
    record.writeUInt8(entry.flags, 12);
    record.writeUInt32LE(dataRel, 13);
    tableParts.push(record);
    dataParts.push(stored);
    dataRel += stored.length;
  });
  const tableRaw = Buffer.concat(tableParts);
  const tableComp = zlib.deflateSync(tableRaw);
  const tableBlock = Buffer.concat([le32(tableComp.length), le32(tableRaw.length), tableComp]);

  const header = Buffer.alloc(HEADER_SIZE);
  header.write("Master of Magic", 0, "binary");
  header.writeUInt32LE(dataRel, 30);
  header.writeUInt32LE(0, 34);
  header.writeUInt32LE(entries.length + 7, 38);
  header.writeUInt32LE(0x200, 42);

  return Buffer.concat([header, ...dataParts, tableBlock]);
}

const SAMPLE_SPR = (() => {
  const parts = [];
  parts.push(Buffer.from([0x53, 0x50, 0x01, 0x01]));
  const count = Buffer.alloc(2); count.writeUInt16LE(1); parts.push(count);
  const dim = Buffer.alloc(4); dim.writeUInt16LE(2, 0); dim.writeUInt16LE(2, 2); parts.push(dim);
  parts.push(Buffer.from([1, 0, 0, 2]));
  const palette = Buffer.alloc(1024);
  palette[4] = 255; palette[5] = 0; palette[6] = 0;
  palette[8] = 0; palette[9] = 255; palette[10] = 0;
  parts.push(palette);
  return Buffer.concat(parts);
})();

const SAMPLE_ACT = (() => {
  const parts = [];
  parts.push(Buffer.from([0x41, 0x43, 0x01, 0x01]));
  const head = Buffer.alloc(12);
  head.writeUInt16LE(1, 0);
  parts.push(head);
  const frameCount = Buffer.alloc(4); frameCount.writeUInt32LE(1); parts.push(frameCount);
  parts.push(Buffer.alloc(32));
  const layerCount = Buffer.alloc(4); layerCount.writeUInt32LE(1); parts.push(layerCount);
  const layer = Buffer.alloc(16);
  layer.writeInt32LE(0, 0); layer.writeInt32LE(0, 4);
  layer.writeInt32LE(0, 8); layer.writeInt32LE(0, 12);
  parts.push(layer);
  return Buffer.concat(parts);
})();

describe("lecteur GRF", () => {
  it("liste toutes les entrees d'une archive 2.0 valide", async () => {
    const file = buildGrf([
      { name: "data/sprite/monsters/poring.spr", data: new Uint8Array(SAMPLE_SPR), flags: 1 },
      { name: "data/sprite/monsters/poring.act", data: new Uint8Array(SAMPLE_ACT), flags: 1 },
      { name: "data/readme.txt", data: new Uint8Array([104, 101, 108, 108, 111]), flags: 1 },
    ]);
    const archive = await openGrf(new Blob([file]));
    expect(archive.version).toBe(0x200);
    expect(archive.entries.map((e) => e.path)).toEqual([
      "data/sprite/monsters/poring.spr",
      "data/sprite/monsters/poring.act",
      "data/readme.txt",
    ]);
    expect(archive.problems).toEqual([]);
  });

  it("extrait une entree non chiffree (flags 1) a l'identique", async () => {
    const payload = new Uint8Array(SAMPLE_SPR);
    const file = buildGrf([{ name: "data/sprite/poring.spr", data: payload, flags: 1 }]);
    const archive = await openGrf(new Blob([file]));
    const bytes = await readGrfEntry(archive, archive.entries[0]);
    expect(Buffer.from(bytes).equals(Buffer.from(payload))).toBe(true);
  });

  it("liste une entree DES (flags 3) et echoue proprement a l'extraction sans cle", async () => {
    const file = buildGrf([{ name: "data/secret.bin", data: new Uint8Array(16).fill(7), flags: 3 }]);
    const archive = await openGrf(new Blob([file]));
    expect(archive.entries).toHaveLength(1);
    expect(archive.entries[0].flags).toBe(3);
    await expect(readGrfEntry(archive, archive.entries[0])).rejects.toThrow(/decompress|GRF/i);
  });

  it("liste une entree protegee kRO (0x80) avec son nom brut et refuse sans cle", async () => {
    const file = buildGrf([{ name: "data/protected.bin", data: new Uint8Array(104 + 8), flags: 0x80 }]);
    const archive = await openGrf(new Blob([file]));
    expect(archive.entries).toHaveLength(1);
    expect(archive.entries[0].rawName).toBeDefined();
    await expect(readGrfEntry(archive, archive.entries[0])).rejects.toThrow(/Protected GRF/i);
  });

  it("rejette un fichier qui n'est pas un GRF", async () => {
    await expect(openGrf(new Blob([Buffer.alloc(100, 1)]))).rejects.toThrow(/not a Ragnarok GRF/i);
  });

  it("safeGrfPath refuse les chemins dangereux", () => {
    expect(safeGrfPath("data\\sprite\\a.spr")).toBe("data/sprite/a.spr");
    expect(() => safeGrfPath("data/../evil.spr")).toThrow();
    expect(() => safeGrfPath("")).toThrow();
  });
});

describe("parseurs SPR / ACT", () => {
  it("parseSpr lit un SPR 1.1 indexe et rgbaImage applique la palette", () => {
    const spr = parseSpr(new Uint8Array(SAMPLE_SPR).buffer.slice(0));
    expect(spr.version).toBe("1.1");
    expect(spr.images).toHaveLength(1);
    expect(spr.images[0].width).toBe(2);
    const rgba = rgbaImage(spr, spr.images[0]);
    expect(Array.from(rgba.slice(0, 8))).toEqual([255, 0, 0, 255, 0, 0, 0, 0]);
  });

  it("parseAct lit un ACT 1.1 a une action", () => {
    const act = parseAct(new Uint8Array(SAMPLE_ACT).buffer.slice(0));
    expect(act.version).toBe("1.1");
    expect(act.actions).toHaveLength(1);
    expect(act.actions[0].frames).toHaveLength(1);
    expect(act.actions[0].frames[0][0].index).toBe(0);
  });

  it("composeAction assemble SPR+ACT en frames composables", () => {
    const part = createPart(new Uint8Array(SAMPLE_SPR).buffer.slice(0), new Uint8Array(SAMPLE_ACT).buffer.slice(0), { kind: "body", name: "poring" });
    const comp = composeAction([part], { actionIndex: 0 });
    expect(comp.frames).toHaveLength(1);
    expect(comp.frames[0][0][0].index).toBe(0);
    expect(comp.bounds.width).toBeGreaterThanOrEqual(2);
  });

  it("rejette un fichier qui n'est pas un SPR", () => {
    expect(() => parseSpr(new Uint8Array(64).fill(0).buffer)).toThrow(/SPR/);
  });
});
