// public/js/export.js
// Construit la liste chemin -> contenu d'un mod (dossier du mod uniquement).
// state/mods/<nom>/ est ajoute par l'ecriture (serveur ou File System Access).
// Partage avec l'apercu et les tests via src/buildMod.js.
import { buildModFiles } from "../../src/buildMod.js";

export function buildFileMap(project, opts = {}) {
  return buildModFiles(project, opts).files;
}

export function buildFileList(project, opts = {}) {
  return Object.entries(buildFileMap(project, opts)).map(([path, content]) => ({ path, content }));
}
