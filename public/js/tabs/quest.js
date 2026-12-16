// Onglet Quete : modeles tuer/apporter/parler, enchainement via nextQuestId,
// recompenses ; genere quest_db.yml + script NPC + .lub (formats verifies).
import { state } from "../state.js";
import { h, field, input, select, previewBlock } from "../form.js";
import { generateQuestDb } from "../../../src/generate/questdb.js";
import { buildQuestScript } from "../../../src/generate/npcscript.js";

export const questTab = {
  render(el) {
    const listDiv = h("div");
    const formDiv = h("div", { class: "panel" });
    const prevDb = previewBlock("common.preview");
    const prevNpc = previewBlock("common.preview");
    el.appendChild(listDiv); el.appendChild(formDiv);
    el.appendChild(prevDb.el); el.appendChild(prevNpc.el);

    let sel = (state.get().quests || [])[0];
    const current = () => (state.get().quests || []).find((q) => sel && q.id === sel.id);

    function drawList() {
      listDiv.textContent = "";
      const panel = h("section", { class: "panel" }, h("h2", { text: "Quetes" }));
      for (const q of state.get().quests || []) {
        const b = h("button", { text: `${q.id} ${q.title}`, onclick: () => { sel = q; drawList(); drawForm(); drawPreview(); } });
        if (sel && q.id === sel.id) b.classList.add("primary");
        panel.appendChild(b);
      }
      panel.appendChild(h("div", { class: "actions" }, h("button", { class: "primary", text: "+ Quete", onclick: addQuest })));
      listDiv.appendChild(panel);
    }

    function addQuest() {
      const q = { id: 105001, title: "Nouvelle quete", type: "hunt", map: "prontera", x: 150, y: 185, facing: 4, npcName: "PNJ", npcTag: "q", sprite: "4_F_KAFRA1", targets: [{ mob: "PORING", count: 10 }], rewardItems: [], dialogues: [{ text: "Aide-moi !" }] };
      const taken = new Set((state.get().quests || []).map((x) => Number(x.id)));
      for (let id = 105001; id <= 199999; id++) if (!taken.has(id)) { q.id = id; break; }
      state.update((p) => p.quests.push(q));
      sel = q; drawList(); drawForm(); drawPreview();
    }

    function drawForm() {
      formDiv.textContent = "";
      const q = current();
      if (!q) return;
      const upd = (k, v) => state.update((p) => { p.quests.find((x) => x.id === q.id)[k] = v; });
      const num = (k, label) => field(label, input(q[k], (v) => upd(k, Number(v) || 0), "number"));
      const grid = h("div", { class: "grid" });
      grid.appendChild(num("id", "ID quete"));
      grid.appendChild(field("Titre", input(q.title, (v) => upd("title", v))));
      grid.appendChild(field("Modele", select(q.type, [
        { v: "hunt", l: "Tuer N monstres" }, { v: "bring", l: "Apporter un objet" }, { v: "talk", l: "Parler a un PNJ" },
      ], (v) => { upd("type", v); drawForm(); drawPreview(); })));
      grid.appendChild(field("PNJ : nom", input(q.npcName, (v) => upd("npcName", v))));
      grid.appendChild(field("PNJ : tag", input(q.npcTag, (v) => upd("npcTag", v))));
      grid.appendChild(field("Carte", input(q.map, (v) => upd("map", v))));
      grid.appendChild(num("x", "X"));
      grid.appendChild(num("y", "Y"));
      grid.appendChild(num("facing", "Direction"));
      grid.appendChild(field("Sprite", input(q.sprite, (v) => upd("sprite", v))));
      grid.appendChild(field("TimeLimit (optionnel)", input(q.timeLimit, (v) => upd("timeLimit", v)), "ex : +2h, 4h, 7d 4h"));
      grid.appendChild(field("Etape suivante (id) : changequest", input(q.nextQuestId, (v) => upd("nextQuestId", Number(v) || 0), "number")));
      if (q.type === "bring") {
        grid.appendChild(field("Objet a apporter (AegisName)", input(q.bringItem, (v) => upd("bringItem", v))));
        grid.appendChild(num("bringCount", "Quantite"));
      }
      grid.appendChild(num("rewardBaseExp", "Recompense EXP base"));
      grid.appendChild(num("rewardJobExp", "Recompense EXP job"));
      grid.appendChild(num("rewardZeny", "Recompense zeny"));
      formDiv.appendChild(grid);

      // Cibles de chasse
      if (q.type === "hunt") {
        const targets = q.targets || [];
        const table = h("table", { class: "editor" });
        table.appendChild(h("tr", {}, h("th", { text: "Mob (AegisName)" }), h("th", { text: "Nombre" }), h("th")));
        targets.forEach((tg, i) => {
          const tr = h("tr");
          const td1 = h("td");
          td1.appendChild(input(tg.mob, (v) => { state.update((p) => { p.quests.find((x) => x.id === q.id).targets[i].mob = v; }); drawPreview(); }));
          tr.appendChild(td1);
          const td2 = h("td");
          td2.appendChild(input(tg.count, (v) => { state.update((p) => { p.quests.find((x) => x.id === q.id).targets[i].count = Number(v) || 1; }); drawPreview(); }));
          tr.appendChild(td2);
          tr.appendChild(h("td", {}, h("button", { text: "x", onclick: () => { state.update((p) => { p.quests.find((x) => x.id === q.id).targets.splice(i, 1); }); drawForm(); drawPreview(); } })));
          table.appendChild(tr);
        });
        formDiv.appendChild(table);
        formDiv.appendChild(h("div", { class: "actions" }, h("button", { text: "+ cible", onclick: () => { state.update((p) => { const x = p.quests.find((y) => y.id === q.id); x.targets = x.targets || []; x.targets.push({ mob: "PORING", count: 1 }); }); drawForm(); drawPreview(); } })));
      }

      // Recompenses en objets
      const rewards = q.rewardItems || [];
      const rtable = h("table", { class: "editor" });
      rtable.appendChild(h("tr", {}, h("th", { text: "Objet (AegisName)" }), h("th", { text: "Nombre" }), h("th")));
      rewards.forEach((r, i) => {
        const tr = h("tr");
        const td1 = h("td");
        td1.appendChild(input(r.item, (v) => { state.update((p) => { p.quests.find((x) => x.id === q.id).rewardItems[i].item = v; }); drawPreview(); }));
        tr.appendChild(td1);
        const td2 = h("td");
        td2.appendChild(input(r.count, (v) => { state.update((p) => { p.quests.find((x) => x.id === q.id).rewardItems[i].count = Number(v) || 1; }); drawPreview(); }));
        tr.appendChild(td2);
        tr.appendChild(h("td", {}, h("button", { text: "x", onclick: () => { state.update((p) => { p.quests.find((x) => x.id === q.id).rewardItems.splice(i, 1); }); drawForm(); drawPreview(); } })));
        rtable.appendChild(tr);
      });
      formDiv.appendChild(rtable);
      formDiv.appendChild(h("div", { class: "actions" }, h("button", { text: "+ recompense", onclick: () => { state.update((p) => { const x = p.quests.find((y) => y.id === q.id); x.rewardItems = x.rewardItems || []; x.rewardItems.push({ item: "", count: 1 }); }); drawForm(); drawPreview(); } })));

      // Dialogues
      const dlg = h("div");
      (q.dialogues || []).forEach((d, i) => {
        const box = h("div", { class: "panel" });
        box.appendChild(field("Texte " + (i + 1), input(d.text, (v) => { state.update((p) => { p.quests.find((x) => x.id === q.id).dialogues[i].text = v; }); drawPreview(); })));
        dlg.appendChild(box);
      });
      formDiv.appendChild(dlg);
      formDiv.appendChild(h("div", { class: "actions" },
        h("button", { text: "+ dialogue", onclick: () => { state.update((p) => { p.quests.find((x) => x.id === q.id).dialogues.push({ text: "..." }); }); drawForm(); drawPreview(); } }),
        h("button", { text: "Supprimer", onclick: () => { state.update((p) => { p.quests = p.quests.filter((x) => x.id !== q.id); }); sel = (state.get().quests || [])[0]; drawList(); drawForm(); drawPreview(); } })));
    }

    function drawPreview() {
      const p = state.get();
      prevDb.update(generateQuestDb(p.quests || []));
      const q = current();
      prevNpc.update(q ? buildQuestScript(q) : "");
    }
    drawList(); drawForm(); drawPreview();
  },
};
