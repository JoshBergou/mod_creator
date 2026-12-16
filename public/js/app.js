// Point d'entree : onglets, langue, Annuler/Retablir, autosauvegarde.
import { state } from "./state.js";
import { initI18n, t, applyStatic } from "./i18n.js";
import { modTab } from "./tabs/mod.js";
import { npcTab } from "./tabs/npc.js";
import { mobTab } from "./tabs/mob.js";
import { itemTab } from "./tabs/item.js";
import { skillTab } from "./tabs/skill.js";
import { grfTab } from "./tabs/grf.js";
import { questTab } from "./tabs/quest.js";
import { clientTab } from "./tabs/client.js";
import { previewTab } from "./tabs/preview.js";
import { exportTab } from "./tabs/export.js";

const TABS = [
  { id: "mod", label: "tabs.mod", tab: modTab },
  { id: "npc", label: "tabs.npc", tab: npcTab },
  { id: "mob", label: "tabs.mob", tab: mobTab },
  { id: "item", label: "tabs.item", tab: itemTab },
  { id: "skill", label: "tabs.skill", tab: skillTab },
  { id: "grf", label: "tabs.grf", tab: grfTab },
  { id: "quest", label: "tabs.quest", tab: questTab },
  { id: "client", label: "tabs.client", tab: clientTab },
  { id: "preview", label: "tabs.preview", tab: previewTab },
  { id: "export", label: "tabs.export", tab: exportTab },
];

let currentId = "mod";
const bar = document.getElementById("tab-bar");
const content = document.getElementById("tab-content");
const buttons = {};

function show(id) {
  currentId = id;
  [...bar.children].forEach((b) => b.classList.toggle("active", b.dataset.id === id));
  content.textContent = "";
  TABS.find((x) => x.id === id).tab.render(content);
}

async function boot() {
  try {
    const select = document.getElementById("lang-select");
    select.value = localStorage.getItem("romc.lang") || "fr";
    await initI18n(select.value);
    select.addEventListener("change", async () => {
      await initI18n(select.value);
      TABS.forEach((tb) => { if (buttons[tb.id]) buttons[tb.id].textContent = t(tb.label); });
      applyStatic();
      show(currentId);
    });

    for (const tab of TABS) {
      const b = document.createElement("button");
      b.textContent = t(tab.label);
      b.dataset.id = tab.id;
      b.setAttribute("role", "tab");
      b.addEventListener("click", () => show(tab.id));
      bar.appendChild(b);
      buttons[tab.id] = b;
    }
    show(currentId);

    document.getElementById("btn-undo").addEventListener("click", () => { state.undo(); show(currentId); });
    document.getElementById("btn-redo").addEventListener("click", () => { state.redo(); show(currentId); });

    const statusEl = document.getElementById("save-status");
    setInterval(() => {
      const at = state.lastSavedAt();
      statusEl.textContent = at ? t("status.savedAt") + " " + new Date(at).toLocaleTimeString() : t("status.autosave");
    }, 1000);
  } catch (e) {
    showBootError((e && e.message) || String(e));
  }
}

function showBootError(msg) {
  const el = document.getElementById("boot-error");
  if (!el) return;
  el.style.display = "block";
  el.textContent = "Erreur au chargement de l'interface : " + msg;
}

boot();
