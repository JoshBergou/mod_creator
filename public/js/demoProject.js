// Projet d'exemple charge par le bouton "Charger le mod d'exemple".
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function demoProject() {
  return {
    meta: {
      name: "ro-demo-mod",
      version: "1.0.0",
      author: "RO Mod Creator",
      description: "Mod de demonstration : un PNJ, un monstre, un objet, un skill et une quete.",
      requires: { app: ">=1.0.6", era: "any" },
    },
    mobs: [
      {
        id: 25001, aegis: "PORING_JOSH", name: "Poring de Josh", level: 5, hp: 120,
        atk: 8, atk2: 12, def: 2, baseExp: 40, jobExp: 20,
        drops: [{ index: 0, item: "Fiole_Josh", rate: 5000 }],
        spawn: { map: "prt_fild08", x: 0, y: 0, amount: 5, delay: 60000 },
      },
    ],
    items: [
      {
        id: 50001, aegis: "Fiole_Josh", name: "Fiole de Josh", type: "Healing",
        buy: 200, weight: 10, script: "itemheal rand(120,180),0;",
        infoName: "Fiole de Josh", infoResource: "apple", infoDesc: ["Rend un peu de vie."],
      },
    ],
    skills: [
      { id: 3150, aegis: "DEMO_BURST", desc: "Explosion de demonstration", maxLevel: 5, model: "attack", spCost: 20, range: 1, ratio: 60, hitCount: 1 },
    ],
    skillTree: [
      { job: "Swordsman", name: "DEMO_BURST", maxLevel: 5, requires: [] },
    ],
    quests: [
      {
        id: 105001, title: "Les Porings de Josh", type: "hunt",
        map: "prontera", x: 150, y: 185, facing: 4, npcName: "Josh", npcTag: "q", sprite: "4_F_KAFRA1",
        targets: [{ mob: "PORING_JOSH", count: 5 }],
        rewardBaseExp: 200, rewardJobExp: 100, rewardZeny: 500,
        rewardItems: [{ item: "Fiole_Josh", count: 2 }],
        dialogues: [{ text: "Peux-tu tuer 5 Porings de Josh ?" }],
        lubSummary: "Tuer 5 Porings de Josh",
        lubDescription: "Josh a besoin d'aide.\nTuez 5 Porings de Josh.",
      },
    ],
    npcs: [
      {
        id: uid(), model: "talk", name: "Guide", tag: "demo", map: "prontera", x: 150, y: 190, facing: 4,
        sprite: "4_F_KAFRA1", dialogues: [{ text: "Bienvenue dans le mod de demonstration !" }],
      },
    ],
    client: { model: "counter" },
    overrides: {},
  };
}
