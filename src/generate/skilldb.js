// Genere db/skill_db.yml, db/skill_tree.yml et lua/skills.lua.
// PREUVE : examples/mods/custom-skills/db/skill_db.yml (SKILL_DB Version 4),
// examples/mods/custom-skills/db/skill_tree.yml (SKILL_TREE_DB Version 1),
// docs/mods/CUSTOM_SKILLS.md (skill()/status(), custom = true, ratio,
// on_cast, apply_status, c:heal, c:summon, before_cast).
import { yamlScalar as y, luaString as lq } from "../../public/js/escape.js";

const TARGET = { attack: "Attack", heal: "Support", status: "Self", summon: "Self", ground: "Ground" };

export function generateSkillDb(skills) {
  const out = ["Header:", "  Type: SKILL_DB", "  Version: 4", "", "Body:"];
  for (const s of skills) {
    out.push(`  - Id: ${Number(s.id) || 0}`);
    out.push(`    Name: ${y(s.aegis || "")}`);
    out.push(`    Description: ${y(s.desc || s.aegis || "")}`);
    out.push(`    MaxLevel: ${Number(s.maxLevel) || 1}`);
    if (s.model === "passive") {
      // Passive : pas de TargetType (verifie).
      continue;
    }
    if (s.model === "attack") {
      out.push("    Type: Weapon");
      out.push(`    TargetType: ${TARGET[s.model]}`);
      if (s.range) out.push(`    Range: ${Number(s.range)}`);
      out.push("    Hit: Single");
      out.push(`    HitCount: ${Number(s.hitCount) || 1}`);
      out.push(`    Element: ${y(s.element || "Weapon")}`);
    } else if (s.model === "ground") {
      out.push("    Type: Weapon");
      out.push("    TargetType: Ground");
      if (s.range) out.push(`    Range: ${Number(s.range)}`);
      out.push(`    Element: ${y(s.element || "Weapon")}`);
      out.push("    ActiveInstance: 1");
      out.push(`    Duration1: ${Number(s.unitDuration) || 6000}`);
      out.push("    Unit:");
      out.push("      Id: Dummyskill");
      out.push(`      Layout: ${Number(s.unitLayout) || 2}`);
      out.push(`      Interval: ${Number(s.unitInterval) || 1000}`);
      out.push("      Target: Enemy");
    } else {
      out.push("    Type: Misc");
      out.push(`    TargetType: ${TARGET[s.model] || "Self"}`);
    }
    if (s.castTime) out.push(`    CastTime: ${Number(s.castTime)}`);
    if (s.afterCastActDelay) out.push(`    AfterCastActDelay: ${Number(s.afterCastActDelay)}`);
    if (s.cooldown) out.push(`    Cooldown: ${Number(s.cooldown)}`);
    if (s.spCost) {
      out.push("    Requires:");
      out.push(`      SpCost: ${Number(s.spCost)}`);
    }
  }
  return out.join("\n") + "\n";
}

export function generateSkillTreeYml(entries) {
  const out = ["Header:", "  Type: SKILL_TREE_DB", "  Version: 1", "", "Body:"];
  const byJob = new Map();
  for (const e of entries) {
    if (!byJob.has(e.job)) byJob.set(e.job, []);
    byJob.get(e.job).push(e);
  }
  for (const [job, list] of byJob) {
    out.push(`  - Job: ${y(job)}`);
    out.push("    Tree:");
    for (const e of list) {
      out.push(`      - Name: ${y(e.name || "")}`);
      out.push(`        MaxLevel: ${Number(e.maxLevel) || 0}`);
      if (e.requires && e.requires.length) {
        out.push("        Requires:");
        for (const r of e.requires) {
          out.push(`          - Name: ${y(r.name || "")}`);
          out.push(`            Level: ${Number(r.level) || 0}`);
        }
      }
    }
  }
  return out.join("\n") + "\n";
}

export function generateSkillLua(skills) {
  const out = [
    "-- Skills personnalises, genere par RO Mod Creator.",
    "-- Toutes les formes ci-dessous viennent de docs/mods/CUSTOM_SKILLS.md",
    "-- et de examples/mods/custom-skills/lua/ (verifie).",
    "",
  ];
  for (const s of skills) {
    const name = lq(s.aegis || "");
    if (s.model === "passive") {
      out.push(`skill(${name}, {`);
      out.push("  bonus = function(c)");
      out.push('    c:bonus("bFlee2", c.skill_lv) -- forme verifiee (doc) ; bonus a adapter');
      out.push("  end,");
      out.push("});", "");
    } else if (s.model === "attack" || s.model === "ground") {
      out.push(`skill(${name}, {`);
      out.push("  custom = true,");
      out.push(`  ratio = function(c, stock) return stock + ${Number(s.ratio) || 60} * c.skill_lv end,`);
      out.push("});", "");
    } else if (s.model === "heal") {
      out.push(`skill(${name}, {`);
      out.push("  custom = true,");
      out.push("  on_cast = function(c)");
      out.push(`    c:heal(${Number(s.healAmount) || 500} * c.skill_lv, 0, "caster") -- forme verifiee (recette doc)`);
      out.push("  end,");
      out.push("});", "");
    } else if (s.model === "status") {
      const st = s.statusName || (s.aegis || "X") + "_MARK";
      out.push(`status(${lq(st)}, {`);
      out.push(`  icon = ${lq(s.statusIcon || "EFST_COMBOATTACK")}, -- nom EFST du client, a adapter`);
      out.push(`  duration = ${Number(s.statusDuration) || 8000},`);
      out.push("});", "");
      out.push(`skill(${name}, {`);
      out.push("  custom = true,");
      out.push('  on_cast = function(c) c:apply_status(' + lq(st) + ', { stacks = 1 }, "target") end,');
      out.push("});", "");
    } else if (s.model === "summon") {
      out.push(`skill(${name}, {`);
      out.push("  custom = true,");
      out.push("  before_cast = function(c)");
      out.push("    -- TODO: non verifie : placement/duree a caler ; la forme de");
      out.push("    -- c:summon vient de la recette \"decoy\" de la doc (verifiee).");
      out.push(`    c:summon(${lq(s.summonMob || "")}, { duration = ${Number(s.summonDuration) || 3000} * c.skill_lv, x = c.caster.x, y = c.caster.y })`);
      out.push("  end,");
      out.push("});", "");
    }
  }
  return out.join("\n") + "\n";
}
