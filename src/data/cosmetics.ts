import { CosmeticItem, EquippedCosmetics, ExpansionItem } from "@/types";

export const DEFAULT_EQUIPPED: EquippedCosmetics = {
  cards: "cards-classic",
  backgammon: "bg-classic",
  chess: "chess-classic",
};

export const EXPANSIONS_CATALOG: ExpansionItem[] = [
  {
    id: "extra-card-deck",
    name: "Extra Deck of Cards (+1 Deck)",
    description:
      "Own 2+ decks to unlock Canasta & Tic! Every extra deck also increases the max players allowed in Go Fish & Tic (+2 players per deck).",
    gameId: "cards-global",
    price: 350,
    badge: "Unlocks Games",
    icon: "🃏",
    stackable: true,
  },
  {
    id: "uno-flip",
    name: "Switch! Expansion: FLIP Mode",
    description:
      "Adds double-sided Light & Dark cards to Switch! Play a Flip card to flip everyone's hand to the wild Dark Side (+5 Draw, Skip Everyone).",
    gameId: "uno",
    price: 450,
    badge: "UNO Expansion",
    icon: "🔄",
  },
  {
    id: "uno-no-mercy",
    name: "Switch! Expansion: NO MERCY Mode",
    description:
      "Brutal classroom chaos! Adds +4, +6, and +10 Draw Stacking, 0-Pass / 7-Swap, and the 25-Card Mercy Elimination Rule!",
    gameId: "uno",
    price: 550,
    badge: "UNO Expansion",
    icon: "🔥",
  },
  {
    id: "ek-imploding",
    name: "Exploding Kittens: Imploding Pack",
    description:
      "Adds Imploding Kitten, Reverse, Draw From Bottom, and Targeted Attack cards to Exploding Kittens!",
    gameId: "exploding-kittens",
    price: 480,
    badge: "Expansion",
    icon: "💥",
  },
  {
    id: "ek-curse-you",
    name: "Exploding Kittens: Curse You! Pack",
    description:
      "Adds Curse of the Cat Butt (blinds an opponent's hand face-down!) and Catomic Bomb (moves Exploding Kittens to the top of the deck)!",
    gameId: "exploding-kittens",
    price: 520,
    badge: "New Expansion",
    icon: "😾",
  },
  {
    id: "scrollbound-hero-pack",
    name: "Scrollbound: D&D Hero Class Pack",
    description:
      "Start every Scrollbound dungeon run with +2 Max HP, +2 Shield, and +1 Attack inspired by Mr. Entous's D&D Club!",
    gameId: "scrollbound",
    price: 490,
    badge: "D&D Expansion",
    icon: "🐉",
  },
  {
    id: "minesweeper-aegis-pack",
    name: "Minesweeper: Triple Shield Pack",
    description:
      "Start every Minesweeper game with 3 Mine Shields instead of 1!",
    gameId: "minesweeper",
    price: 420,
    badge: "Expansion",
    icon: "🛡️",
  },
  {
    id: "snake-turbo-pack",
    name: "Google Snake: Golden Apple Pack",
    description:
      "Start Google Snake with 70 Energy instead of 40 so you can chain huge apple streaks!",
    gameId: "snake",
    price: 400,
    badge: "Expansion",
    icon: "🍏",
  },
];

export const COSMETICS_CATALOG: CosmeticItem[] = [
  // === CARD THEMES ===
  {
    id: "cards-classic",
    name: "Classic Scholar Deck",
    description: "Crisp ivory faces with navy royal card backs.",
    category: "cards",
    price: 0,
    previewColors: ["#1e3a8a", "#f8fafc", "#3b82f6"],
    tokens: {
      backBg: "linear-gradient(135deg, #1e3a8a 0%, #312e81 100%)",
      backBorder: "#60a5fa",
      backPattern:
        "radial-gradient(circle at 50% 50%, rgba(255,255,255,0.18) 2px, transparent 2px)",
      faceBg: "#ffffff",
      faceBorder: "#cbd5e1",
      accent: "#2563eb",
      emblem: "✦",
    },
  },
  {
    id: "cards-webslinger",
    name: "Web-Slinger Edition Cards",
    description:
      "Re-done crimson & cobalt superhero cards with a spider-web emblem on every back!",
    category: "cards",
    price: 450,
    badge: "Fan Favorite",
    previewColors: ["#dc2626", "#1d4ed8", "#111827"],
    tokens: {
      backBg: "linear-gradient(135deg, #dc2626 0%, #991b1b 55%, #1d4ed8 100%)",
      backBorder: "#f87171",
      backPattern:
        "repeating-radial-gradient(circle at 50% 50%, transparent 0 8px, rgba(15,23,42,0.35) 8px 10px)",
      faceBg: "#fff5f5",
      faceBorder: "#dc2626",
      accent: "#dc2626",
      emblem: "🕸️",
    },
  },
  {
    id: "cards-winter-gift",
    name: "Holiday Snowfall Cards",
    description:
      "Special Christmas gift edition for Mr. Entous — frosty evergreen & gold snowflake backs!",
    category: "cards",
    price: 300,
    badge: "Christmas Gift",
    previewColors: ["#065f46", "#dc2626", "#fef3c7"],
    tokens: {
      backBg: "linear-gradient(135deg, #065f46 0%, #047857 50%, #991b1b 100%)",
      backBorder: "#fde68a",
      backPattern:
        "radial-gradient(circle at 50% 50%, rgba(254,243,199,0.22) 2px, transparent 2px)",
      faceBg: "#f0fdf4",
      faceBorder: "#10b981",
      accent: "#059669",
      emblem: "❄️",
    },
  },
  {
    id: "cards-royal-gold",
    name: "Pharaoh's Gold Cards",
    description: "Luxurious obsidian & gold cards inspired by Ancient Egypt.",
    category: "cards",
    price: 600,
    badge: "History",
    previewColors: ["#0f172a", "#f59e0b", "#fef3c7"],
    tokens: {
      backBg: "linear-gradient(135deg, #0f172a 0%, #451a03 60%, #b45309 100%)",
      backBorder: "#fbbf24",
      backPattern:
        "radial-gradient(circle at 50% 50%, rgba(251,191,36,0.28) 2px, transparent 2px)",
      faceBg: "#fffbeb",
      faceBorder: "#f59e0b",
      accent: "#d97706",
      emblem: "☥",
    },
  },
  {
    id: "cards-dnd-dragon",
    name: "Dungeon Master's Dragon Deck",
    description:
      "Forged for Mr. Entous's D&D Club — crimson dragon-scale backs with golden d20 emblems!",
    category: "cards",
    price: 550,
    badge: "D&D Club",
    previewColors: ["#7f1d1d", "#f59e0b", "#1c1917"],
    tokens: {
      backBg: "linear-gradient(135deg, #7f1d1d 0%, #450a0a 55%, #b45309 100%)",
      backBorder: "#fbbf24",
      backPattern:
        "radial-gradient(circle at 50% 50%, rgba(251,191,36,0.28) 2px, transparent 2px)",
      faceBg: "#fefce8",
      faceBorder: "#b45309",
      accent: "#b91c1c",
      emblem: "🐉",
    },
  },
  {
    id: "cards-sakura",
    name: "Sakura Blossom Deck",
    description: "Soft cherry blossom pink and midnight indigo card backs.",
    category: "cards",
    price: 420,
    previewColors: ["#f472b6", "#312e81", "#fdf2f8"],
    tokens: {
      backBg: "linear-gradient(135deg, #be185d 0%, #312e81 100%)",
      backBorder: "#f9a8d4",
      backPattern:
        "radial-gradient(circle at 50% 50%, rgba(249,168,212,0.24) 2px, transparent 2px)",
      faceBg: "#fdf2f8",
      faceBorder: "#ec4899",
      accent: "#db2777",
      emblem: "🌸",
    },
  },
  {
    id: "cards-neon",
    name: "Cyber Arcade Cards",
    description: "Electric purple and cyan glow for late-night arcade runs.",
    category: "cards",
    price: 500,
    previewColors: ["#7c3aed", "#06b6d4", "#0f172a"],
    tokens: {
      backBg: "linear-gradient(135deg, #4c1d95 0%, #0e7490 100%)",
      backBorder: "#22d3ee",
      backPattern:
        "linear-gradient(45deg, rgba(34,211,238,0.18) 25%, transparent 25%)",
      faceBg: "#f5f3ff",
      faceBorder: "#8b5cf6",
      accent: "#7c3aed",
      emblem: "⚡",
    },
  },

  // === BACKGAMMON CHECKER SETS ===
  {
    id: "bg-classic",
    name: "Classic Ivory & Mahogany",
    description: "Traditional tournament checkers on warm walnut wood.",
    category: "backgammon",
    price: 0,
    previewColors: ["#f8fafc", "#7c2d12", "#d97706"],
    tokens: {
      p1Fill: "#f8fafc",
      p1Border: "#94a3b8",
      p1Text: "#0f172a",
      p2Fill: "#7c2d12",
      p2Border: "#451a03",
      p2Text: "#fef3c7",
      boardBg: "#292524",
      pointLight: "#b45309",
      pointDark: "#57534e",
    },
  },
  {
    id: "bg-orange-yellow",
    name: "Orange & Yellow Checkers",
    description:
      "Bright sunset orange & golden yellow checkers that pop right off the Backgammon board!",
    category: "backgammon",
    price: 380,
    badge: "Popular",
    previewColors: ["#f97316", "#facc15", "#1e293b"],
    tokens: {
      p1Fill: "#f97316",
      p1Border: "#c2410c",
      p1Text: "#ffffff",
      p2Fill: "#facc15",
      p2Border: "#ca8a04",
      p2Text: "#1e293b",
      boardBg: "#1e293b",
      pointLight: "#334155",
      pointDark: "#0f172a",
    },
  },
  {
    id: "bg-dnd-d20",
    name: "Arcane D20 Crimson & Gold Checkers",
    description: "Enchanted crimson and gold checkers on a dungeon slate board!",
    category: "backgammon",
    price: 540,
    badge: "D&D Club",
    previewColors: ["#dc2626", "#fbbf24", "#1e1b4b"],
    tokens: {
      p1Fill: "#dc2626",
      p1Border: "#7f1d1d",
      p1Text: "#fef3c7",
      p2Fill: "#fbbf24",
      p2Border: "#b45309",
      p2Text: "#1c1917",
      boardBg: "#1e1b4b",
      pointLight: "#4c1d95",
      pointDark: "#0f172a",
    },
  },
  {
    id: "bg-ocean-coral",
    name: "Ocean & Coral Checkers",
    description: "Deep turquoise and coral checkers on a Mediterranean board.",
    category: "backgammon",
    price: 460,
    previewColors: ["#06b6d4", "#fb7185", "#0f172a"],
    tokens: {
      p1Fill: "#06b6d4",
      p1Border: "#0e7490",
      p1Text: "#083344",
      p2Fill: "#fb7185",
      p2Border: "#be123c",
      p2Text: "#ffffff",
      boardBg: "#0f172a",
      pointLight: "#1e3a5f",
      pointDark: "#172554",
    },
  },

  // === CHESS BOARD THEMES ===
  {
    id: "chess-classic",
    name: "Classic Maple & Walnut",
    description: "Timeless warm wood tournament chess board.",
    category: "chess",
    price: 0,
    previewColors: ["#f3e5ab", "#8b5a2b", "#1e293b"],
    tokens: {
      lightSq: "#f0d9b5",
      darkSq: "#b58863",
      highlight: "rgba(250, 204, 21, 0.55)",
      border: "#78350f",
    },
  },
  {
    id: "chess-emerald",
    name: "Emerald Grandmaster Board",
    description: "Crisp tournament green and cream squares.",
    category: "chess",
    price: 420,
    badge: "Tournament",
    previewColors: ["#eeeed2", "#769656", "#14532d"],
    tokens: {
      lightSq: "#eeeed2",
      darkSq: "#769656",
      highlight: "rgba(250, 204, 21, 0.6)",
      border: "#166534",
    },
  },
  {
    id: "chess-dungeon",
    name: "D&D Tavern Stone Board",
    description: "Ancient castle parchment & obsidian stone chess squares!",
    category: "chess",
    price: 580,
    badge: "D&D Club",
    previewColors: ["#e7e5e4", "#44403c", "#f59e0b"],
    tokens: {
      lightSq: "#d6d3d1",
      darkSq: "#44403c",
      highlight: "rgba(245, 158, 11, 0.6)",
      border: "#d97706",
    },
  },
  {
    id: "chess-obsidian",
    name: "Obsidian & Neon Board",
    description: "Sleek dark slate and indigo squares with electric highlights.",
    category: "chess",
    price: 650,
    previewColors: ["#334155", "#1e1b4b", "#38bdf8"],
    tokens: {
      lightSq: "#64748b",
      darkSq: "#1e293b",
      highlight: "rgba(56, 189, 248, 0.55)",
      border: "#38bdf8",
    },
  },
];

export function getCosmeticById(id: string): CosmeticItem {
  return (
    COSMETICS_CATALOG.find((c) => c.id === id) || COSMETICS_CATALOG[0]
  );
}
