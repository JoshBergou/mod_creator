// i18n minimal : catalogues JSON, cle par defaut "fr", repli sur "fr" puis
// sur le texte français passe en 2e argument de t().
const catalogs = {};
let lang = "fr";

function resolve(cat, path) {
  return path.split(".").reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), cat);
}

export async function initI18n(chosen) {
  lang = chosen || "fr";
  localStorage.setItem("romc.lang", lang);
  for (const l of [lang, "fr"]) {
    if (!catalogs[l]) {
      try {
        const res = await fetch("js/i18n/" + l + ".json");
        catalogs[l] = await res.json();
      } catch {
        // Catalogue indisponible (ex: page ouverte en file://) : les
        // libelles par defaut du code et t(path) restent utilisables.
        catalogs[l] = {};
      }
    }
  }
  applyStatic();
}

export function t(path, fallback) {
  return resolve(catalogs[lang], path) ?? resolve(catalogs.fr, path) ?? fallback ?? path;
}

export function applyStatic(root) {
  (root || document).querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n, el.textContent);
  });
  (root || document).querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.title = t(el.dataset.i18nTitle, el.title);
  });
}

export function getLang() { return lang; }
