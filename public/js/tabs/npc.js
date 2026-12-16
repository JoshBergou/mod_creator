// Onglet NPC : liste, formulaires par modele, apercu live colore.
// Modeles : parle (verifie), vendeur (TODO: non verifie), quete (renvoie au
// generateur de quetes, verifie), teleporteur (verifie), soigneur (TODO).
import { state } from "../state.js";
import { t } from "../i18n.js";
import { uid, h, field, input, select, previewBlock, highlightCode } from "../form.js";
import { buildNpcScript } from "../../../src/generate/npcscript.js";

export const npcTab = {
  render(el) {
    const listDiv = h("div");
    const formDiv = h("div", { class: "panel" });
    const preview = previewBlock("common.preview");
    el.appendChild(listDiv);
    el.appendChild(formDiv);
    el.appendChild(preview.el);

    let currentId = (state.get().npcs || [])[0] && state.get().npcs[0].id;

    function current() {
      return (state.get().npcs || []).find((n) => n.id === currentId);
    }

    function drawList() {
      listDiv.textContent = "";
      const panel = h("section", { class: "panel" }, h("h2", { text: "NPC" }));
      const npcs = state.get().npcs || [];
      if (!npcs.length) panel.appendChild(h("p", { class: "hint", text: t("common.empty", "Aucun element pour le moment.") }));
      npcs.forEach((n) => {
        const b = h("button", { text: `${n.name}#${n.tag} (${n.model})`, onclick: () => { currentId = n.id; drawList(); drawForm(); drawPreview(); } });
        if (n.id === currentId) b.classList.add("primary");
        panel.appendChild(b);
      });
      panel.appendChild(h("div", { class: "actions" },
        h("button", { class: "primary", text: "+ " + t("common.add", "Ajouter"), onclick: addNpc })));
      listDiv.appendChild(panel);
    }

    function addNpc() {
      const npc = { id: uid(), model: "talk", name: "Guide", tag: "ro", map: "prontera", x: 150, y: 190, facing: 4, sprite: "4_F_KAFRA1", dialogues: [{ text: "Bonjour !" }] };
      state.update((p) => p.npcs.push(npc));
      currentId = npc.id;
      drawList(); drawForm(); drawPreview();
    }

    function drawForm() {
      formDiv.textContent = "";
      const npc = current();
      if (!npc) return;
      const save = () => drawPreview();
      const upd = (k, v) => state.update((p) => { const n = p.npcs.find((x) => x.id === npc.id); n[k] = v; });

      const grid = h("div", { class: "grid" });
      grid.appendChild(field("Modele", select(npc.model, [
        { v: "talk", l: "PNJ qui parle" }, { v: "shop", l: "Vendeur (shop) - TODO non verifie" },
        { v: "quest", l: "Donneur de quete" }, { v: "warp", l: "Teleporteur" }, { v: "heal", l: "Soigneur - TODO non verifie" },
      ], (v) => { upd("model", v); drawForm(); save(); })));
      grid.appendChild(field("Nom", input(npc.name, (v) => upd("name", v))));
      grid.appendChild(field("Tag (#)", input(npc.tag, (v) => upd("tag", v))));
      grid.appendChild(field("Carte", input(npc.map, (v) => upd("map", v))));
      grid.appendChild(field("X", input(npc.x, (v) => upd("x", Number(v) || 0), "number")));
      grid.appendChild(field("Y", input(npc.y, (v) => upd("y", Number(v) || 0), "number")));
      grid.appendChild(field("Direction", input(npc.facing, (v) => upd("facing", Number(v) || 0), "number")));
      grid.appendChild(field("Sprite", input(npc.sprite, (v) => upd("sprite", v))));

      if (npc.model === "quest") {
        const quests = state.get().quests || [];
        grid.appendChild(field("Quete", select(npc.questId, quests.map((q) => ({ v: String(q.id), l: q.id + " - " + q.title })), (v) => upd("questId", v))));
      }
      if (npc.model === "warp") {
        grid.appendChild(field("Carte destination", input(npc.destMap, (v) => upd("destMap", v))));
        grid.appendChild(field("X destination", input(npc.destX, (v) => upd("destX", Number(v) || 0), "number")));
        grid.appendChild(field("Y destination", input(npc.destY, (v) => upd("destY", Number(v) || 0), "number")));
      }
      formDiv.appendChild(grid);

      // Dialogues : lignes de texte + menu optionnel.
      const dlg = h("div");
      (npc.dialogues || []).forEach((d, i) => {
        const box = h("div", { class: "panel" });
        box.appendChild(field("Texte " + (i + 1), input(d.text, (v) => { state.update((p) => { p.npcs.find((x) => x.id === npc.id).dialogues[i].text = v; }); save(); })));
        const menu = d.menu || {};
        box.appendChild(field("Question du menu (optionnel)", input(menu.question, (v) => { state.update((p) => { const n = p.npcs.find((x) => x.id === npc.id); n.dialogues[i].menu = n.dialogues[i].menu || { options: [], answers: [] }; n.dialogues[i].menu.question = v; }); save(); })));
        box.appendChild(field("Options (separees par ;)", input((menu.options || []).join(";"), (v) => { state.update((p) => { const n = p.npcs.find((x) => x.id === npc.id); n.dialogues[i].menu = n.dialogues[i].menu || { options: [], answers: [] }; n.dialogues[i].menu.options = v.split(";").filter(Boolean); }); save(); })));
        box.appendChild(field("Reponses (meme ordre, ;)", input((menu.answers || []).join(";"), (v) => { state.update((p) => { const n = p.npcs.find((x) => x.id === npc.id); n.dialogues[i].menu = n.dialogues[i].menu || { options: [], answers: [] }; n.dialogues[i].menu.answers = v.split(";"); }); save(); })));
        dlg.appendChild(box);
      });
      formDiv.appendChild(dlg);

      formDiv.appendChild(h("div", { class: "actions" },
        h("button", { text: "+ dialogue", onclick: () => { state.update((p) => { p.npcs.find((x) => x.id === npc.id).dialogues.push({ text: "..." }); }); drawForm(); save(); } }),
        h("button", { text: t("common.remove", "Supprimer"), onclick: () => { state.update((p) => { p.npcs = p.npcs.filter((x) => x.id !== npc.id); }); currentId = (state.get().npcs || [])[0] && state.get().npcs[0].id; drawList(); drawForm(); drawPreview(); } })));
    }

    function drawPreview() {
      const npc = current();
      preview.update(npc ? buildNpcScript(npc, state.get()) : "");
    }

    drawList(); drawForm(); drawPreview();
  },
};
