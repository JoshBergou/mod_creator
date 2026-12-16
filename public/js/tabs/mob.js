// Onglet Mob : formulaire, drops, duplication, reglages rapides, apercu.
import { state } from "../state.js";
import { uid, h, field, input, previewBlock } from "../form.js";
import { generateMobDb } from "../../../src/generate/mobdb.js";

export const mobTab = {
  render(el) {
    const listDiv = h("div");
    const formDiv = h("div", { class: "panel" });
    const preview = previewBlock("common.preview");
    el.appendChild(listDiv); el.appendChild(formDiv); el.appendChild(preview.el);

    let currentId = (state.get().mobs || [])[0] && state.get().mobs[0].id;
    const current = () => (state.get().mobs || []).find((m) => m.id === currentId);

    function drawList() {
      listDiv.textContent = "";
      const panel = h("section", { class: "panel" }, h("h2", { text: "Mobs" }));
      for (const m of state.get().mobs || []) {
        const b = h("button", { text: `${m.id} ${m.aegis}`, onclick: () => { currentId = m.id; drawList(); drawForm(); drawPreview(); } });
        if (m.id === currentId) b.classList.add("primary");
        panel.appendChild(b);
      }
      panel.appendChild(h("div", { class: "actions" },
        h("button", { class: "primary", text: "+ Mob", onclick: addMob }),
        h("button", { text: "HP x1.5", onclick: () => { const m = current(); if (m) state.update((p) => { p.mobs.find((x) => x.id === m.id).hp = Math.round(Number(m.hp || 100) * 1.5); }); drawForm(); drawPreview(); } })));
      listDiv.appendChild(panel);
    }

    function addMob() {
      const mob = { id: 25001, aegis: "NOUVEAU_MOB", name: "Nouveau Mob", level: 10, hp: 500, drops: [] };
      // Nouvel id unique dans la plage mods, en evitant ceux deja pris.
      const taken = new Set((state.get().mobs || []).map((m) => Number(m.id)));
      for (let id = 25001; id <= 31998; id++) if (!taken.has(id)) { mob.id = id; break; }
      state.update((p) => p.mobs.push(mob));
      currentId = mob.id;
      drawList(); drawForm(); drawPreview();
    }

    function drawForm() {
      formDiv.textContent = "";
      const m = current();
      if (!m) return;
      const upd = (k, v) => state.update((p) => { p.mobs.find((x) => x.id === m.id)[k] = v; });
      const num = (k, label) => field(label, input(m[k], (v) => upd(k, Number(v) || 0), "number"));
      const grid = h("div", { class: "grid" });
      grid.appendChild(num("id", "ID (1001-3998 ou 20021-31998)"));
      grid.appendChild(field("AegisName", input(m.aegis, (v) => upd("aegis", String(v).toUpperCase().replace(/[^A-Z0-9_]/g, "_")))));
      grid.appendChild(field("Nom affiche", input(m.name, (v) => upd("name", v))));
      grid.appendChild(num("level", "Niveau"));
      grid.appendChild(num("hp", "HP"));
      grid.appendChild(num("atk", "ATK min"));
      grid.appendChild(num("atk2", "ATK max"));
      grid.appendChild(num("def", "DEF"));
      grid.appendChild(num("baseExp", "EXP base"));
      grid.appendChild(num("jobExp", "EXP job"));
      // Champs non verifies : emis avec TODO par le generateur.
      grid.appendChild(num("mdef", "MDEF (TODO non verifie)"));
      grid.appendChild(num("speed", "Vitesse (TODO non verifie)"));
      grid.appendChild(field("Race (TODO non verifie)", input(m.race, (v) => upd("race", v))));
      grid.appendChild(field("Taille (TODO non verifie)", input(m.size, (v) => upd("size", v))));
      grid.appendChild(field("Element (TODO non verifie)", input(m.element, (v) => upd("element", v))));
      formDiv.appendChild(grid);

      // Spawn optionnel (format verifie).
      const sp = m.spawn || {};
      const sg = h("div", { class: "grid" });
      sg.appendChild(field("Spawn : carte", input(sp.map, (v) => updSpawn("map", v))));
      sg.appendChild(field("Spawn : X", input(sp.x, (v) => updSpawn("x", Number(v) || 0), "number")));
      sg.appendChild(field("Spawn : Y", input(sp.y, (v) => updSpawn("y", Number(v) || 0), "number")));
      sg.appendChild(field("Spawn : quantite", input(sp.amount, (v) => updSpawn("amount", Number(v) || 1), "number")));
      sg.appendChild(field("Spawn : delai respawn ms", input(sp.delay, (v) => updSpawn("delay", Number(v) || 5000), "number")));
      formDiv.appendChild(sg);

      // Drops (Index/Item/Rate, verifie).
      const drops = m.drops || [];
      const table = h("table", { class: "editor" });
      const trh = h("tr", {}, h("th", { text: "Index" }), h("th", { text: "Item (AegisName)" }), h("th", { text: "Rate (>=1)" }), h("th"));
      table.appendChild(trh);
      drops.forEach((d, i) => {
        const tr = h("tr");
        const mk = (key, label) => { const td = h("td"); td.appendChild(input(d[key], (v) => { state.update((p) => { p.mobs.find((x) => x.id === m.id).drops[i][key] = key === "item" ? v : Number(v); }); drawPreview(); })); return td; };
        tr.appendChild(mk("index")); tr.appendChild(mk("item")); tr.appendChild(mk("rate"));
        tr.appendChild(h("td", {}, h("button", { text: "x", onclick: () => { state.update((p) => { p.mobs.find((x) => x.id === m.id).drops.splice(i, 1); }); drawForm(); drawPreview(); } })));
        table.appendChild(tr);
      });
      formDiv.appendChild(table);
      formDiv.appendChild(h("div", { class: "actions" },
        h("button", { text: "+ drop", onclick: () => { state.update((p) => { p.mobs.find((x) => x.id === m.id).drops.push({ index: "", item: "", rate: 1000 }); }); drawForm(); drawPreview(); } }),
        h("button", { text: "Dupliquer", onclick: () => {
          const taken = new Set((state.get().mobs || []).map((x) => Number(x.id)));
          let nid = 25001; for (let id = 25001; id <= 31998; id++) if (!taken.has(id)) { nid = id; break; }
          const copy = JSON.parse(JSON.stringify(m));
          copy.id = nid; copy.aegis = m.aegis + "_COPY"; copy.name = m.name + " (copie)"; copy.id2 = undefined;
          state.update((p) => p.mobs.push(copy));
          currentId = nid; drawList(); drawForm(); drawPreview();
        } }),
        h("button", { text: "Supprimer", onclick: () => { state.update((p) => { p.mobs = p.mobs.filter((x) => x.id !== m.id); }); currentId = (state.get().mobs || [])[0] && state.get().mobs[0].id; drawList(); drawForm(); drawPreview(); } })));

      function updSpawn(k, v) { state.update((p) => { const n = p.mobs.find((x) => x.id === m.id); n.spawn = n.spawn || {}; n.spawn[k] = v; }); drawPreview(); }
    }

    function drawPreview() { preview.update(generateMobDb(state.get().mobs || [])); }
    drawList(); drawForm(); drawPreview();
  },
};
