"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Zap } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";

type Board = number[][];

function addRandomTile(board: Board): Board {
  const empty: [number, number][] = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) if (board[r][c] === 0) empty.push([r, c]);
  if (empty.length === 0) return board;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = board.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function createInitialBoard(): Board {
  const b = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  return addRandomTile(addRandomTile(b));
}

function slideRowLeft(row: number[]): { next: number[]; gained: number } {
  const nonZero = row.filter((v) => v !== 0);
  let gained = 0;
  const merged: number[] = [];
  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      gained += val;
      i++;
    } else {
      merged.push(nonZero[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return { next: merged, gained };
}

function rotateCW(b: Board): Board {
  return [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => b[3 - c][r]));
}

function moveBoard(
  board: Board,
  dir: "left" | "right" | "up" | "down"
): { next: Board; moved: boolean; gained: number } {
  const rotations =
    dir === "left" ? 0 : dir === "down" ? 1 : dir === "right" ? 2 : 3;
  let working = board.map((r) => [...r]);
  for (let i = 0; i < rotations; i++) working = rotateCW(working);

  let gained = 0;
  let moved = false;
  const slid = working.map((row) => {
    const res = slideRowLeft(row);
    gained += res.gained;
    if (res.next.some((v, idx) => v !== row[idx])) moved = true;
    return res.next;
  });

  let restored = slid;
  for (let i = 0; i < (4 - rotations) % 4; i++) restored = rotateCW(restored);
  return { next: moved ? addRandomTile(restored) : board, moved, gained };
}

const TILE_COLORS: Record<number, string> = {
  0: "bg-slate-900 text-transparent",
  2: "bg-slate-200 text-slate-900",
  4: "bg-amber-100 text-slate-900",
  8: "bg-orange-300 text-slate-950",
  16: "bg-orange-500 text-white",
  32: "bg-rose-500 text-white",
  64: "bg-rose-600 text-white",
  128: "bg-amber-400 text-slate-950",
  256: "bg-yellow-400 text-slate-950",
  512: "bg-emerald-400 text-slate-950",
  1024: "bg-cyan-400 text-slate-950",
  2048: "bg-indigo-500 text-white",
};

export function Game2048({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const [board, setBoard] = useState<Board>(() => createInitialBoard());
  const [prevSnapshot, setPrevSnapshot] = useState<{
    board: Board;
    score: number;
  } | null>(null);
  const [score, setScore] = useState(0);
  const [swipesLeft, setSwipesLeft] = useState(6);
  const [wonReported, setWonReported] = useState(false);

  useEffect(() => {
    setBoard(createInitialBoard());
    setPrevSnapshot(null);
    setScore(0);
    setSwipesLeft(6);
    setWonReported(false);
  }, [resetSignal]);

  const rechargeSwipes = useCallback(() => {
    controls.requestTurnGate("Earn +6 Swipes in 2048", (res) => {
      if (res.correct) setSwipesLeft((s) => s + 6);
      else if (res.ruleApplied === "penalty") setSwipesLeft((s) => s + 3);
    });
  }, [controls]);

  const doSwipe = useCallback(
    (dir: "left" | "right" | "up" | "down") => {
      if (swipesLeft <= 0) {
        rechargeSwipes();
        return;
      }
      const res = moveBoard(board, dir);
      if (!res.moved) return;
      setPrevSnapshot({ board, score });
      setBoard(res.next);
      setScore((s) => s + res.gained);
      setSwipesLeft((s) => Math.max(0, s - 1));
      if (!wonReported && res.next.flat().some((v) => v >= 512)) {
        setWonReported(true);
        controls.recordGameEnd(true, `Reached a 512+ tile with score ${score + res.gained}!`);
      }
    },
    [swipesLeft, rechargeSwipes, board, wonReported, controls, score]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") {
        e.preventDefault();
        doSwipe("left");
      } else if (e.key === "ArrowRight" || e.key === "d") {
        e.preventDefault();
        doSwipe("right");
      } else if (e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        doSwipe("up");
      } else if (e.key === "ArrowDown" || e.key === "s") {
        e.preventDefault();
        doSwipe("down");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doSwipe]);

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      <div className="flex w-full max-w-sm flex-wrap items-center justify-between gap-2 text-xs font-black">
        <span className="rounded-xl bg-slate-950 px-3 py-1.5 text-white">
          Score: {score}
        </span>
        <span className="rounded-xl bg-amber-500/15 px-3 py-1.5 text-amber-300">
          Swipes: {swipesLeft}
        </span>
        {prevSnapshot && (
          <button
            type="button"
            onClick={() => {
              controls.requestForcedQuestion("Undo 2048 Swipe", (res) => {
                if (!res.correct) return;
                setBoard(prevSnapshot.board);
                setScore(prevSnapshot.score);
                setPrevSnapshot(null);
              });
            }}
            className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-amber-200 hover:bg-amber-500/25"
          >
            ↩️ Undo (1 Q)
          </button>
        )}
        <button
          type="button"
          onClick={rechargeSwipes}
          className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-white hover:bg-indigo-500"
        >
          <Zap className="h-3.5 w-3.5" />
          +6 Swipes
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2 rounded-2xl border-2 border-slate-700 bg-slate-950 p-3">
        {board.flat().map((val, idx) => (
          <div
            key={idx}
            className={`flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-xl text-xl font-black transition ${
              TILE_COLORS[val] || "bg-fuchsia-500 text-white"
            }`}
          >
            {val || ""}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <div />
        <button
          type="button"
          onClick={() => doSwipe("up")}
          className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <div />
        <button
          type="button"
          onClick={() => doSwipe("left")}
          className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => doSwipe("down")}
          className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
        >
          <ArrowDown className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => doSwipe("right")}
          className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
