export type BgPlayer = 1 | -1; // 1 = Player 1 (moves 0->23), -1 = Player 2 / AI (moves 23->0)

export interface BgMove {
  from: number | "bar";
  to: number | "off";
  die: number;
}

export interface BackgammonState {
  points: number[]; // length 24; >0 = P1 checkers, <0 = P2 checkers
  bar: [number, number]; // [p1Bar, p2Bar]
  borneOff: [number, number]; // [p1Off, p2Off]
  turn: BgPlayer;
  dice: number[]; // remaining unused dice for current turn
  rolled: boolean;
  lastMessage: string;
  status: "playing" | "finished";
  winner: BgPlayer | null;
}

export function createBackgammonGame(): BackgammonState {
  const points = new Array(24).fill(0);
  // Standard Backgammon starting positions
  points[0] = 2;
  points[11] = 5;
  points[16] = 3;
  points[18] = 5;

  points[23] = -2;
  points[12] = -5;
  points[7] = -3;
  points[5] = -5;

  return {
    points,
    bar: [0, 0],
    borneOff: [0, 0],
    turn: 1,
    dice: [],
    rolled: false,
    lastMessage: "Player 1's turn — click Roll Dice (answer a question first!).",
    status: "playing",
    winner: null,
  };
}

export function rollDiceValues(): number[] {
  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  return d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
}

function allInHomeBoard(state: BackgammonState, player: BgPlayer): boolean {
  const barIdx = player === 1 ? 0 : 1;
  if (state.bar[barIdx] > 0) return false;
  for (let i = 0; i < 24; i++) {
    if (player === 1 && state.points[i] > 0 && i < 18) return false;
    if (player === -1 && state.points[i] < 0 && i > 5) return false;
  }
  return true;
}

function isOpenFor(points: number[], idx: number, player: BgPlayer): boolean {
  const val = points[idx];
  if (player === 1) return val >= -1;
  return val <= 1;
}

export function getLegalBgMoves(
  state: BackgammonState,
  player: BgPlayer
): BgMove[] {
  if (state.dice.length === 0 || state.status !== "playing") return [];

  const uniqueDice = Array.from(new Set(state.dice));
  const moves: BgMove[] = [];
  const barIdx = player === 1 ? 0 : 1;

  // 1. Must re-enter from bar first
  if (state.bar[barIdx] > 0) {
    for (const die of uniqueDice) {
      const target = player === 1 ? die - 1 : 24 - die;
      if (isOpenFor(state.points, target, player)) {
        moves.push({ from: "bar", to: target, die });
      }
    }
    return moves;
  }

  const canBearOff = allInHomeBoard(state, player);

  // 2. Normal moves & bearing off
  for (let i = 0; i < 24; i++) {
    const hasPiece = player === 1 ? state.points[i] > 0 : state.points[i] < 0;
    if (!hasPiece) continue;

    for (const die of uniqueDice) {
      const target = player === 1 ? i + die : i - die;
      if (target >= 0 && target < 24) {
        if (isOpenFor(state.points, target, player)) {
          moves.push({ from: i, to: target, die });
        }
      } else if (canBearOff) {
        if (player === 1) {
          if (target === 24) {
            moves.push({ from: i, to: "off", die });
          } else {
            // Allowed if no checker on a farther point (< i in home 18..23)
            let fartherExists = false;
            for (let k = 18; k < i; k++) {
              if (state.points[k] > 0) fartherExists = true;
            }
            if (!fartherExists) moves.push({ from: i, to: "off", die });
          }
        } else {
          if (target === -1) {
            moves.push({ from: i, to: "off", die });
          } else {
            let fartherExists = false;
            for (let k = 5; k > i; k--) {
              if (state.points[k] < 0) fartherExists = true;
            }
            if (!fartherExists) moves.push({ from: i, to: "off", die });
          }
        }
      }
    }
  }

  return moves;
}

export function applyBgMove(
  state: BackgammonState,
  move: BgMove
): BackgammonState {
  const player = state.turn;
  const points = [...state.points];
  const bar: [number, number] = [...state.bar];
  const borneOff: [number, number] = [...state.borneOff];

  const myBarIdx = player === 1 ? 0 : 1;
  const oppBarIdx = player === 1 ? 1 : 0;

  // Remove from source
  if (move.from === "bar") {
    bar[myBarIdx] -= 1;
  } else {
    points[move.from] -= player;
  }

  let hitText = "";
  // Place on destination
  if (move.to === "off") {
    borneOff[myBarIdx] += 1;
  } else {
    // Check if hitting opponent blot
    if (player === 1 && points[move.to] === -1) {
      points[move.to] = 1;
      bar[oppBarIdx] += 1;
      hitText = " (Hit a blot to the bar!)";
    } else if (player === -1 && points[move.to] === 1) {
      points[move.to] = -1;
      bar[oppBarIdx] += 1;
      hitText = " (Hit a blot to the bar!)";
    } else {
      points[move.to] += player;
    }
  }

  // Consume one instance of move.die
  const dieIdx = state.dice.indexOf(move.die);
  const remainingDice = [...state.dice];
  if (dieIdx !== -1) remainingDice.splice(dieIdx, 1);

  // Check victory (all 15 borne off)
  if (borneOff[myBarIdx] >= 15) {
    return {
      ...state,
      points,
      bar,
      borneOff,
      dice: [],
      rolled: false,
      status: "finished",
      winner: player,
      lastMessage: `${player === 1 ? "Player 1" : "Player 2"} bore off all 15 checkers and won!`,
    };
  }

  const intermediate: BackgammonState = {
    ...state,
    points,
    bar,
    borneOff,
    dice: remainingDice,
    rolled: remainingDice.length > 0,
    lastMessage: `Moved ${move.from === "bar" ? "Bar" : `Pt ${move.from + 1}`} → ${
      move.to === "off" ? "Off" : `Pt ${move.to + 1}`
    }${hitText}`,
  };

  // If no dice left or no legal moves left, pass turn
  if (
    remainingDice.length === 0 ||
    getLegalBgMoves(intermediate, player).length === 0
  ) {
    const nextTurn: BgPlayer = player === 1 ? -1 : 1;
    return {
      ...intermediate,
      turn: nextTurn,
      dice: [],
      rolled: false,
      lastMessage: `${intermediate.lastMessage} — ${
        nextTurn === 1 ? "Player 1" : "Player 2"
      }'s turn.`,
    };
  }

  return intermediate;
}

export function chooseAiBgMove(state: BackgammonState): BgMove | null {
  const moves = getLegalBgMoves(state, -1);
  if (moves.length === 0) return null;

  // Score each move heuristically: prefer bearing off, hitting blots, making points, advancing
  let best = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    let score = 0;
    if (m.to === "off") score += 100;
    else {
      if (state.points[m.to] === 1) score += 55; // hit blot!
      if (state.points[m.to] === -1) score += 30; // make safe point!
      score += (24 - m.to) * 1.5; // advance toward home
    }
    if (m.from === "bar") score += 40;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}
