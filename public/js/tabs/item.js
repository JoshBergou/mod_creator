// Onglet Objet : formulaire item_db + info client, apercu des deux fichiers.
import { state } from "../state.js";
import { uid, h, field, input, previewBlock } from "../form.js";
import { generateItemDb, generateItemInfo } from "../../../src/generate/itemdb.js";

export const itemTab = {
  render(el) {
    const listDiv = h("div");
    const formDiv = h("div", { class: "panel" });
    const prevDb = previewBlock("common.preview");
    const prevInfo = previewBlock("common.preview");
    el.appendChild(listDiv); el.appendChild(formDiv);
    el.appendChild(prevDb.el); el.appendChild(prevInfo.el);

    let currentId = (state.get().items || [])[0] && state.get().items[0].id;
    const current = () => (state.get().items || []).find((i) => i.id === currentId);

    function drawList() {
      listDiv.textContent = "";
      const panel = h("section", { class: "panel" }, h("h2", { text: "Objets" }));
      for (const it of state.get().items || []) {
        const b = h("button", { text: `${it.id} ${it.aegis}`, onclick: () => { currentId = it.id; drawList(); drawForm(); drawPreview(); } });
        if (it.id === currentId) b.classList.add("primary");
        panel.appendChild(b);
      }
      panel.appendChild(h("div", { class: "actions" }, h("button", { class: "primary", text: "+ Objet", onclick: () => {
        const taken = new Set((state.get().items || []).map((i) => Number(i.id)));
        let nid = 50001; for (let id = 50001; id <= 99999; id++) if (!taken.has(id)) { nid = id; break; }
        const it = { id: nid, aegis: "NOUVEL_OBJET", name: "Nouvel Objet", type: "Healing", buy: 100, weight: 10, script: "itemheal rand(120,180),0;", infoDesc: [] };
        state.update((p) => p.items.push(it));
        currentId = nid; drawList(); drawForm(); drawPreview();
      } })));
      listDiv.appendChild(panel);
    }

    function drawForm() {
      formDiv.textContent = "";
      const it = current();
      if (!it) return;
      const upd = (k, v) => state.update((p) => { p.items.find((x) => x.id === it.id)[k] = v; });
      const num = (k, label) => field(label, input(it[k], (v) => upd(k, Number(v) || 0), "number"));
      const grid = h("div", { class: "grid" });
      grid.appendChild(num("id", "ID (50000-99999 conseille)"));
      grid.appendChild(field("AegisName", input(it.aegis, (v) => upd("aegis", v))));
      grid.appendChild(field("Nom affiche", input(it.name, (v) => upd("name", v))));
      grid.appendChild(field("Type", input(it.type, (v) => upd("type", v)), "ex : Healing, Weapon, Armor, Etc (exemple officiel : Healing)"));
      grid.appendChild(num("buy", "Prix d'achat"));
      grid.appendChild(num("sell", "Prix de vente (TODO non verifie)"));
      grid.appendChild(num("weight", "Poids"));
      grid.appendChild(num("atk", "ATK (TODO non verifie)"));
      grid.appendChild(num("def", "DEF (TODO non verifie)"));
      grid.appendChild(num("slots", "Emplacements (TODO non verifie)"));
      formDiv.appendChild(grid);
      const script = h("textarea", { rows: "3", style: "width:100%" });
      script.value = it.script || "";
      script.addEventListener("change", () => upd("script", script.value));
      formDiv.appendChild(field("Script d'effet (rAthena, verifie pour itemheal/bonus)", script));

      // Cote client (System/itemInfo.lua, verifie).
      const g2 = h("div", { class: "grid" });
      g2.appendChild(field("Nom client", input(it.infoName || it.name, (v) => upd("infoName", v))));
      g2.appendChild(field("Ressource (icone)", input(it.infoResource, (v) => upd("infoResource", v))));
      formDiv.appendChild(g2);
      const desc = h("textarea", { rows: "3", style: "width:100%" });
      desc.value = (it.infoDesc || []).join("\n");
      desc.addEventListener("change", () => upd("infoDesc", desc.value.split("\n")));
      formDiv.appendChild(field("Description client (une ligne par entree)", desc));

      formDiv.appendChild(h("div", { class: "actions" },
        h("button", { text: "Supprimer", onclick: () => { state.update((p) => { p.items = p.items.filter((x) => x.id !== it.id); }); currentId = (state.get().items || [])[0] && state.get().items[0].id; drawList(); drawForm(); drawPreview(); } })));
    }

    function drawPreview() {
      const items = state.get().items || [];
      prevDb.update(generateItemDb(items));
      prevInfo.update(generateItemInfo(items));
    }
    drawList(); drawForm(); drawPreview();
  },
};
