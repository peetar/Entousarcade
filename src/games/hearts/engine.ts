export type Suit = "♣" | "♦" | "♠" | "♥";
export interface HeartCard {
  id: string;
  suit: Suit;
  rank: number; // 2..14 (14 = Ace)
  label: string;
}

export type PassDirection = "left" | "right" | "across";

export interface HeartsState {
  hands: [HeartCard[], HeartCard[], HeartCard[], HeartCard[]];
  phase: "passing" | "playing" | "finished";
  passDirection: PassDirection;
  trick: { player: number; card: HeartCard }[];
  /** When all 4 cards are on the table, holds the trick winner so all 4 cards stay visible before sweeping away */
  resolvingTrickWinner: number | null;
  resolvingTrickPoints: number;
  turn: number; // 0 = Human, 1..3 = Bots
  heartsBroken: boolean;
  roundPoints: [number, number, number, number];
  totalScores: [number, number, number, number];
  trickNumber: number;
  lastMessage: string;
  status: "playing" | "finished";
}

const SUITS: Suit[] = ["♣", "♦", "♠", "♥"];
const RANK_LABELS: Record<number, string> = {
  11: "J",
  12: "Q",
  13: "K",
  14: "A",
};

function sortHand(cards: HeartCard[]): HeartCard[] {
  return [...cards].sort((a, b) => {
    const sDiff = SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
    return sDiff !== 0 ? sDiff : a.rank - b.rank;
  });
}

export function cardPoints(card: HeartCard): number {
  if (card.suit === "♥") return 1;
  if (card.suit === "♠" && card.rank === 12) return 13; // Queen of Spades
  return 0;
}

export function createHeartsGame(
  prevScores: [number, number, number, number] = [0, 0, 0, 0]
): HeartsState {
  const deck: HeartCard[] = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank++) {
      const label = RANK_LABELS[rank] || String(rank);
      deck.push({ id: `${label}${suit}`, suit, rank, label });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const hands: [HeartCard[], HeartCard[], HeartCard[], HeartCard[]] = [
    sortHand(deck.slice(0, 13)),
    sortHand(deck.slice(13, 26)),
    sortHand(deck.slice(26, 39)),
    sortHand(deck.slice(39, 52)),
  ];

  // Player holding 2♣ leads the first trick
  let starter = 0;
  for (let p = 0; p < 4; p++) {
    if (hands[p].some((c) => c.suit === "♣" && c.rank === 2)) {
      starter = p;
      break;
    }
  }

  return {
    hands,
    phase: "passing",
    passDirection: "left",
    trick: [],
    resolvingTrickWinner: null,
    resolvingTrickPoints: 0,
    turn: starter,
    heartsBroken: false,
    roundPoints: [0, 0, 0, 0],
    totalScores: [...prevScores] as [number, number, number, number],
    trickNumber: 1,
    lastMessage:
      "Passing Phase: Select 3 cards to pass to Bot West (Left) before Trick 1!",
    status: "playing",
  };
}

export function completeHeartsPass(
  state: HeartsState,
  humanCardIds: string[]
): HeartsState {
  if (state.phase !== "passing" || humanCardIds.length !== 3) return state;

  const passed: [HeartCard[], HeartCard[], HeartCard[], HeartCard[]] = [
    [],
    [],
    [],
    [],
  ];
  const remaining = state.hands.map((hand, p) => {
    if (p === 0) {
      passed[0] = hand.filter((c) => humanCardIds.includes(c.id));
      return hand.filter((c) => !humanCardIds.includes(c.id));
    }
    // AI bots pass their 3 highest-risk cards (Queen of Spades, high Hearts, high Spades/Aces)
    const ranked = [...hand].sort((a, b) => {
      const score = (c: HeartCard) =>
        c.suit === "♠" && c.rank === 12
          ? 100
          : c.suit === "♥"
            ? 50 + c.rank
            : c.rank;
      return score(b) - score(a);
    });
    const toPass = ranked.slice(0, 3);
    const ids = new Set(toPass.map((c) => c.id));
    passed[p] = toPass;
    return hand.filter((c) => !ids.has(c.id));
  });

  const offset =
    state.passDirection === "left"
      ? 1
      : state.passDirection === "right"
        ? 3
        : 2;

  const newHands: [HeartCard[], HeartCard[], HeartCard[], HeartCard[]] = [
    [],
    [],
    [],
    [],
  ];
  for (let p = 0; p < 4; p++) {
    const receiver = (p + offset) % 4;
    newHands[receiver] = sortHand([...remaining[receiver], ...passed[p]]);
  }

  let starter = 0;
  for (let p = 0; p < 4; p++) {
    if (newHands[p].some((c) => c.suit === "♣" && c.rank === 2)) {
      starter = p;
      break;
    }
  }

  return {
    ...state,
    hands: newHands,
    phase: "playing",
    turn: starter,
    lastMessage:
      starter === 0
        ? "Cards passed! You hold the 2♣ — lead the first trick!"
        : `Cards passed! Bot ${starter} holds the 2♣ and leads!`,
  };
}

export function getLegalHeartCards(
  state: HeartsState,
  player: number
): HeartCard[] {
  const hand = state.hands[player];
  if (hand.length === 0) return [];

  // Very first card of round must be 2♣
  if (state.trickNumber === 1 && state.trick.length === 0) {
    const twoClubs = hand.find((c) => c.suit === "♣" && c.rank === 2);
    if (twoClubs) return [twoClubs];
  }

  // Leading a trick
  if (state.trick.length === 0) {
    if (state.heartsBroken) return hand;
    const nonHearts = hand.filter((c) => c.suit !== "♥");
    return nonHearts.length > 0 ? nonHearts : hand;
  }

  // Following suit
  const leadSuit = state.trick[0].card.suit;
  const sameSuit = hand.filter((c) => c.suit === leadSuit);
  if (sameSuit.length > 0) return sameSuit;

  // Cannot play points on trick 1 if avoidable
  if (state.trickNumber === 1) {
    const safe = hand.filter((c) => cardPoints(c) === 0);
    if (safe.length > 0) return safe;
  }
  return hand;
}

export function chooseAiHeartCard(
  state: HeartsState,
  player: number
): HeartCard {
  const legal = getLegalHeartCards(state, player);
  if (state.trick.length === 0) {
    // Lead lowest card
    return [...legal].sort((a, b) => a.rank - b.rank)[0];
  }
  const leadSuit = state.trick[0].card.suit;
  const sameSuit = legal.filter((c) => c.suit === leadSuit);
  if (sameSuit.length > 0) {
    // Duck under highest played if possible, otherwise play lowest
    const highest = Math.max(
      ...state.trick
        .filter((t) => t.card.suit === leadSuit)
        .map((t) => t.card.rank)
    );
    const under = sameSuit.filter((c) => c.rank < highest);
    if (under.length > 0) return under[under.length - 1];
    return sameSuit[0];
  }
  // Off-suit: dump Queen of Spades or highest Heart!
  const qos = legal.find((c) => c.suit === "♠" && c.rank === 12);
  if (qos) return qos;
  const hearts = legal.filter((c) => c.suit === "♥");
  if (hearts.length > 0) return hearts[hearts.length - 1];
  return [...legal].sort((a, b) => b.rank - a.rank)[0];
}

export function playHeartCard(
  state: HeartsState,
  player: number,
  cardId: string,
  playerNames: string[]
): HeartsState {
  if (
    state.status !== "playing" ||
    state.turn !== player ||
    state.resolvingTrickWinner !== null
  ) {
    return state;
  }
  const legal = getLegalHeartCards(state, player);
  const chosen = legal.find((c) => c.id === cardId);
  if (!chosen) return state;

  const hands = state.hands.map((h, i) =>
    i === player ? h.filter((c) => c.id !== cardId) : [...h]
  ) as [HeartCard[], HeartCard[], HeartCard[], HeartCard[]];

  const trick = [...state.trick, { player, card: chosen }];
  const heartsBroken = state.heartsBroken || chosen.suit === "♥";

  // Fewer than 4 cards: move to next player
  if (trick.length < 4) {
    return {
      ...state,
      hands,
      trick,
      heartsBroken,
      turn: (player + 1) % 4,
      lastMessage: `${playerNames[player]} played ${chosen.id}.`,
    };
  }

  // All 4 cards played! Keep all 4 cards visible on the table while animating the winner collecting them!
  const leadSuit = trick[0].card.suit;
  let winnerEntry = trick[0];
  for (const entry of trick) {
    if (entry.card.suit === leadSuit && entry.card.rank > winnerEntry.card.rank) {
      winnerEntry = entry;
    }
  }
  const pts = trick.reduce((sum, t) => sum + cardPoints(t.card), 0);

  return {
    ...state,
    hands,
    trick,
    heartsBroken,
    resolvingTrickWinner: winnerEntry.player,
    resolvingTrickPoints: pts,
    lastMessage: `✨ ${playerNames[winnerEntry.player]} won the trick${
      pts > 0 ? ` (+${pts} pts)` : ""
    } and takes the cards!`,
  };
}

export function finishResolvingTrick(
  state: HeartsState,
  playerNames: string[]
): HeartsState {
  if (state.resolvingTrickWinner === null) return state;
  const winner = state.resolvingTrickWinner;
  const pts = state.resolvingTrickPoints;

  const roundPoints = [...state.roundPoints] as [number, number, number, number];
  roundPoints[winner] += pts;

  const isRoundOver = state.hands.every((h) => h.length === 0);
  if (!isRoundOver) {
    return {
      ...state,
      trick: [],
      resolvingTrickWinner: null,
      resolvingTrickPoints: 0,
      roundPoints,
      turn: winner,
      trickNumber: state.trickNumber + 1,
      lastMessage: `${playerNames[winner]} leads Trick ${state.trickNumber + 1}!`,
    };
  }

  const moonShooter = roundPoints.findIndex((p) => p === 26);
  const finalRoundPts: [number, number, number, number] =
    moonShooter !== -1
      ? ([0, 1, 2, 3].map((i) => (i === moonShooter ? 0 : 26)) as [
          number,
          number,
          number,
          number,
        ])
      : roundPoints;

  const totalScores = state.totalScores.map(
    (s, i) => s + finalRoundPts[i]
  ) as [number, number, number, number];

  return {
    ...state,
    trick: [],
    resolvingTrickWinner: null,
    resolvingTrickPoints: 0,
    roundPoints: finalRoundPts,
    totalScores,
    status: "finished",
    lastMessage:
      moonShooter !== -1
        ? `🌙 ${playerNames[moonShooter]} SHOT THE MOON! Everyone else gets +26 points!`
        : `Round complete! Lowest score wins.`,
  };
}
