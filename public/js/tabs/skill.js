// Onglet Skill : (A) arbre de classe existante (skill_tree.yml, verifie),
// (B) skills personnalises (skill_db.yml + lua/, verifies).
import { state } from "../state.js";
import { uid, h, field, input, select, previewBlock } from "../form.js";
import { generateSkillDb, generateSkillTreeYml, generateSkillLua } from "../../../src/generate/skilldb.js";

export const skillTab = {
  render(el) {
    const treeDiv = h("div", { class: "panel" });
    const skillDiv = h("div", { class: "panel" });
    const prevDb = previewBlock("common.preview");
    const prevTree = previewBlock("common.preview");
    const prevLua = previewBlock("common.preview");
    el.appendChild(treeDiv); el.appendChild(skillDiv);
    el.appendChild(prevDb.el); el.appendChild(prevTree.el); el.appendChild(prevLua.el);

    // ---- A. Ajouter des skills a une classe existante (sans nouvelle classe) ----
    let treeSel = (state.get().skillTree || [])[0];
    function drawTree() {
      treeDiv.textContent = "";
      treeDiv.appendChild(h("h2", { text: "Arbre : ajouter a une classe existante" }));
      const entries = state.get().skillTree || [];
      const list = h("div");
      entries.forEach((e, i) => {
        const row = h("div", { class: "actions" });
        row.appendChild(input(e.job, (v) => state.update((p) => { p.skillTree[i].job = v; })));
        row.appendChild(input(e.name, (v) => state.update((p) => { p.skillTree[i].name = v; })));
        row.appendChild(input(e.maxLevel, (v) => state.update((p) => { p.skillTree[i].maxLevel = Number(v) || 0; }), "number"));
        row.appendChild(input((e.requires || []).map((r) => r.name + ":" + r.level).join(";"), (v) => {
          state.update((p) => {
            p.skillTree[i].requires = v.split(";").filter(Boolean).map((s) => { const [name, level] = s.split(":"); return { name: (name || "").trim(), level: Number(level) || 0 }; });
          });
        }));
        row.appendChild(h("button", { text: "x", onclick: () => { state.update((p) => { p.skillTree.splice(i, 1); }); drawTree(); drawPreview(); } }));
        list.appendChild(row);
      });
      treeDiv.appendChild(list);
      treeDiv.appendChild(h("div", { class: "actions" },
        h("button", { class: "primary", text: "+ entree d'arbre", onclick: () => { state.update((p) => p.skillTree.push({ job: "Swordsman", name: "", maxLevel: 10, requires: [] })); drawTree(); drawPreview(); } }),
        h("p", { class: "hint", text: "Classe (ex : Swordsman), skill (AegisName), niveau max (0 = retire), prerequis NOM:niveau separes par ;" })));
    }

    // ---- B. Skills personnalises ----
    let skillSel = (state.get().skills || [])[0];
    const current = () => (state.get().skills || []).find((s) => s.id === (skillSel && skillSel.id));
    function drawSkills() {
      skillDiv.textContent = "";
      skillDiv.appendChild(h("h2", { text: "Skills personnalises" }));
      for (const s of state.get().skills || []) {
        const b = h("button", { text: `${s.id} ${s.aegis}`, onclick: () => { skillSel = s; drawSkills(); drawPreview(); } });
        if (skillSel && s.id === skillSel.id) b.classList.add("primary");
        skillDiv.appendChild(b);
      }
      const form = h("div");
      const s = current();
      if (s) {
        const upd = (k, v) => state.update((p) => { const x = p.skills.find((y) => y.id === s.id); x[k] = v; });
        const num = (k, label) => field(label, input(s[k], (v) => upd(k, Number(v) || 0), "number"));
        const grid = h("div", { class: "grid" });
        grid.appendChild(num("id", "ID (3100-4999)"));
        grid.appendChild(field("Name (AegisName)", input(s.aegis, (v) => upd("aegis", String(v).toUpperCase().replace(/[^A-Z0-9_]/g, "_")))));
        grid.appendChild(field("Description", input(s.desc, (v) => upd("desc", v))));
        grid.appendChild(num("maxLevel", "Niveau max"));
        grid.appendChild(field("Modele", select(s.model, [
          { v: "passive", l: "Passive" }, { v: "attack", l: "Degats (attaque)" }, { v: "ground", l: "Degats (zone au sol)" },
          { v: "heal", l: "Soin" }, { v: "status", l: "Statut (buff/debuff)" }, { v: "summon", l: "Invocation" },
        ], (v) => { upd("model", v); drawSkills(); drawPreview(); })));
        grid.appendChild(num("spCost", "Cout SP"));
        grid.appendChild(num("range", "Portee"));
        grid.appendChild(num("castTime", "Temps de cast ms"));
        grid.appendChild(num("afterCastActDelay", "Delai apres action ms"));
        grid.appendChild(num("cooldown", "Cooldown ms"));
        grid.appendChild(num("ratio", "Ratio/degats par niveau"));
        grid.appendChild(num("healAmount", "Soin par niveau"));
        grid.appendChild(field("Nom du statut", input(s.statusName, (v) => upd("statusName", v))));
        grid.appendChild(field("Icone EFST du statut", input(s.statusIcon, (v) => upd("statusIcon", v))));
        grid.appendChild(num("statusDuration", "Duree statut ms"));
        grid.appendChild(field("AegisName du mob invoque", input(s.summonMob, (v) => upd("summonMob", v))));
        form.appendChild(grid);
        form.appendChild(h("div", { class: "actions" },
          h("button", { text: "Supprimer", onclick: () => { state.update((p) => { p.skills = p.skills.filter((x) => x.id !== s.id); }); skillSel = (state.get().skills || [])[0]; drawSkills(); drawPreview(); } })));
      }
      skillDiv.appendChild(form);
      skillDiv.appendChild(h("div", { class: "actions" }, h("button", { class: "primary", text: "+ Skill", onclick: () => {
        const taken = new Set((state.get().skills || []).map((x) => Number(x.id)));
        let nid = 3100; for (let id = 3100; id <= 4999; id++) if (!taken.has(id)) { nid = id; break; }
        const s = { id: nid, aegis: "DEMO_SKILL", desc: "Skill de demo", maxLevel: 5, model: "attack", spCost: 20, range: 1, ratio: 60 };
        state.update((p) => p.skills.push(s));
        skillSel = s; drawSkills(); drawPreview();
      } })));
    }

    function drawPreview() {
      const p = state.get();
      prevDb.update(generateSkillDb(p.skills || []));
      prevTree.update(generateSkillTreeYml(p.skillTree || []));
      prevLua.update(generateSkillLua(p.skills || []));
    }
    drawTree(); drawSkills(); drawPreview();
  },
};
