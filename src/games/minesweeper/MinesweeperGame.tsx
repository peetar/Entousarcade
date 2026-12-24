"use client";

import React, { useEffect, useState } from "react";
import { Bomb, Flag, Shield, Zap } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";
import { useArcade } from "@/context/ArcadeContext";

interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adj: number;
}

const ROWS = 9;
const COLS = 9;
const MINES = 12;

function createEmptyGrid(): Cell[][] {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adj: 0,
    }))
  );
}

function populateMines(safeR: number, safeC: number): Cell[][] {
  const grid = createEmptyGrid();
  let placed = 0;
  while (placed < MINES) {
    const r = Math.floor(Math.random() * ROWS);
    const c = Math.floor(Math.random() * COLS);
    if (
      grid[r][c].mine ||
      (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1)
    ) {
      continue;
    }
    grid[r][c].mine = true;
    placed++;
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (
            nr >= 0 &&
            nr < ROWS &&
            nc >= 0 &&
            nc < COLS &&
            grid[nr][nc].mine
          ) {
            count++;
          }
        }
      }
      grid[r][c].adj = count;
    }
  }
  return grid;
}

function floodReveal(grid: Cell[][], startR: number, startC: number): Cell[][] {
  const next = grid.map((row) => row.map((cell) => ({ ...cell })));
  const queue: [number, number][] = [[startR, startC]];
  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    if (next[r][c].revealed || next[r][c].flagged) continue;
    next[r][c].revealed = true;
    if (next[r][c].adj === 0 && !next[r][c].mine) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (
            nr >= 0 &&
            nr < ROWS &&
            nc >= 0 &&
            nc < COLS &&
            !next[nr][nc].revealed
          ) {
            queue.push([nr, nc]);
          }
        }
      }
    }
  }
  return next;
}

const NUM_COLORS: Record<number, string> = {
  1: "text-sky-400",
  2: "text-emerald-400",
  3: "text-rose-400",
  4: "text-violet-400",
  5: "text-amber-400",
  6: "text-cyan-400",
  7: "text-pink-400",
  8: "text-slate-200",
};

export function MinesweeperGame({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const { hasExpansion } = useArcade();
  const startShields = hasExpansion("minesweeper-aegis-pack") ? 3 : 1;
  const [grid, setGrid] = useState<Cell[][]>(() => createEmptyGrid());
  const [initialized, setInitialized] = useState(false);
  const [clicksLeft, setClicksLeft] = useState(4);
  const [shields, setShields] = useState(startShields);
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const [message, setMessage] = useState(
    "Click any tile to start! Answer a question whenever you need +4 clicks or a Mine Shield."
  );

  useEffect(() => {
    setGrid(createEmptyGrid());
    setInitialized(false);
    setClicksLeft(4);
    setShields(startShields);
    setStatus("playing");
    setMessage(`Click any tile to start! You have 4 clicks and ${startShields} Mine Shield(s).`);
  }, [resetSignal, startShields]);

  const rechargeClicks = () => {
    controls.requestTurnGate("Recharge Minesweeper Clicks", (res) => {
      if (res.correct) {
        setClicksLeft((c) => c + 4);
        setMessage("Correct! +4 clicks added!");
      } else if (res.ruleApplied === "penalty") {
        setClicksLeft((c) => c + 2);
        setMessage("Missed — penalty applied: +2 clicks.");
      } else {
        setMessage("Missed question! Try again to unlock more clicks.");
      }
    });
  };

  const revealTile = (r: number, c: number) => {
    if (status !== "playing") return;
    if (flagMode) {
      toggleFlag(r, c);
      return;
    }
    if (grid[r][c].revealed || grid[r][c].flagged) return;

    if (clicksLeft <= 0) {
      rechargeClicks();
      return;
    }

    let working = grid;
    if (!initialized) {
      working = populateMines(r, c);
      setInitialized(true);
    }

    if (working[r][c].mine) {
      if (shields > 0) {
        setShields((s) => s - 1);
        const flagged = working.map((row, ri) =>
          row.map((cell, ci) =>
            ri === r && ci === c ? { ...cell, flagged: true } : cell
          )
        );
        setGrid(flagged);
        setClicksLeft((cl) => Math.max(0, cl - 1));
        setMessage("🛡️ Mine Shield saved you and flagged that mine!");
        return;
      }

      const revealedAll = working.map((row) =>
        row.map((cell) => (cell.mine ? { ...cell, revealed: true } : cell))
      );
      setGrid(revealedAll);
      setStatus("lost");
      setMessage("💥 Boom! You hit a mine.");
      controls.recordGameEnd(false, "Hit a mine in Minesweeper — try again!");
      return;
    }

    const next = floodReveal(working, r, c);
    setGrid(next);
    setClicksLeft((cl) => Math.max(0, cl - 1));

    const safeRemaining = next
      .flat()
      .filter((cell) => !cell.mine && !cell.revealed).length;
    if (safeRemaining === 0) {
      setStatus("won");
      setMessage("🎉 Cleared all safe tiles! Victory!");
      controls.recordGameEnd(true, "Cleared the entire Minesweeper board!");
    }
  };

  const toggleFlag = (r: number, c: number) => {
    if (status !== "playing" || grid[r][c].revealed) return;
    setGrid((prev) =>
      prev.map((row, ri) =>
        row.map((cell, ci) =>
          ri === r && ci === c ? { ...cell, flagged: !cell.flagged } : cell
        )
      )
    );
  };

  const flagsPlaced = grid.flat().filter((c) => c.flagged).length;

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      <div className="flex w-full max-w-md flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <span className="inline-flex items-center gap-1 rounded-xl bg-slate-950 px-3 py-1.5 text-rose-300">
          <Bomb className="h-4 w-4" />
          Mines: {MINES - flagsPlaced}
        </span>
        <span className="inline-flex items-center gap-1 rounded-xl bg-slate-950 px-3 py-1.5 text-sky-300">
          <Shield className="h-4 w-4" />
          Shields: {shields}
        </span>
        <span className="inline-flex items-center gap-1 rounded-xl bg-slate-950 px-3 py-1.5 text-amber-300">
          <Zap className="h-4 w-4" />
          Clicks: {clicksLeft}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setFlagMode((f) => !f)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
            flagMode
              ? "bg-rose-600 text-white"
              : "border border-slate-700 bg-slate-950 text-slate-300"
          }`}
        >
          <Flag className="h-3.5 w-3.5" />
          Flag Mode: {flagMode ? "ON" : "OFF"}
        </button>
        <button
          type="button"
          onClick={rechargeClicks}
          disabled={status !== "playing"}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          <Zap className="h-3.5 w-3.5" />
          Answer Question (+4 Clicks)
        </button>
      </div>

      <p className="text-center text-xs font-semibold text-slate-300">
        {message}
      </p>

      <div className="grid grid-cols-9 gap-1 rounded-2xl border-2 border-slate-700 bg-slate-950 p-2">
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => revealTile(r, c)}
              onContextMenu={(e) => {
                e.preventDefault();
                toggleFlag(r, c);
              }}
              className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg text-sm font-black transition ${
                cell.revealed
                  ? cell.mine
                    ? "bg-rose-600 text-white"
                    : "bg-slate-800/90"
                  : "bg-slate-700 hover:bg-slate-600 active:scale-95"
              }`}
            >
              {cell.revealed ? (
                cell.mine ? (
                  "💣"
                ) : cell.adj > 0 ? (
                  <span className={NUM_COLORS[cell.adj]}>{cell.adj}</span>
                ) : (
                  ""
                )
              ) : cell.flagged ? (
                "🚩"
              ) : (
                ""
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
