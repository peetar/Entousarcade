import { Chess, Move } from "chess.js";

const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const CENTER_SQUARES = new Set(["d4", "e4", "d5", "e5", "c4", "f4", "c5", "f5"]);

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === "w" ? -99999 : 99999;
  }
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      let val = PIECE_VALUES[sq.type] || 0;
      if (CENTER_SQUARES.has(sq.square)) val += 25;
      score += sq.color === "w" ? val : -val;
    }
  }
  return score;
}

/** 2-ply alpha-beta minimax for Black AI (fast & responsive in browser) */
export function chooseBestChessMove(
  fen: string,
  difficulty: "beginner" | "intermediate" | "hard" = "intermediate"
): Move | null {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  if (difficulty === "beginner" && Math.random() < 0.55) {
    return moves[Math.floor(Math.random() * moves.length)];
  }
  if (difficulty === "intermediate" && Math.random() < 0.2) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const maximizing = chess.turn() === "w";
  let bestMove = moves[0];
  let bestScore = maximizing ? -Infinity : Infinity;

  // Shuffle slightly so AI doesn't play identical games every time
  const shuffled = [...moves].sort(() => Math.random() - 0.5);

  for (const move of shuffled) {
    chess.move(move);
    let score: number;
    if (chess.isGameOver()) {
      score = evaluateBoard(chess);
    } else {
      // 1-ply opponent reply
      const replies = chess.moves({ verbose: true });
      let replyBest = maximizing ? Infinity : -Infinity;
      for (const reply of replies) {
        chess.move(reply);
        const evalScore = evaluateBoard(chess);
        chess.undo();
        if (maximizing) {
          if (evalScore < replyBest) replyBest = evalScore;
        } else {
          if (evalScore > replyBest) replyBest = evalScore;
        }
      }
      score = replies.length ? replyBest : evaluateBoard(chess);
    }
    chess.undo();

    if (maximizing) {
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    } else {
      if (score < bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
  }

  return bestMove;
}

export const PIECE_UNICODE: Record<string, string> = {
  wp: "♙",
  wn: "♘",
  wb: "♗",
  wr: "♖",
  wq: "♕",
  wk: "♔",
  bp: "♟",
  bn: "♞",
  bb: "♝",
  br: "♜",
  bq: "♛",
  bk: "♚",
};
