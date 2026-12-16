// Store central : le projet entier est un JSON unique.
// Sauvegarde auto toutes les 10 s dans localStorage + Annuler/Retablir.
const KEY = "ro-mod-creator.project";
const AUTOSAVE_MS = 10000;
const MAX_HISTORY = 50;

// Projet vierge. Les onglets a venir rempliront npcs/mobs/items/skills/quests.
export function newProject() {
  return {
    format: "ro-mod-creator/1",
    meta: {
      name: "mon-mod",
      version: "1.0.0",
      author: "",
      description: "",
      requiresApp: ">=1.0.6",
      era: "any", // "any" | "renewal" | "pre-renewal" (docs/MODDING.md, requires.era)
    },
    rawFiles: {}, // fichiers importes d'un mod existant, conserves tels quels
    npcs: [], mobs: [], items: [], skills: [], skillTree: [], quests: [],
    client: null,
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return newProject();
    const p = JSON.parse(raw);
    return p && p.format === "ro-mod-creator/1" ? p : newProject();
  } catch {
    return newProject();
  }
}

let current = load();
let undoStack = [];
let redoStack = [];
let savedAt = 0;
const listeners = new Set();

function emit() { listeners.forEach((fn) => fn(current)); }
function snapshot() {
  undoStack.push(JSON.stringify(current));
  if (undoStack.length > MAX_HISTORY) undoStack.shift();
  redoStack.length = 0;
}

export const state = {
  get: () => current,
  lastSavedAt: () => savedAt,
  // Mutation arbitraire avec point d'annulation.
  update(fn) {
    snapshot();
    fn(current);
    emit();
  },
  // Remplacement entier (Nouveau, Import).
  replace(project) {
    snapshot();
    current = project;
    emit();
  },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  saveNow() {
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
      savedAt = Date.now();
    } catch { /* quota plein : l'export reste la sortie de secours */ }
  },
  canUndo: () => undoStack.length > 0,
  canRedo: () => redoStack.length > 0,
  undo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(current));
    current = JSON.parse(undoStack.pop());
    // CORRECTION (audit, robustesse) : synchroniser le stockage tout de suite,
    // pour qu'un rafraichissement de page conserve l'etat annule.
    state.saveNow();
    emit();
  },
  redo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(current));
    current = JSON.parse(redoStack.pop());
    state.saveNow();
    emit();
  },
};

// Sauvegarde automatique periodique, independante des interactions.
setInterval(() => state.saveNow(), AUTOSAVE_MS);
