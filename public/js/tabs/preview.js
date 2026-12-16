// Onglet Apercu & Validation : arbre des fichiers generes, edition manuelle
// (overrides), resultats de validateProject.
import { state } from "../state.js";
import { h } from "../form.js";
import { buildModFiles } from "../../../src/buildMod.js";
import { validateProject } from "../../../src/validate.js";

export const previewTab = {
  render(el) {
    const split = h("div", { class: "split" });
    const left = h("div", { class: "panel" });
    const right = h("div", { class: "panel" });
    const val = h("div", { class: "panel" });
    split.appendChild(left); split.appendChild(right);
    el.appendChild(split); el.appendChild(val);
    let selected = null;

    function draw() {
      const p = state.get();
      const { files, todos } = buildModFiles(p);

      left.textContent = "";
      left.appendChild(h("h2", { text: "Fichiers generes" }));
      const ul = h("ul", { class: "filelist" });
      for (const path of Object.keys(files).sort()) {
        const li = h("li", { text: path + (todos.includes(path) ? " (TODO non verifie)" : "") });
        if (path === selected) li.classList.add("active");
        li.addEventListener("click", () => { selected = path; draw(); });
        ul.appendChild(li);
      }
      left.appendChild(ul);

      right.textContent = "";
      right.appendChild(h("h2", { text: selected || "Selectionner un fichier" }));
      if (selected && files[selected] !== undefined) {
        const ta = h("textarea", { rows: "18", style: "width:100%; font-family: ui-monospace, monospace;" });
        ta.value = files[selected];
        ta.addEventListener("change", () => {
          state.update((p2) => { p2.overrides = p2.overrides || {}; p2.overrides[selected] = ta.value; });
          draw();
        });
        right.appendChild(ta);
        right.appendChild(h("div", { class: "actions" }, h("button", { text: "Revenir au contenu genere", onclick: () => { state.update((p2) => { if (p2.overrides) delete p2.overrides[selected]; }); draw(); } })));
      }

      val.textContent = "";
      val.appendChild(h("h2", { text: "Validation" }));
      const res = validateProject(p);
      if (!res.errors.length && !res.warnings.length) val.appendChild(h("p", { text: "Aucun probleme detecte." }));
      for (const e of res.errors) val.appendChild(h("p", { class: "err", text: "ERREUR : " + e }));
      for (const w of res.warnings) val.appendChild(h("p", { class: "warn", text: "Avertissement : " + w }));
    }
    draw();
  },
};
