// Onglet Export : ZIP (JSZip), ecriture via serveur local, ou dossier via
// File System Access API. Le dossier state/mods/<nom>/ est ajoute ici.
import { state } from "../state.js";
import { t } from "../i18n.js";
import { h } from "../form.js";
import { buildFileMap } from "../export.js";
import { isValidSlug } from "../escape.js";

const API = "/api";

async function downloadZip(project, opts) {
  const name = project.meta.name;
  if (!isValidSlug(name)) throw new Error(t("export.emptyName"));
  const files = buildFileMap(project, opts);
  const zip = new JSZip();
  const root = zip.folder(name);
  for (const [path, content] of Object.entries(files)) root.file(path, content);
  const blob = await zip.generateAsync({ type: "blob" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name + ".zip";
  a.click();
  URL.revokeObjectURL(a.href);
  return { name, files: Object.keys(files).length };
}

async function writeServer(project, opts) {
  const name = project.meta.name;
  if (!isValidSlug(name)) throw new Error(t("export.emptyName"));
  const files = buildFileMap(project, opts);
  const res = await fetch(API + "/write", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, files }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

async function writeFsa(project, opts) {
  const name = project.meta.name;
  if (!isValidSlug(name)) throw new Error(t("export.emptyName"));
  if (!window.showDirectoryPicker) throw new Error("showDirectoryPicker indisponible dans ce navigateur.");
  const dir = await window.showDirectoryPicker({ mode: "readwrite" });
  const files = buildFileMap(project, opts);
  for (const [path, content] of Object.entries(files)) {
    const parts = path.split("/");
    let cur = dir;
    for (let i = 0; i < parts.length - 1; i++) cur = await cur.getDirectoryHandle(parts[i], { create: true });
    const fh = await cur.getFileHandle(parts[parts.length - 1], { create: true });
    const w = await fh.createWritable();
    await w.write(content);
    await w.close();
  }
  return { name, files: Object.keys(files).length };
}

export const exportTab = {
  render(el) {
    const status = h("div", { class: "status" });
    const panel = h("section", { class: "panel" }, h("h2", { text: t("tabs.export", "Export") }));
    let registry = false;
    const cb = h("input", { type: "checkbox" });
    cb.addEventListener("change", () => { registry = cb.checked; });
    panel.appendChild(h("label", {}, cb, h("span", { text: " " + t("export.registry", "Inclure registry/mods/<nom>/ (publication par pull request)") })));
    panel.appendChild(h("p", { class: "hint", text: t("export.registryNote", "L'index registry/index.json du depot est genere par scripts/mod-index.py cote depot, pas par cet outil.") }));
    const actions = h("div", { class: "actions" });
    panel.appendChild(actions);

    async function run(labelTxt, fn) {
      status.textContent = "";
      try {
        const r = await fn();
        status.textContent = t("export.done", "Export termine") + " : " + JSON.stringify(r || {});
      } catch (e) {
        status.textContent = t("export.failed", "Echec de l'export") + " : " + e.message;
      }
    }

    actions.appendChild(h("button", { class: "primary", text: t("export.zip", "Telecharger le ZIP"),
      onclick: () => run("zip", () => downloadZip(state.get(), { registry })) }));
    actions.appendChild(h("button", { text: t("export.writeServer", "Ecrire via le serveur local"),
      onclick: () => run("srv", () => writeServer(state.get(), { registry })) }));
    actions.appendChild(h("button", { text: t("export.writeFsa", "Choisir un dossier (navigateur compatible)"),
      onclick: () => run("fsa", () => writeFsa(state.get(), { registry })) }));
    panel.appendChild(h("p", { class: "hint", text: t("export.instructions", "Apres l'export : 1) copier le dossier dans state/mods/ ; 2) redemarrer le serveur depuis Settings, ou l'application si le mod a data/, System/ ou client/ ; 3) verifier les logs du map-server et la liste des mods dans Settings.") }));
    panel.appendChild(status);
    el.appendChild(panel);
  },
};
