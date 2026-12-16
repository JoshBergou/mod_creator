// Echappement de tout texte saisi avant ecriture dans un fichier genere.
// Aucune valeur utilisateur ne doit passer sans l'un de ces filtres.

// HTML (apercus, pages generees).
export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

// Chaine JavaScript/JSON double-quote (fichiers .js, .lub, mod.json via JSON.stringify).
export function jsString(s) {
  return JSON.stringify(String(s));
}

// Chaine Lua double-quote ; evite les problemes d'apostrophe des chaines simples.
export function luaString(s) {
  return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, "\\n") + '"';
}

// Chaine de script rAthena (mes "...") double-quote.
export function raString(s) {
  return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
}

// Scalaire YAML : quote en double si necessaire.
export function yamlScalar(s) {
  const v = String(s);
  if (v === "") return '""';
  // CORRECTION (audit) : y/n/yes/no/on/off/null/~ sont lus comme des booleens
  // ou nuls par YAML 1.1 : on les quote aussi, pas seulement les caracteres
  // speciaux de debut.
  if (/^(y|n|yes|no|true|false|null|~|on|off)$/i.test(v)) return '"' + v + '"';
  if (/^[\w./+>-]+$/.test(v) && !/^[-?:,\[\]{}#&*!|>'"%@`]/.test(v)) return v;
  return '"' + v.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
}

// Slug de dossier : minuscules, chiffres, tirets et underscores (regle registry).
export function isValidSlug(s) {
  return /^[a-z0-9][a-z0-9_-]*$/.test(String(s || ""));
}
