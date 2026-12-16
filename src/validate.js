// Validations : ids dupliques, plages, champs manquants, references,
// YAML parseable (js-yaml quand disponible), TODO non verifies.
import { buildModFiles, TODO_MARKER } from "./buildMod.js";
import { isValidSlug } from "../public/js/escape.js";

function yamlParser() {
  if (typeof window !== "undefined" && window.jsyaml) return window.jsyaml;
  try { return require("js-yaml"); } catch { return null; }
}

export function validateProject(project) {
  const errors = [];
  const warnings = [];
  const p = project || {};
  const mobs = p.mobs || [], items = p.items || [], skills = p.skills || [];
  const tree = p.skillTree || [], quests = p.quests || [];

  // meta
  if (!p.meta || !isValidSlug(p.meta.name)) errors.push("Nom de mod invalide (minuscules, chiffres, tirets, underscores).");
  if (!p.meta || !/^\d+\.\d+\.\d+$/.test(String(p.meta.version || ""))) errors.push("Version absente ou pas au format x.y.z.");

  // ids dupliques + plages (docs/MODDING.md)
  const dup = (list, key, label) => {
    const seen = new Map();
    for (const o of list) {
      const v = o[key];
      if (v === undefined || v === null || v === "") continue;
      if (seen.has(v)) errors.push(`${label} : id duplique ${v}.`);
      seen.set(v, o);
    }
  };
  dup(mobs, "id", "Mob"); dup(items, "id", "Objet"); dup(skills, "id", "Skill"); dup(quests, "id", "Quete");
  for (const m of mobs) {
    const id = Number(m.id);
    // Plages acceptees par rAthena : 1001-3998 et 20021-31998 (doc verifiee).
    if (id && !(id >= 1001 && id <= 3998) && !(id >= 20021 && id <= 31998)) errors.push(`Mob ${m.aegis || id} : id hors des plages acceptees (1001-3998, 20021-31998).`);
    if (!/^[A-Za-z0-9_]+$/.test(String(m.aegis || ""))) errors.push(`Mob ${id} : AegisName invalide (lettres, chiffres, underscore).`);
  }
  for (const it of items) {
    const id = Number(it.id);
    if (id && (id < 50000 || id > 99999)) warnings.push(`Objet ${it.aegis || id} : hors de la plage conseillee 50000-99999 (ecrase un objet existant si id stock).`);
    if (!/^[A-Za-z0-9_]+$/.test(String(it.aegis || ""))) errors.push(`Objet ${id} : AegisName invalide.`);
  }
  for (const s of skills) {
    const id = Number(s.id);
    if (id && (id < 3100 || id > 4999)) warnings.push(`Skill ${s.aegis || id} : hors de la plage libre 3100-4999 (risque de collision avec les skills stock).`);
    if (!/^[A-Z0-9_]+$/.test(String(s.aegis || ""))) errors.push(`Skill ${id} : Name invalide (MAJUSCULES, chiffres, underscore).`);
  }
  // references
  const itemAegis = new Set(items.map((i) => String(i.aegis)));
  for (const m of mobs) for (const d of m.drops || []) {
    if (d.item && !itemAegis.has(d.item)) warnings.push(`Mob ${m.aegis} : drop "${d.item}" non defini dans ce mod (objet stock ?).`);
    if (d.item && Number(d.rate) === 0) errors.push(`Mob ${m.aegis} : Rate 0 refuse par rAthena (l'entree entiere est abandonnee).`);
  }
  const skillNames = new Set(skills.map((s) => String(s.aegis)));
  for (const e of tree) {
    if (!/^[A-Za-z0-9_]+$/.test(String(e.job || ""))) errors.push(`Arbre : nom de classe invalide "${e.job}".`);
    if (e.requires) for (const r of e.requires) {
      if (r.name && !skillNames.has(r.name)) warnings.push(`Arbre ${e.job} : prerequis "${r.name}" non defini dans ce mod (skill stock ?).`);
    }
  }
  for (const qst of quests) {
    if (!Number.isInteger(Number(qst.id))) errors.push(`Quete "${qst.title}" : id non entier.`);
    if (qst.timeLimit && !/^[+]?\d+(\s*\d+)*\s*(s|mn|h|d)/.test(qst.timeLimit)) warnings.push(`Quete ${qst.id} : TimeLimit douteux (ex valides : +2h, 4h, 7d 4h).`);
    if (qst.type === "hunt" && !(qst.targets || []).length) warnings.push(`Quete ${qst.id} : quete de chasse sans cible.`);
  }
  // YAML parseable + TODO non verifies
  const yaml = yamlParser();
  const { files, todos } = buildModFiles(p);
  for (const [path, content] of Object.entries(files)) {
    if (/\.(yml|yaml)$/.test(path) && yaml) {
      try { yaml.load(content); } catch (e) { errors.push(`${path} : YAML invalide (${e.message}).`); }
    }
  }
  for (const path of todos) warnings.push(`${path} : contient des marqueurs "${TODO_MARKER}" (formats a confirmer).`);
  if (p.client && p.client.model) warnings.push("client/index.js : verifier en jeu ap chaque changement de modele.");

  return { errors, warnings };
}
