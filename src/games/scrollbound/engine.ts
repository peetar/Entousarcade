import { createSeededRng } from "@/lib/seededRandom";

export type FoldCardType =
  | "monster"
  | "shield"
  | "potion"
  | "weapon"
  | "chest"
  | "boss";

export interface FoldCard {
  id: string;
  type: FoldCardType;
  name: string;
  icon: string;
  value: number; // Damage for monster/boss, armor for shield, heal for potion, +atk for weapon, gold for chest
  hp?: number; // Monster HP (if player attack < monster hp, monster hits back)
  goldReward?: number;
  description: string;
}

export interface Relic {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export interface ScrollboundState {
  seed: string;
  row: number; // 0 to totalRows
  totalRows: number;
  heroCol: number; // 0, 1, or 2
  hp: number;
  maxHp: number;
  shield: number;
  attack: number;
  gold: number;
  relics: Relic[];
  rows: FoldCard[][]; // Array of rows, each with 3 cards
  log: string[];
  status: "playing" | "won" | "lost";
}

const RELIC_POOL: Relic[] = [
  {
    id: "vamp-fang",
    name: "Scholar's Fang",
    icon: "🦇",
    description: "+1 HP whenever you defeat a monster.",
  },
  {
    id: "iron-aegis",
    name: "Iron Band",
    icon: "🛡️",
    description: "+1 Shield every time you advance a row.",
  },
  {
    id: "golden-quill",
    name: "Golden Quill",
    icon: "🪶",
    description: "+5 extra Gold from chests and monsters.",
  },
];

function makeCard(
  rowIdx: number,
  colIdx: number,
  totalRows: number,
  rng: () => number
): FoldCard {
  const id = `r${rowIdx}-c${colIdx}`;
  const difficulty = 1 + Math.floor(rowIdx / 2);

  // Final row is the Boss Row!
  if (rowIdx === totalRows - 1) {
    if (colIdx === 1) {
      return {
        id,
        type: "boss",
        name: "Fold Guardian",
        icon: "🐉",
        value: 7,
        hp: 7,
        goldReward: 50,
        description: "Boss! Deals 7 dmg unless your Attack/Shield stops it.",
      };
    }
    return {
      id,
      type: "boss",
      name: "Sentinel Knight",
      icon: "⚔️",
      value: 5,
      hp: 5,
      goldReward: 35,
      description: "Boss Flank! Deals 5 dmg if not one-shot.",
    };
  }

  const roll = rng();
  if (roll < 0.42) {
    const monsters = [
      { name: "Ink Goblin", icon: "👺" },
      { name: "Clay Golem", icon: "🗿" },
      { name: "Shadow Hound", icon: "🐺" },
      { name: "Tomb Raider", icon: "💀" },
    ];
    const m = monsters[Math.floor(rng() * monsters.length)];
    const val = Math.min(7, difficulty + Math.floor(rng() * 3));
    return {
      id,
      type: "monster",
      name: m.name,
      icon: m.icon,
      value: val,
      hp: val,
      goldReward: 4 + val,
      description: `Deals ${val} dmg (blocked by Shield). Drops ${4 + val}g.`,
    };
  }
  if (roll < 0.64) {
    const val = 2 + Math.floor(rng() * 3) + Math.floor(rowIdx / 4);
    return {
      id,
      type: "shield",
      name: val >= 4 ? "Aegis Shield" : "Buckler",
      icon: "🛡️",
      value: val,
      description: `Gain +${val} Shield armor.`,
    };
  }
  if (roll < 0.80) {
    const val = 3 + Math.floor(rng() * 3);
    return {
      id,
      type: "potion",
      name: "Healing Tonic",
      icon: "🧪",
      value: val,
      description: `Restore +${val} HP.`,
    };
  }
  if (roll < 0.91) {
    const val = 1 + (rng() > 0.7 ? 1 : 0);
    return {
      id,
      type: "weapon",
      name: val > 1 ? "Rune Blade" : "Scroll Edge",
      icon: "🗡️",
      value: val,
      description: `Permanently gain +${val} Attack.`,
    };
  }
  const gold = 8 + Math.floor(rng() * 10);
  return {
    id,
    type: "chest",
    name: "Relic Chest",
    icon: "🎁",
    value: gold,
    description: `Gain +${gold} Gold and a chance for a passive Relic!`,
  };
}

export function createScrollboundGame(seed: string): ScrollboundState {
  const totalRows = 10;
  const rng = createSeededRng(seed);
  const rows: FoldCard[][] = [];
  for (let r = 0; r < totalRows; r++) {
    rows.push([
      makeCard(r, 0, totalRows, rng),
      makeCard(r, 1, totalRows, rng),
      makeCard(r, 2, totalRows, rng),
    ]);
  }
  return {
    seed,
    row: 0,
    totalRows,
    heroCol: 1,
    hp: 12,
    maxHp: 12,
    shield: 3,
    attack: 2,
    gold: 0,
    relics: [],
    rows,
    log: [
      `Entered Scrollbound Dungeon (Seed: ${seed}). Pick a reachable card ahead!`,
    ],
    status: "playing",
  };
}

export function canStepToCol(heroCol: number, targetCol: number): boolean {
  return Math.abs(heroCol - targetCol) <= 1;
}

export function applyCardStep(
  state: ScrollboundState,
  targetCol: number,
  hadPenalty = false
): ScrollboundState {
  if (state.status !== "playing") return state;
  if (!canStepToCol(state.heroCol, targetCol)) return state;

  const card = state.rows[state.row][targetCol];
  let { hp, maxHp, shield, attack, gold } = state;
  const relics = [...state.relics];
  const logs: string[] = [];

  if (hadPenalty) {
    if (shield > 0) {
      shield -= 1;
      logs.push("Missed-question penalty: -1 Shield!");
    } else {
      hp = Math.max(0, hp - 1);
      logs.push("Missed-question penalty: -1 HP!");
    }
  }

  const hasIronBand = relics.some((r) => r.id === "iron-aegis");
  const hasVampFang = relics.some((r) => r.id === "vamp-fang");
  const hasGoldenQuill = relics.some((r) => r.id === "golden-quill");

  if (card.type === "monster" || card.type === "boss") {
    // Player strikes first; remaining enemy power hits shield then HP
    const incoming = Math.max(0, card.value - attack);
    const blocked = Math.min(shield, incoming);
    shield -= blocked;
    const hpDamage = incoming - blocked;
    hp = Math.max(0, hp - hpDamage);

    const goldEarned = (card.goldReward || 5) + (hasGoldenQuill ? 5 : 0);
    gold += goldEarned;

    if (hp > 0 && hasVampFang) {
      hp = Math.min(maxHp, hp + 1);
    }
    logs.push(
      `Fought ${card.name} (${card.value} power vs ${attack} ATK): blocked ${blocked}, took ${hpDamage} HP dmg, looted +${goldEarned}g.`
    );
  } else if (card.type === "shield") {
    shield += card.value;
    logs.push(`Equipped ${card.name}: +${card.value} Shield!`);
  } else if (card.type === "potion") {
    const healed = Math.min(maxHp - hp, card.value);
    hp += healed;
    logs.push(`Drank ${card.name}: restored +${healed} HP!`);
  } else if (card.type === "weapon") {
    attack += card.value;
    logs.push(`Found ${card.name}: +${card.value} permanent Attack!`);
  } else if (card.type === "chest") {
    const bonusGold = card.value + (hasGoldenQuill ? 5 : 0);
    gold += bonusGold;
    const availableRelics = RELIC_POOL.filter(
      (r) => !relics.some((owned) => owned.id === r.id)
    );
    if (availableRelics.length > 0) {
      const gained = availableRelics[0];
      relics.push(gained);
      logs.push(
        `Opened ${card.name}: +${bonusGold}g and unlocked Relic "${gained.name}"!`
      );
    } else {
      logs.push(`Opened ${card.name}: +${bonusGold}g!`);
    }
  }

  if (hp > 0 && hasIronBand) {
    shield += 1;
  }

  const nextRow = state.row + 1;
  let status: ScrollboundState["status"] = "playing";
  if (hp <= 0) {
    status = "lost";
    logs.push("You fell inside the Fold! Try another run.");
  } else if (nextRow >= state.totalRows) {
    status = "won";
    logs.push("You escaped the Fold and defeated the Boss! Victory!");
  }

  return {
    ...state,
    row: nextRow,
    heroCol: targetCol,
    hp,
    maxHp,
    shield,
    attack,
    gold,
    relics,
    status,
    log: [...logs, ...state.log].slice(0, 8),
  };
}

export function applyMissedTurnHit(state: ScrollboundState): ScrollboundState {
  if (state.status !== "playing") return state;
  let { hp, shield } = state;
  const dmg = 2;
  const blocked = Math.min(shield, dmg);
  shield -= blocked;
  const hpDmg = dmg - blocked;
  hp = Math.max(0, hp - hpDmg);
  const status = hp <= 0 ? "lost" : "playing";
  return {
    ...state,
    hp,
    shield,
    status,
    log: [
      `Missed question! Shadow bolt struck for ${dmg} (blocked ${blocked}, -${hpDmg} HP).`,
      ...state.log,
    ].slice(0, 8),
  };
}
