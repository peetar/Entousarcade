export type Suit = "♠" | "♥" | "♦" | "♣";
export type Rank =
  | "A"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "J"
  | "Q"
  | "K";

export interface PlayingCard {
  id: string;
  suit: Suit;
  rank: Rank;
}

export const SUITS: Suit[] = ["♠", "♥", "♦", "♣"];
export const RANKS: Rank[] = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
];

export interface GoFishState {
  hands: [PlayingCard[], PlayingCard[]];
  books: [Rank[], Rank[]];
  pond: PlayingCard[];
  turn: 0 | 1; // 0 = Player 1, 1 = Player 2 / AI
  lastMessage: string;
  status: "playing" | "finished";
  winner: 0 | 1 | "tie" | null;
}

function createShuffledDeck(): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}${suit}`, suit, rank });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function sortHand(hand: PlayingCard[]): PlayingCard[] {
  return [...hand].sort(
    (a, b) => RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank)
  );
}

function extractBooks(hand: PlayingCard[]): {
  remaining: PlayingCard[];
  newBooks: Rank[];
} {
  const counts = new Map<Rank, PlayingCard[]>();
  for (const card of hand) {
    const list = counts.get(card.rank) || [];
    list.push(card);
    counts.set(card.rank, list);
  }
  const newBooks: Rank[] = [];
  const remaining: PlayingCard[] = [];
  for (const [rank, cards] of counts.entries()) {
    if (cards.length === 4) {
      newBooks.push(rank);
    } else {
      remaining.push(...cards);
    }
  }
  return { remaining: sortHand(remaining), newBooks };
}

export function createGoFishGame(): GoFishState {
  const deck = createShuffledDeck();
  const h0 = extractBooks(deck.splice(0, 7));
  const h1 = extractBooks(deck.splice(0, 7));
  return {
    hands: [h0.remaining, h1.remaining],
    books: [h0.newBooks, h1.newBooks],
    pond: deck,
    turn: 0,
    lastMessage: "Game started! Click a rank in your hand to ask for matching cards.",
    status: "playing",
    winner: null,
  };
}

function checkGameFinished(state: GoFishState): GoFishState {
  const totalBooks = state.books[0].length + state.books[1].length;
  const bothEmpty =
    state.hands[0].length === 0 &&
    state.hands[1].length === 0 &&
    state.pond.length === 0;
  if (totalBooks >= 13 || bothEmpty) {
    const b0 = state.books[0].length;
    const b1 = state.books[1].length;
    const winner = b0 > b1 ? 0 : b1 > b0 ? 1 : "tie";
    return {
      ...state,
      status: "finished",
      winner,
    };
  }
  return state;
}

export function performAsk(
  state: GoFishState,
  asker: 0 | 1,
  rank: Rank,
  askerName: string,
  targetName: string
): GoFishState {
  if (state.status !== "playing" || state.turn !== asker) return state;

  const target: 0 | 1 = asker === 0 ? 1 : 0;
  const hands: [PlayingCard[], PlayingCard[]] = [
    [...state.hands[0]],
    [...state.hands[1]],
  ];
  const books: [Rank[], Rank[]] = [[...state.books[0]], [...state.books[1]]];
  const pond = [...state.pond];

  const matching = hands[target].filter((c) => c.rank === rank);
  let nextTurn: 0 | 1 = target;
  let msg = "";

  if (matching.length > 0) {
    hands[target] = hands[target].filter((c) => c.rank !== rank);
    hands[asker].push(...matching);
    nextTurn = asker; // Got cards -> go again!
    msg = `${askerName} asked ${targetName} for ${rank}s and caught ${matching.length}! ${askerName} goes again.`;
  } else {
    // Go Fish!
    const drawn = pond.pop();
    if (drawn) {
      hands[asker].push(drawn);
      if (drawn.rank === rank) {
        nextTurn = asker;
        msg = `${targetName} said "Go Fish!" — ${askerName} fished a ${rank} and goes again!`;
      } else {
        msg = `${targetName} said "Go Fish!" — ${askerName} drew a card from the pond.`;
      }
    } else {
      msg = `${targetName} said "Go Fish!" (Pond is empty.)`;
    }
  }

  // Extract any completed books for asker
  const extracted = extractBooks(hands[asker]);
  hands[asker] = extracted.remaining;
  if (extracted.newBooks.length > 0) {
    books[asker].push(...extracted.newBooks);
    msg += ` Completed book of ${extracted.newBooks.join(", ")}s!`;
  }

  // Refill if a player ran out of cards while pond has cards
  for (const p of [0, 1] as const) {
    if (hands[p].length === 0 && pond.length > 0) {
      hands[p].push(pond.pop()!);
    }
  }

  // If nextTurn player has 0 cards, pass to other player if they have cards
  if (hands[nextTurn].length === 0 && hands[nextTurn === 0 ? 1 : 0].length > 0) {
    nextTurn = nextTurn === 0 ? 1 : 0;
  }

  return checkGameFinished({
    hands,
    books,
    pond,
    turn: nextTurn,
    lastMessage: msg,
    status: "playing",
    winner: null,
  });
}

export function pickAiRank(hand: PlayingCard[]): Rank | null {
  if (hand.length === 0) return null;
  const counts = new Map<Rank, number>();
  for (const c of hand) counts.set(c.rank, (counts.get(c.rank) || 0) + 1);
  // Prefer ranks we already have 2 or 3 of
  let bestRank = hand[0].rank;
  let bestCount = 0;
  for (const [r, cnt] of counts.entries()) {
    if (cnt > bestCount) {
      bestCount = cnt;
      bestRank = r;
    }
  }
  return bestRank;
}
