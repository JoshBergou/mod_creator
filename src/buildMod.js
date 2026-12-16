// Assemble le mod complet : chemin relatif -> contenu, + liste des TODO
// non verifies detectes. Utilise par l'Export, l'Apercu et les tests.
import { generateModJson } from "./generate/modjson.js";
import { generateMobDb } from "./generate/mobdb.js";
import { generateItemDb, generateItemInfo } from "./generate/itemdb.js";
import { generateSkillDb, generateSkillTreeYml, generateSkillLua } from "./generate/skilldb.js";
import { generateQuestDb, generateQuestLub } from "./generate/questdb.js";
import { buildNpcScript, generateSpawns } from "./generate/npcscript.js";
import { generateClientPlugin } from "./generate/clientplugin.js";
import { isValidSlug } from "../public/js/escape.js";

export const TODO_MARKER = "TODO: non verifie";

export function buildModFiles(project, opts = {}) {
  const files = {};
  const todos = new Set();
  const p = project || {};
  const add = (path, content) => {
    files[path] = content;
    if (String(content).includes(TODO_MARKER)) todos.add(path);
  };

  if (p.rawFiles && p.rawFiles["mod.json"] !== undefined) {
    // mod.json importe conserve verbatim tant que meta n'est pas editee.
    files["mod.json"] = p.rawFiles["mod.json"];
  } else {
    files["mod.json"] = generateModJson(p.meta || {});
  }

  const mobs = p.mobs || [];
  const items = p.items || [];
  const skills = p.skills || [];
  const tree = p.skillTree || [];
  const quests = p.quests || [];
  const npcs = p.npcs || [];

  if (mobs.length) add("db/mob_db.yml", generateMobDb(mobs));
  const spawns = generateSpawns(mobs);
  if (spawns.trim().split("\n").length > 3) add("npc/spawns.txt", spawns);

  if (items.length) {
    add("db/item_db.yml", generateItemDb(items));
    add("System/itemInfo.lua", generateItemInfo(items));
  }
  if (skills.length) {
    add("db/skill_db.yml", generateSkillDb(skills));
    add("lua/skills.lua", generateSkillLua(skills));
  }
  if (tree.length) add("db/skill_tree.yml", generateSkillTreeYml(tree));
  if (quests.length) {
    const byAegis = new Map(items.map((it) => [String(it.aegis).toLowerCase(), Number(it.id)]));
    add("db/quest_db.yml", generateQuestDb(quests));
    add("System/OngoingQuestInfoList.lub", generateQuestLub(quests, (aegis) => byAegis.get(String(aegis).toLowerCase()) || 0));
    // Script NPC de chaque quete qui a son propre PNJ.
    for (const qst of quests) {
      if (qst.npcName && !npcs.some((n) => n.model === "quest" && String(n.questId) === String(qst.id))) {
        const fname = "npc/" + String(qst.npcName || "quete").toLowerCase().replace(/[^a-z0-9_-]/g, "-") + "-" + qst.id + ".txt";
        add(fname, buildNpcScript({ model: "quest", questId: qst.id, name: qst.npcName, tag: qst.npcTag || "q" }, p));
      }
    }
  }
  npcs.forEach((npc, i) => {
    const fname = "npc/" + String(npc.name || "npc").toLowerCase().replace(/[^a-z0-9_-]/g, "-") + "-" + (npc.tag || i) + ".txt";
    add(fname, buildNpcScript(npc, p));
  });
  if (p.client && p.client.model) add("client/index.js", generateClientPlugin(p.client.model));

  // Overrides manuels (onglet Apercu) : ecrasent les fichiers generes.
  for (const [path, content] of Object.entries(p.overrides || {})) {
    if (typeof content === "string" && content !== files[path]) files[path] = content;
  }

  // Option publication : copie sous registry/mods/<nom>/ + CHANGELOG.
  if (opts.registry && p.meta && isValidSlug(p.meta.name)) {
    const reg = "registry/" + p.meta.name + "/";
    for (const [path, content] of Object.entries(files)) files[reg + path] = content;
    files[reg + "CHANGELOG.md"] = "## " + (p.meta.version || "1.0.0") + "\n- Premiere version generee par RO Mod Creator.\n";
    todos.add(reg + "CHANGELOG.md");
  }

  return { files, todos: [...todos] };
}
