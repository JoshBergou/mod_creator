// Genere npc/*.txt.
// PREUVES : examples/mods/quest-npc/npc/herbalist.txt (script, mes/next/
// select/close, delitem/getitem/set Zeny), docs/mods/CUSTOM_QUESTS.md
// (setquest/checkquest/completequest/changequest/getexp/questinfo),
// examples/mods/island-ferry/npc/ferry.txt (close2 + warp),
// examples/mods/tougher-monsters/npc/spawns.txt (monster).
// Le format des vendeurs (shop) est ABSENT des exemples et de la doc lue :
// genere avec TODO: non verifie. percentheal (soigneur) : pareil.
import { raString as q } from "../../public/js/escape.js";

function headerLine(n, kind) {
  return `${n.map},${n.x},${n.y},${n.facing}\t${kind}\t${n.name}#${n.tag}\t${n.sprite}`;
}

function mesName(out, name, indent = "\t") {
  out.push(`${indent}mes ${q("[" + name + "]")};`);
}

export function buildTalkScript(npc) {
  const out = [headerLine(npc, "script") + ",{"];
  const ds = npc.dialogues && npc.dialogues.length ? npc.dialogues : [{ text: "..." }];
  ds.forEach((d, i) => {
    mesName(out, npc.name);
    out.push(`\tmes ${q(d.text || "")};`);
    if (d.menu && d.menu.question && d.menu.options && d.menu.options.length) {
      out.push("\tnext;");
      out.push(`\tswitch (select(${d.menu.options.map(q).join(":")})) {`);
      d.menu.options.forEach((opt, j) => {
        out.push(`\tcase ${j + 1}:`);
        mesName(out, npc.name);
        out.push(`\t\tmes ${q((d.menu.answers && d.menu.answers[j]) || "...")};`);
        out.push("\t\tclose;");
      });
      out.push("\t}");
      if (i < ds.length - 1) out.push("\tnext;");
    } else if (i < ds.length - 1) {
      out.push("\tnext;");
    }
  });
  out.push("\tclose;");
  out.push("}");
  return out.join("\n") + "\n";
}

export function buildWarpScript(npc) {
  // Verifie : island-ferry/npc/ferry.txt (close2 avant warp, end apres).
  const out = [headerLine(npc, "script") + ",{"];
  for (const d of npc.dialogues || []) {
    mesName(out, npc.name);
    out.push(`\tmes ${q(d.text || "")};`);
  }
  out.push("\tnext;");
  out.push(`\tif (select(${q(npc.prompt || "Aller a " + npc.destMap)}:${q(npc.refuse || "Plus tard")}) == 2) {`);
  mesName(out, npc.name);
  out.push(`\t\tmes ${q(npc.refuseAnswer || "Comme tu voudras.")};`);
  out.push("\t\tclose;");
  out.push("\t}");
  out.push("\tclose2;");
  out.push(`\twarp ${q(npc.destMap || "prontera")}, ${Number(npc.destX) || 0}, ${Number(npc.destY) || 0};`);
  out.push("\tend;");
  out.push("}");
  return out.join("\n") + "\n";
}

export function buildHealScript(npc) {
  const out = ["// TODO: non verifie : percentheal n'apparait dans aucun exemple du depot.",
    headerLine(npc, "script") + ",{"];
  for (const d of npc.dialogues || []) {
    mesName(out, npc.name);
    out.push(`\tmes ${q(d.text || "")};`);
  }
  out.push("\tpercentheal 100, 100;");
  out.push("\tclose;");
  out.push("}");
  return out.join("\n") + "\n";
}

export function buildShopLine(npc) {
  // TODO: non verifie : la ligne shop rAthena n'est dans aucun exemple ni doc
  // lu du depot. Format standard rAthena ; a confirmer en jeu.
  const items = (npc.shopItems || []).map((s) => `${s.item}:${s.price}`).join(",");
  return [
    "// TODO: non verifie : format vendeur a confirmer (aucun exemple officiel).",
    `${npc.map},${npc.x},${npc.y},${npc.facing}\tshop\t${npc.name}#${npc.tag}\t${npc.sprite},${items}`,
  ].join("\n") + "\n";
}

export function buildQuestScript(quest) {
  // Structure verifiee : docs/mods/CUSTOM_QUESTS.md ("A hunting quest").
  const id = Number(quest.id) || 0;
  const name = quest.npcName || "PNJ";
  const out = [`${quest.map || "prontera"},${quest.x || 0},${quest.y || 0},${quest.facing || 4}\tscript\t${name}#${quest.npcTag || "q"}\t${quest.sprite || "4_F_KAFRA1"},{`];
  out.push(`\tswitch (checkquest(${id})) {`);
  out.push("\tcase -1: // jamais prise");
  for (const d of quest.dialogues || []) {
    mesName(out, name);
    out.push(`\t\tmes ${q(d.text || "")};`);
  }
  out.push("\t\tnext;");
  out.push(`\t\tif (select(${q(quest.acceptLabel || "J'accepte")}:${q(quest.refuseLabel || "Pas maintenant")}) == 2)`);
  out.push("\t\t\tclose;");
  out.push(`\t\tsetquest ${id};`);
  mesName(out, name);
  out.push(`\t\tmes ${q(quest.acceptText || "Merci !")};`);
  out.push("\t\tclose;");
  out.push("");
  out.push("\tcase 0:");
  out.push("\tcase 1: // prise, active");
  if (quest.type === "hunt") {
    out.push(`\t\tif (checkquest(${id}, HUNTING) != 2) {`);
    mesName(out, name);
    out.push(`\t\t\tmes ${q(quest.pendingText || "Reviens quand ce sera fait.")};`);
    out.push("\t\t\tclose;");
    out.push("\t\t}");
  } else if (quest.type === "bring") {
    out.push(`\t\tif (countitem(${quest.bringItem || "Jellopy"}) < ${Number(quest.bringCount) || 1}) {`);
    mesName(out, name);
    out.push(`\t\t\tmes ${q(quest.pendingText || "Il te manque des objets.")};`);
    out.push("\t\t\tclose;");
    out.push("\t\t}");
  }
  mesName(out, name);
  out.push(`\t\tmes ${q(quest.doneText || "Parfait, merci !")};`);
  if (quest.type === "bring") out.push(`\t\tdelitem ${quest.bringItem || "Jellopy"}, ${Number(quest.bringCount) || 1};`);
  if (quest.nextQuestId) out.push(`\t\tchangequest ${id}, ${Number(quest.nextQuestId)};`);
  else out.push(`\t\tcompletequest ${id};`);
  if (quest.rewardBaseExp) out.push(`\t\tgetexp ${Number(quest.rewardBaseExp)}, ${Number(quest.rewardJobExp) || 0};`);
  for (const r of quest.rewardItems || []) if (r.item) out.push(`\t\tgetitem ${r.item}, ${Number(r.count) || 1};`);
  if (quest.rewardZeny) out.push(`\t\tset Zeny, Zeny + ${Number(quest.rewardZeny)};`);
  out.push("\t\tclose;");
  out.push("");
  out.push("\tcase 2: // deja terminee");
  mesName(out, name);
  out.push(`\t\tmes ${q(quest.againText || "Encore merci !")};`);
  out.push("\t\tclose;");
  out.push("\t}");
  out.push("\tend;");
  out.push("");
  out.push("OnInit:");
  out.push(`\tquestinfo QTYPE_QUEST, QMARK_YELLOW, "checkquest(${id}) == -1";`);
  out.push(`\tquestinfo QTYPE_QUEST2, QMARK_YELLOW, "checkquest(${id}) == 1";`);
  out.push("\tend;");
  out.push("}");
  return out.join("\n") + "\n";
}

export function buildNpcScript(npc, project) {
  if (npc.model === "shop") return buildShopLine(npc);
  if (npc.model === "warp") return buildWarpScript(npc);
  if (npc.model === "heal") return buildHealScript(npc);
  if (npc.model === "quest") {
    const qst = (project.quests || []).find((x) => String(x.id) === String(npc.questId));
    if (qst) return buildQuestScript(qst);
    return buildTalkScript(npc);
  }
  return buildTalkScript(npc);
}

export function generateSpawns(mobs) {
  const out = ["// Spawns genere par RO Mod Creator.",
    "// Format verifie : examples/mods/tougher-monsters/npc/spawns.txt", ""];
  for (const m of mobs) {
    if (!m.spawn || !m.spawn.map) continue;
    const s = m.spawn;
    out.push(`${s.map},${Number(s.x) || 0},${Number(s.y) || 0},0,0\tmonster\t${m.name || m.aegis}\t${Number(m.id)},${Number(s.amount) || 1},${Number(s.delay) || 5000},0,0`);
  }
  return out.join("\n") + "\n";
}
