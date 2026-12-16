// Onglet Client : choisit le modele de plugin client (client/index.js).
// Formats verifies : examples/mods/client-api/client/index.js et
// patches/client/ExtensionRuntime.mjs (api.server.request).
import { state } from "../state.js";
import { h, field, select, previewBlock } from "../form.js";
import { generateClientPlugin } from "../../../src/generate/clientplugin.js";

export const clientTab = {
  render(el) {
    const panel = h("div", { class: "panel" });
    const prev = previewBlock("common.preview");
    el.appendChild(panel); el.appendChild(prev.el);

    function draw() {
      panel.textContent = "";
      panel.appendChild(h("h2", { text: "Plugin client (client/index.js)" }));
      const client = state.get().client || {};
      panel.appendChild(field("Modele", select(client.model || "", [
        { v: "", l: "Aucun" },
        { v: "counter", l: "Compteur de cartes (exemple officiel adapte)" },
        { v: "infowindow", l: "Petite fenetre d'information (api.ui.window)" },
        { v: "request", l: "Requete serveur (api.server.request)" },
      ], (v) => { state.update((p) => { p.client = v ? { model: v } : null; }); draw(); })));
      panel.appendChild(h("p", { class: "hint", text: "client/index.js est charge au demarrage de l'application (redemarrage complet). Verifier la console de l'application." }));
      const m = client.model;
      prev.update(m ? generateClientPlugin(m) : "");
    }
    draw();
  },
};
