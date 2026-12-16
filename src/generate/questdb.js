// Genere db/quest_db.yml et System/OngoingQuestInfoList.lub.
// PREUVE : docs/mods/CUSTOM_QUESTS.md (QUEST_DB Version 3 ; Id, Title,
// Targets{Mob,Count}, TimeLimit ; QuestInfoList : Title, Summary, IconName,
// Description, RewardEXP, RewardJEXP, RewardItemList).
import { yamlScalar as y, jsString as j } from "../../public/js/escape.js";

export function generateQuestDb(quests) {
  const out = ["Header:", "  Type: QUEST_DB", "  Version: 3", "", "Body:"];
  for (const qst of quests) {
    out.push(`  - Id: ${Number(qst.id) || 0}`);
    out.push(`    Title: ${y(qst.title || "")}`);
    if (qst.timeLimit) out.push(`    TimeLimit: ${y(qst.timeLimit)}`);
    if (qst.type === "hunt" && qst.targets && qst.targets.length) {
      out.push("    Targets:");
      for (const tg of qst.targets) {
        out.push(`      - Mob: ${y(tg.mob || "")}`);
        out.push(`        Count: ${Number(tg.count) || 1}`);
      }
    }
  }
  return out.join("\n") + "\n";
}

export function generateQuestLub(quests, resolveItemId) {
  const out = ["-- Textes du journal de quetes, entrees seules (verifie :",
    "-- docs/mods/CUSTOM_QUESTS.md). ASCII de preference.", "QuestInfoList = {"];
  for (const qst of quests) {
    out.push(`\t[${Number(qst.id) || 0}] = {`);
    out.push(`\t\tTitle = ${j(qst.title || "")},`);
    out.push(`\t\tSummary = ${j(qst.lubSummary || qst.title || "")},`);
    out.push(`\t\tIconName = ${j(qst.icon || "ico_nq.bmp")},`);
    out.push("\t\tDescription = {");
    for (const line of (qst.lubDescription || qst.title || "").split("\n")) {
      out.push(`\t\t\t${j(line)},`);
    }
    out.push("\t\t},");
    out.push(`\t\tRewardEXP = ${j(String(Number(qst.rewardBaseExp) || 0))},`);
    out.push(`\t\tRewardJEXP = ${j(String(Number(qst.rewardJobExp) || 0))},`);
    const rewards = (qst.rewardItems || []).filter((r) => r.item);
    if (rewards.length) {
      out.push("\t\tRewardItemList = {");
      for (const r of rewards) {
        const id = Number((resolveItemId && resolveItemId(r.item)) || 0);
        out.push(`\t\t\t{ ItemID = ${id}, ItemNum = ${Number(r.count) || 1} },`);
      }
      out.push("\t\t},");
    }
    out.push("\t},");
  }
  out.push("}");
  return out.join("\n") + "\n";
}
