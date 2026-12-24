"use client";

import React, { useEffect, useState } from "react";
import { GameShellControls } from "@/components/GameShell";

const ROWS = 6;
const COLS = 7;

type Cell = 0 | 1 | 2;

function createBoard(): Cell[][] {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(0));
}

function dropInCol(board: Cell[][], col: number, player: 1 | 2): Cell[][] | null {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) {
      const next = board.map((row) => [...row]);
      next[r][col] = player;
      return next;
    }
  }
  return null;
}

function checkWinner(board: Cell[][]): Cell {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (p === 0) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (
            nr >= 0 &&
            nr < ROWS &&
            nc >= 0 &&
            nc < COLS &&
            board[nr][nc] === p
          ) {
            count++;
          }
        }
        if (count === 4) return p;
      }
    }
  }
  return 0;
}

function scoreWindow(w: Cell[], ai: Cell, opp: Cell): number {
  const aiCount = w.filter((x) => x === ai).length;
  const oppCount = w.filter((x) => x === opp).length;
  const emptyCount = w.filter((x) => x === 0).length;

  if (aiCount === 4) return 10000;
  if (oppCount === 4) return -10000;
  if (aiCount === 3 && emptyCount === 1) return 18;
  if (aiCount === 2 && emptyCount === 2) return 5;
  if (oppCount === 3 && emptyCount === 1) return -22;
  if (oppCount === 2 && emptyCount === 2) return -4;
  return 0;
}

function evaluateBoard(board: Cell[][]): number {
  let score = 0;
  // Mild center preference (not overpowering!)
  for (let r = 0; r < ROWS; r++) {
    if (board[r][3] === 2) score += 3;
    if (board[r][2] === 2 || board[r][4] === 2) score += 2;
  }

  // Horizontal
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow(
        [board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]],
        2,
        1
      );
    }
  }
  // Vertical
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) {
      score += scoreWindow(
        [board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]],
        2,
        1
      );
    }
  }
  // Diagonals
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow(
        [
          board[r][c],
          board[r + 1][c + 1],
          board[r + 2][c + 2],
          board[r + 3][c + 3],
        ],
        2,
        1
      );
      score += scoreWindow(
        [
          board[r + 3][c],
          board[r + 2][c + 1],
          board[r + 1][c + 2],
          board[r][c + 3],
        ],
        2,
        1
      );
    }
  }
  return score;
}

function minimax(
  board: Cell[][],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): { col: number; score: number } {
  const valid = [3, 2, 4, 1, 5, 0, 6].filter((c) => board[0][c] === 0);
  const w = checkWinner(board);
  if (w === 2) return { col: -1, score: 100000 + depth * 100 };
  if (w === 1) return { col: -1, score: -100000 - depth * 100 };
  if (valid.length === 0) return { col: -1, score: 0 };
  if (depth === 0) return { col: -1, score: evaluateBoard(board) };

  if (maximizing) {
    let bestScore = -Infinity;
    let bestCols: number[] = [valid[0]];
    for (const c of valid) {
      const next = dropInCol(board, c, 2)!;
      const res = minimax(next, depth - 1, alpha, beta, false);
      if (res.score > bestScore) {
        bestScore = res.score;
        bestCols = [c];
      } else if (res.score === bestScore) {
        bestCols.push(c);
      }
      alpha = Math.max(alpha, bestScore);
      if (alpha >= beta) break;
    }
    return {
      col: bestCols[Math.floor(Math.random() * bestCols.length)],
      score: bestScore,
    };
  } else {
    let bestScore = Infinity;
    let bestCols: number[] = [valid[0]];
    for (const c of valid) {
      const next = dropInCol(board, c, 1)!;
      const res = minimax(next, depth - 1, alpha, beta, true);
      if (res.score < bestScore) {
        bestScore = res.score;
        bestCols = [c];
      } else if (res.score === bestScore) {
        bestCols.push(c);
      }
      beta = Math.min(beta, bestScore);
      if (alpha >= beta) break;
    }
    return {
      col: bestCols[Math.floor(Math.random() * bestCols.length)],
      score: bestScore,
    };
  }
}

function chooseAiCol(
  board: Cell[][],
  difficulty: "beginner" | "intermediate" | "hard"
): number {
  const valid = Array.from({ length: COLS }, (_, c) => c).filter(
    (c) => board[0][c] === 0
  );
  if (difficulty === "beginner" && Math.random() < 0.45) {
    return valid[Math.floor(Math.random() * valid.length)];
  }
  const depth =
    difficulty === "beginner" ? 1 : difficulty === "intermediate" ? 2 : 4;
  const res = minimax(board, depth, -Infinity, Infinity, true);
  return res.col !== -1 ? res.col : valid[0];
}

export function Connect4Game({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const [board, setBoard] = useState<Cell[][]>(() => createBoard());
  const [boardHistory, setBoardHistory] = useState<Cell[][][]>([]);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [status, setStatus] = useState<"playing" | "finished">("playing");
  const [msg, setMsg] = useState("Red's turn! Click a column to drop a disc.");

  useEffect(() => {
    setBoard(createBoard());
    setBoardHistory([]);
    setTurn(1);
    setStatus("playing");
    setMsg("Red's turn! Click a column to drop a disc.");
  }, [resetSignal, controls.playMode]);

  useEffect(() => {
    if (controls.playMode !== "ai" || status !== "playing" || turn !== 2) return;
    const timer = setTimeout(() => {
      const col = chooseAiCol(board, controls.aiDifficulty);
      const next = dropInCol(board, col, 2);
      if (!next) return;
      setBoard(next);
      const w = checkWinner(next);
      if (w === 2) {
        setStatus("finished");
        setMsg("Bot (Yellow) connected 4!");
        controls.recordGameEnd(false, "Bot connected 4 first!");
      } else if (next[0].every((x) => x !== 0)) {
        setStatus("finished");
        setMsg("Board full — Draw!");
        controls.recordGameEnd(false, "Connect 4 ended in a draw.");
      } else {
        setTurn(1);
        setMsg("Your turn (Red)!");
      }
    }, 550);
    return () => clearTimeout(timer);
  }, [board, turn, status, controls]);

  const handleDrop = (col: number) => {
    if (status !== "playing" || board[0][col] !== 0) return;
    if (controls.playMode === "ai" && turn === 2) return;

    const label = turn === 1 ? "Red" : "Yellow";
    controls.requestTurnGate(`${label} drops in Column ${col + 1}`, (res) => {
      if (!res.correct && res.ruleApplied === "skip_turn") {
        setTurn(turn === 1 ? 2 : 1);
        setMsg(`${label} missed the question — turn skipped!`);
        return;
      }
      const next = dropInCol(board, col, turn);
      if (!next) return;
      setBoardHistory((prev) => [...prev, board]);
      setBoard(next);
      const w = checkWinner(next);
      if (w !== 0) {
        setStatus("finished");
        setMsg(`${label} connected 4 and won!`);
        controls.recordGameEnd(
          controls.playMode === "pass_and_play" ? true : w === 1,
          `${label} connected 4!`
        );
      } else if (next[0].every((x) => x !== 0)) {
        setStatus("finished");
        setMsg("Draw!");
        controls.recordGameEnd(false, "Connect 4 ended in a draw.");
      } else {
        setTurn(turn === 1 ? 2 : 1);
        setMsg(`${turn === 1 ? "Yellow" : "Red"}'s turn!`);
      }
    });
  };

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <p className="text-sm font-black text-white">{msg}</p>
        {boardHistory.length > 0 && status === "playing" && (
          <button
            type="button"
            onClick={() => {
              controls.requestForcedQuestion("Undo Connect 4 Move", (res) => {
                if (!res.correct) {
                  setMsg("Missed question — Undo cancelled!");
                  return;
                }
                const prevBoard = boardHistory[boardHistory.length - 1];
                setBoardHistory((h) => h.slice(0, -1));
                setBoard(prevBoard);
                setTurn(1);
                setMsg("↩️ Undid your last move!");
              });
            }}
            className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25"
          >
            ↩️ Undo (1 Q)
          </button>
        )}
      </div>
      <div className="grid grid-cols-7 gap-2 rounded-2xl border-4 border-blue-700 bg-blue-800 p-3 shadow-2xl">
        {board.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => handleDrop(c)}
              className={`h-10 w-10 sm:h-12 sm:w-12 rounded-full border-2 shadow-inner transition hover:scale-105 ${
                cell === 1
                  ? "border-rose-300 bg-rose-500"
                  : cell === 2
                    ? "border-amber-200 bg-amber-400"
                    : "border-blue-950 bg-slate-950/90"
              }`}
            />
          ))
        )}
      </div>
    </div>
  );
}
