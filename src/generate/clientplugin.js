// Genere client/index.js.
// PREUVES : examples/mods/client-api/client/index.js (initialize(parameters,
// api), api.version === 1, api.on('map:enter'/'map:leave'), api.snapshot(),
// api.cleanup). api.ui.window et api.server.request : signatures lues dans
// le code du depot (patches/client/), notees comme verifiees dans les notes
// de session ; les appels secondaires (win.close) restent prudents.
export function generateClientPlugin(model) {
  if (model === "infowindow") {
    return [
      "// Petite fenetre d'information dans le jeu (api.ui.window).",
      "export default function initialize(parameters, api) {",
      "  if (api?.version !== 1) throw new Error(\"Ce plugin requiert l'API client 1\");",
      "  const win = api.ui.window({ id: \"romc-info\", title: \"Informations\", width: 260, height: 140 });",
      "  // TODO: non verifie : cycle de vie exact de la fenetre (close) a confirmer.",
      "  if (win && win.body) win.body.textContent = String(parameters && parameters.text || \"RO Mod Creator\");",
      "  api.cleanup(function () { if (win && win.close) win.close(); });",
      "}",
      "",
    ].join("\n");
  }
  if (model === "request") {
    return [
      "// Pont serveur : api.server.request(command, text, options) -> Promise.",
      "// Signature verifiee dans patches/client/ExtensionRuntime.mjs : command",
      "// 2-24 car. minuscules, text 1 ligne <= 200 car., timeout 500-30000 ms.",
      "// Cote serveur : bindatcmd + dispbottom \"@@reply <rid> 1/1 <ligne>\".",
      "export default function initialize(parameters, api) {",
      "  if (api?.version !== 1) throw new Error(\"Ce plugin requiert l'API client 1\");",
      "  async function ask() {",
      "    // TODO: non verifie : le bindatcmd cote NPC doit exister pour repondre.",
      "    const reply = await api.server.request(\"romcquery\", \"ping\", { timeout: 5000 });",
      "    return reply;",
      "  }",
      "  api.cleanup(function () { /* rien a liberer */ });",
      "  return { ask };",
      "}",
      "",
    ].join("\n");
  }
  // Compteur en coin d'ecran : adapte de l'exemple officiel client-api.
  return [
    "// Compteur de cartes visitees, coin d'ecran (adapte de client-api).",
    "export default function initialize(parameters, api) {",
    "  if (api?.version !== 1) throw new Error(\"Ce plugin requiert l'API client 1\");",
    "  let count = 0;",
    "  const label = document.createElement(\"output\");",
    "  label.style.cssText = \"position:fixed;bottom:8px;right:8px;color:white;background:#222c;padding:8px;pointer-events:none;z-index:1000\";",
    "  document.body.append(label);",
    "  const update = function () { label.textContent = String(count); };",
    "  api.on(\"map:enter\", function () { count += 1; update(); label.hidden = false; });",
    "  api.on(\"map:leave\", function () { label.hidden = true; });",
    "  label.hidden = !api.snapshot().map;",
    "  api.cleanup(function () { label.remove(); });",
    "}",
    "",
  ].join("\n");
}
