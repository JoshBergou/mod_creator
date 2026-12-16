// Onglet "Mod" : metadonnees du projet, nouveau, import, sauvegarde JSON.
import { state, newProject } from "../state.js";
import { t } from "../i18n.js";
import { isValidSlug } from "../escape.js";
import { demoProject } from "../demoProject.js";

function field(labelKey, input, hintKey) {
  const wrap = document.createElement("div");
  wrap.className = "field";
  const label = document.createElement("label");
  label.textContent = t(labelKey);
  wrap.appendChild(label);
  wrap.appendChild(input);
  if (hintKey) {
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent = t(hintKey);
    wrap.appendChild(hint);
  }
  return wrap;
}

// Lie un input a un chemin du store. Toute edition d'un champ meta supprime
// la copie brute de mod.json importee (audit #5) : la generation reprend.
function bind(input, path) {
  input.value = path.split(".").reduce((o, k) => (o ? o[k] : undefined), state.get()) ?? "";
  input.addEventListener("change", () => {
    state.update((p) => {
      const keys = path.split(".");
      const last = keys.pop();
      const obj = keys.reduce((o, k) => o[k], p);
      obj[last] = input.value;
      if (keys[0] === "meta" && p.rawFiles) delete p.rawFiles["mod.json"];
    });
  });
  return input;
}

export const modTab = {
  render(el) {
    const panel = document.createElement("section");
    panel.className = "panel";

    const h = document.createElement("h2");
    h.textContent = t("mod.project");
    panel.appendChild(h);

    const grid = document.createElement("div");
    grid.className = "grid";

    const nameInput = bind(document.createElement("input"), "meta.name");
    const nameErr = document.createElement("div");
    nameErr.className = "error";
    nameErr.style.gridColumn = "1 / -1";
    const checkName = () => {
      nameErr.textContent = isValidSlug(nameInput.value) ? "" : t("mod.nameError");
    };
    nameInput.addEventListener("input", checkName);
    checkName();
    grid.appendChild(field("mod.name", nameInput, "mod.nameHint"));
    grid.appendChild(nameErr);

    grid.appendChild(field("mod.version", bind(document.createElement("input"), "meta.version")));
    grid.appendChild(field("mod.author", bind(document.createElement("input"), "meta.author")));

    const desc = document.createElement("textarea");
    desc.rows = 3;
    grid.appendChild(field("mod.description", bind(desc, "meta.description")));

    const app = bind(document.createElement("input"), "meta.requiresApp");
    grid.appendChild(field("mod.requiresApp", app, "mod.requiresAppHint"));

    const era = document.createElement("select");
    for (const [v, k] of [["any", "mod.eraAny"], ["renewal", "mod.eraRenewal"], ["pre-renewal", "mod.eraPrerenewal"]]) {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = t(k);
      era.appendChild(opt);
    }
    grid.appendChild(field("mod.era", bind(era, "meta.era")));
    panel.appendChild(grid);

    // Boutons d'action.
    const actions = document.createElement("div");
    actions.className = "actions";

    const btnNew = document.createElement("button");
    btnNew.textContent = t("mod.new");
    btnNew.addEventListener("click", () => state.replace(newProject()));
    actions.appendChild(btnNew);

    // Import ZIP (JSZip) : lit les fichiers texte, parse mod.json.
    const zipInput = document.createElement("input");
    zipInput.type = "file";
    zipInput.accept = ".zip";
    zipInput.hidden = true;
    const btnZip = document.createElement("button");
    btnZip.textContent = t("mod.importZip");
    btnZip.addEventListener("click", () => zipInput.click());
    zipInput.addEventListener("change", async () => {
      if (zipInput.files[0]) await importZip(zipInput.files[0]);
      // CORRECTION (audit #4) : reinitialiser pour pouvoir re-importer
      // le meme fichier.
      zipInput.value = "";
    });
    actions.appendChild(btnZip);
    actions.appendChild(zipInput);

    // Import dossier (webkitdirectory, supporte par tous les navigateurs reels).
    const dirInput = document.createElement("input");
    dirInput.type = "file";
    dirInput.webkitdirectory = true;
    dirInput.hidden = true;
    const btnDir = document.createElement("button");
    btnDir.textContent = t("mod.importFolder");
    btnDir.addEventListener("click", () => dirInput.click());
    dirInput.addEventListener("change", () => {
      importFolder(dirInput.files);
      dirInput.value = "";
    });
    actions.appendChild(btnDir);
    actions.appendChild(dirInput);

    const btnSave = document.createElement("button");
    btnSave.textContent = t("mod.saveProject");
    btnSave.addEventListener("click", saveProjectJson);
    actions.appendChild(btnSave);

    // Charger le mod d'exemple (projet pre-rempli, exportable sans erreur).
    const btnDemo = document.createElement("button");
    btnDemo.textContent = t("common.demo", "Charger le mod d'exemple");
    btnDemo.addEventListener("click", () => {
      state.update((p) => Object.assign(p, demoProject()));
    });
    actions.appendChild(btnDemo);

    panel.appendChild(actions);

    const info = document.createElement("div");
    info.className = "hint";
    panel.appendChild(info);

    el.appendChild(panel);

    // CORRECTION (audit, robustesse) : le compteur et les champs suivent le
    // store (import, annuler, nouveau) sans re-render complet de l'onglet.
    const inputs = [nameInput, ...grid.querySelectorAll("input, select, textarea")]
      .filter((x) => x !== nameInput);
    const unsub = state.subscribe(refresh);
    el.addEventListener("DOMNodeRemoved", () => {}, { once: true });
    // Nettoyage simple : decharger l'abonnement quand l'onglet est remplace.
    const observer = new MutationObserver(() => {
      if (!document.contains(panel)) { unsub(); observer.disconnect(); }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    refresh();

    function refresh() {
      const p = state.get();
      nameInput.value = p.meta.name;
      checkName();
      const byPath = {
        "meta.version": p.meta.version,
        "meta.author": p.meta.author,
        "meta.description": p.meta.description,
        "meta.requiresApp": p.meta.requiresApp,
        "meta.era": p.meta.era,
      };
      inputs.forEach((inp) => {
        // On re-synchronise uniquement les champs non en cours d'edition.
        if (document.activeElement !== inp) inp.value = byPathFor(inp);
      });
      function byPathFor(inp) {
        if (inp === desc) return p.meta.description;
        if (inp === app) return p.meta.requiresApp;
        if (inp === era) return p.meta.era;
        if (inp === grid.querySelector("input")) return p.meta.version;
        return p.meta.author;
      }
      const n = Object.keys(p.rawFiles || {}).length;
      info.textContent = n ? t("mod.importedFiles") + " : " + n : "";
    }

    // ---- helpers d'import ----

    const TEXT_EXT = /\.(json|yml|yaml|txt|lua|lub|js|mjs|md|html|css|csv)$/i;

    function metaFromModJson(modJson) {
      return {
        name: String(modJson.name || "mon-mod"),
        version: String(modJson.version || "1.0.0"),
        author: String(modJson.author || ""),
        description: String(modJson.description || ""),
        requiresApp: String((modJson.requires && modJson.requires.app) || ">=1.0.6"),
        era: String((modJson.requires && modJson.requires.era) || "any"),
      };
    }

    async function importZip(file) {
      try {
        const zip = await window.JSZip.loadAsync(file);
        const entries = Object.values(zip.files).filter((f) => !f.dir);
        // L'archive doit contenir un unique dossier racine (regle de l'app),
        // ou les fichiers directement a la racine.
        const tops = new Set(entries.map((f) => f.name.split("/")[0]));
        const strip = tops.size === 1 && entries.some((f) => f.name.includes("/")) ? 1 : 0;
        // CORRECTION (audit #4) : detection du mod.json apreur de prefixe,
        // sans regex fragile.
        const rels = entries.map((f) => f.name.split("/").slice(strip).join("/"));
        const idx = rels.indexOf("mod.json");
        if (idx === -1) { alert(t("mod.importNoModJson")); return; }
        const rawFiles = {};
        for (let i = 0; i < entries.length; i++) {
          const rel = rels[i];
          if (!rel || rel.startsWith("/") || rel.includes("..")) continue;
          if (i === idx) continue; // mod.json : conserve via rawFiles ci-dessous
          if (!TEXT_EXT.test(rel)) continue;
          rawFiles[rel] = await entries[i].async("string");
        }
        // mod.json importe conserve verbatim (audit #5) tant que meta n'est
        // pas editee : on le stocke aussi en brut.
        rawFiles["mod.json"] = await entries[idx].async("string");
        state.replace({ ...newProject(), meta: metaFromModJson(JSON.parse(rawFiles["mod.json"])), rawFiles });
      } catch {
        alert(t("mod.importBadZip"));
      }
    }

    function importFolder(fileList) {
      const rawFiles = {};
      let sawModJson = false;
      let pending = 0;
      let done = 0;
      // CORRECTION (audit #4) : plus de setTimeout arbitraire ; on finalise
      // quand tous les FileReader ont repondu.
      function finalize() {
        if (!sawModJson) { alert(t("mod.importNoModJson")); return; }
        let modJson = {};
        try { modJson = JSON.parse(rawFiles["mod.json"] || "{}"); } catch { /* garde le defaut */ }
        state.replace({ ...newProject(), meta: metaFromModJson(modJson), rawFiles });
      }
      for (const f of fileList) {
        // webkitRelativePath : "<dossier>/<chemin...>" ; on retire le 1er segment.
        const rel = f.webkitRelativePath.split("/").slice(1).join("/");
        if (!rel || rel.includes("..")) continue;
        if (rel === "mod.json") sawModJson = true;
        if (rel === "mod.json" || !TEXT_EXT.test(rel) || f.size > 1024 * 1024) continue;
        pending++;
        const reader = new FileReader();
        reader.onload = () => { rawFiles[rel] = String(reader.result); if (++done === pending) finalize(); };
        reader.onerror = () => { if (++done === pending) finalize(); };
        reader.readAsText(f);
      }
      if (pending === 0) finalize();
    }

    function saveProjectJson() {
      const blob = new Blob([JSON.stringify(state.get(), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = (state.get().meta.name || "projet") + ".romc.json";
      a.click();
      URL.revokeObjectURL(url);
    }
  },
};
