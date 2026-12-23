"use client";

import React, { useEffect, useState } from "react";
import { Crosshair, RotateCw, Shuffle } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";

const SIZE = 10;
const CLASSIC_SHIPS = [
  { name: "Carrier", len: 5 },
  { name: "Battleship", len: 4 },
  { name: "Cruiser", len: 3 },
  { name: "Submarine", len: 3 },
  { name: "Destroyer", len: 2 },
];
const COLS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

type Cell = "water" | "ship" | "hit" | "miss";

function createEmptyBoard(): Cell[][] {
  return Array.from({ length: SIZE }, () => Array<Cell>(SIZE).fill("water"));
}

function canPlaceShip(
  board: Cell[][],
  r: number,
  c: number,
  len: number,
  horiz: boolean
): boolean {
  for (let k = 0; k < len; k++) {
    const nr = r + (horiz ? 0 : k);
    const nc = c + (horiz ? k : 0);
    if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) return false;
    if (board[nr][nc] !== "water") return false;
  }
  return true;
}

function placeShipOnBoard(
  board: Cell[][],
  r: number,
  c: number,
  len: number,
  horiz: boolean
): Cell[][] {
  const next = board.map((row) => [...row]);
  for (let k = 0; k < len; k++) {
    next[r + (horiz ? 0 : k)][c + (horiz ? k : 0)] = "ship";
  }
  return next;
}

function createRandomFleet(): Cell[][] {
  let grid = createEmptyBoard();
  for (const ship of CLASSIC_SHIPS) {
    let placed = false;
    while (!placed) {
      const horiz = Math.random() > 0.5;
      const r = Math.floor(Math.random() * SIZE);
      const c = Math.floor(Math.random() * SIZE);
      if (canPlaceShip(grid, r, c, ship.len, horiz)) {
        grid = placeShipOnBoard(grid, r, c, ship.len, horiz);
        placed = true;
      }
    }
  }
  return grid;
}

function countShipsRemaining(board: Cell[][]): number {
  return board.flat().filter((c) => c === "ship").length;
}

export function BattleshipGame({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const [phase, setPhase] = useState<"placing" | "playing" | "finished">(
    "placing"
  );
  const [placingIdx, setPlacingIdx] = useState(0);
  const [horizontal, setHorizontal] = useState(true);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);

  const [myBoard, setMyBoard] = useState<Cell[][]>(() => createEmptyBoard());
  const [enemyBoard, setEnemyBoard] = useState<Cell[][]>(() =>
    createRandomFleet()
  );
  /** Smart Hunt-and-Target Bot AI queue: stores orthogonal neighbors of hits so bot scans around hits! */
  const [botTargetQueue, setBotTargetQueue] = useState<[number, number][]>([]);
  const [msg, setMsg] = useState(
    "Setup Phase: Place your Carrier (length 5) on Your Fleet grid below! Press Rotate to switch Horizontal/Vertical."
  );

  useEffect(() => {
    setPhase("placing");
    setPlacingIdx(0);
    setHorizontal(true);
    setHoverCell(null);
    setMyBoard(createEmptyBoard());
    setEnemyBoard(createRandomFleet());
    setBotTargetQueue([]);
    setMsg(
      "Setup Phase: Click on Your Fleet (10×10) to place your Carrier (5 tiles)."
    );
  }, [resetSignal]);

  const currentShip = CLASSIC_SHIPS[placingIdx];

  const handlePlaceClick = (r: number, c: number) => {
    if (phase !== "placing" || !currentShip) return;
    if (!canPlaceShip(myBoard, r, c, currentShip.len, horizontal)) {
      setMsg(
        `Can't place ${currentShip.name} (${currentShip.len}) there — it overlaps or goes off the 10×10 grid!`
      );
      return;
    }
    const next = placeShipOnBoard(myBoard, r, c, currentShip.len, horizontal);
    setMyBoard(next);
    const nextIdx = placingIdx + 1;
    if (nextIdx >= CLASSIC_SHIPS.length) {
      setPhase("playing");
      setHoverCell(null);
      setMsg(
        "⚓ All 5 ships placed (5, 4, 3, 3, 2)! Click any Enemy Waters square (A1–J10) to fire!"
      );
    } else {
      setPlacingIdx(nextIdx);
      setMsg(
        `Placed ${currentShip.name}! Now place your ${CLASSIC_SHIPS[nextIdx].name} (length ${CLASSIC_SHIPS[nextIdx].len}).`
      );
    }
  };

  const handleRandomizeMyFleet = () => {
    setMyBoard(createRandomFleet());
    setPlacingIdx(CLASSIC_SHIPS.length);
    setPhase("playing");
    setHoverCell(null);
    setMsg(
      "⚓ Fleet randomly deployed (5, 4, 3, 3, 2)! Click any Enemy Waters tile to fire!"
    );
  };

  const botFireBack = (
    currentMyBoard: Cell[][],
    currentQueue: [number, number][]
  ) => {
    let queue = currentQueue.filter(
      ([r, c]) =>
        r >= 0 &&
        r < SIZE &&
        c >= 0 &&
        c < SIZE &&
        (currentMyBoard[r][c] === "water" || currentMyBoard[r][c] === "ship")
    );

    let target: [number, number] | null = null;
    if (queue.length > 0) {
      // Target Mode: scan around previous hit!
      target = queue[0];
      queue = queue.slice(1);
    } else {
      // Hunt Mode: prefer checkerboard parity to locate ships faster
      const parityTargets: [number, number][] = [];
      const anyTargets: [number, number][] = [];
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (currentMyBoard[r][c] === "water" || currentMyBoard[r][c] === "ship") {
            anyTargets.push([r, c]);
            if ((r + c) % 2 === 0) parityTargets.push([r, c]);
          }
        }
      }
      const pool = parityTargets.length > 0 ? parityTargets : anyTargets;
      if (pool.length === 0) return;
      target = pool[Math.floor(Math.random() * pool.length)];
    }

    const [r, c] = target;
    const next = currentMyBoard.map((row) => [...row]);
    const hit = next[r][c] === "ship";
    next[r][c] = hit ? "hit" : "miss";

    if (hit) {
      // Push 4 orthogonal neighbors to front of target queue so bot scans around the hit!
      const rawNeighbors: [number, number][] = [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ];
      const neighbors = rawNeighbors.filter(
        ([nr, nc]) =>
          nr >= 0 &&
          nr < SIZE &&
          nc >= 0 &&
          nc < SIZE &&
          (next[nr][nc] === "water" || next[nr][nc] === "ship")
      );
      queue = [...neighbors, ...queue];
    }

    setMyBoard(next);
    setBotTargetQueue(queue);

    if (countShipsRemaining(next) === 0) {
      setPhase("finished");
      setMsg("💥 Enemy sank your entire 17-tile fleet!");
      controls.recordGameEnd(false, "The enemy fleet sank all 5 of your ships!");
    } else {
      setMsg(
        hit
          ? `💥 Enemy HIT your ship at ${COLS[c]}${r + 1} and is scanning nearby! Your turn to fire.`
          : `🌊 Enemy missed at ${COLS[c]}${r + 1}. Your turn to fire!`
      );
    }
  };

  const handleFire = (r: number, c: number) => {
    if (phase !== "playing") return;
    if (enemyBoard[r][c] === "hit" || enemyBoard[r][c] === "miss") return;

    controls.requestTurnGate(`Fire at ${COLS[c]}${r + 1}`, (res) => {
      if (!res.correct && res.ruleApplied === "skip_turn") {
        setMsg("Missed question — enemy fires back!");
        botFireBack(myBoard, botTargetQueue);
        return;
      }

      const nextEnemy = enemyBoard.map((row) => [...row]);
      const isHit = nextEnemy[r][c] === "ship";
      nextEnemy[r][c] = isHit ? "hit" : "miss";
      setEnemyBoard(nextEnemy);

      if (countShipsRemaining(nextEnemy) === 0) {
        setPhase("finished");
        setMsg("🎯 Direct Hit! You sank all 5 enemy ships (5, 4, 3, 3, 2)!");
        controls.recordGameEnd(true, "You sank the entire 10×10 enemy fleet!");
        return;
      }

      setMsg(
        isHit
          ? `🔥 HIT at ${COLS[c]}${r + 1}! Enemy returning fire...`
          : `💦 Splash at ${COLS[c]}${r + 1}. Enemy returning fire...`
      );
      setTimeout(() => botFireBack(myBoard, botTargetQueue), 450);
    });
  };

  const previewSet = new Set<string>();
  let previewValid = false;
  if (phase === "placing" && hoverCell && currentShip) {
    const [hr, hc] = hoverCell;
    previewValid = canPlaceShip(myBoard, hr, hc, currentShip.len, horizontal);
    for (let k = 0; k < currentShip.len; k++) {
      const nr = hr + (horizontal ? 0 : k);
      const nc = hc + (horizontal ? k : 0);
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
        previewSet.add(`${nr}-${nc}`);
      }
    }
  }

  return (
    <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <span className="flex items-center gap-1.5 text-sm font-black text-white">
          <Crosshair className="h-4 w-4 text-rose-400" />
          {msg}
        </span>
        <span className="text-sky-300">
          Enemy Ship Tiles: {countShipsRemaining(enemyBoard)}/17 • Yours:{" "}
          {countShipsRemaining(myBoard)}/17
        </span>
      </div>

      {phase === "placing" && currentShip && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/25 px-4 py-3">
          <div className="text-xs font-bold text-amber-200">
            Placing Ship {placingIdx + 1}/5:{" "}
            <strong className="text-white">
              {currentShip.name} (Length {currentShip.len})
            </strong>{" "}
            — Orientation: {horizontal ? "Horizontal →" : "Vertical ↓"}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHorizontal((h) => !h)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-500"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Rotate ({horizontal ? "Horiz" : "Vert"})
            </button>
            <button
              type="button"
              onClick={handleRandomizeMyFleet}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-amber-400"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Auto-Place Fleet
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Player Fleet (10x10) */}
        <div className="flex flex-col items-center gap-1.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
            Your Fleet (10×10){" "}
            {phase === "placing" ? "— Click to Place Ships" : ""}
          </h3>
          <div className="rounded-2xl border border-slate-700 bg-slate-950/90 p-2">
            <div className="mb-1 grid grid-cols-11 gap-0.5 text-center text-[9px] font-bold text-slate-500">
              <div />
              {COLS.map((ch) => (
                <div key={ch}>{ch}</div>
              ))}
            </div>
            {myBoard.map((row, r) => (
              <div key={r} className="mb-0.5 grid grid-cols-11 gap-0.5">
                <div className="flex items-center justify-center text-[9px] font-bold text-slate-500">
                  {r + 1}
                </div>
                {row.map((cell, c) => {
                  const isPreview = previewSet.has(`${r}-${c}`);
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      disabled={phase !== "placing"}
                      onMouseEnter={() =>
                        phase === "placing" && setHoverCell([r, c])
                      }
                      onMouseLeave={() => setHoverCell(null)}
                      onClick={() => handlePlaceClick(r, c)}
                      className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded text-xs font-black transition ${
                        isPreview
                          ? previewValid
                            ? "bg-emerald-500/80 ring-1 ring-emerald-300"
                            : "bg-rose-500/80 ring-1 ring-rose-300"
                          : cell === "hit"
                            ? "bg-rose-600 text-white"
                            : cell === "ship"
                              ? "bg-amber-600/85 text-white"
                              : cell === "miss"
                                ? "bg-slate-800 text-slate-500"
                                : "bg-slate-900 hover:bg-slate-800"
                      }`}
                    >
                      {cell === "hit"
                        ? "🔥"
                        : cell === "ship"
                          ? "⛵"
                          : cell === "miss"
                            ? "•"
                            : ""}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Enemy Waters (10x10) */}
        <div className="flex flex-col items-center gap-1.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
            Enemy Waters (10×10){" "}
            {phase === "playing" ? "— Click to Fire!" : "(Place your fleet first)"}
          </h3>
          <div
            className={`rounded-2xl border border-sky-500/30 bg-sky-950/60 p-2 ${
              phase === "placing" ? "opacity-50" : ""
            }`}
          >
            <div className="mb-1 grid grid-cols-11 gap-0.5 text-center text-[9px] font-bold text-sky-300/70">
              <div />
              {COLS.map((ch) => (
                <div key={ch}>{ch}</div>
              ))}
            </div>
            {enemyBoard.map((row, r) => (
              <div key={r} className="mb-0.5 grid grid-cols-11 gap-0.5">
                <div className="flex items-center justify-center text-[9px] font-bold text-sky-300/70">
                  {r + 1}
                </div>
                {row.map((cell, c) => (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    disabled={phase !== "playing"}
                    onClick={() => handleFire(r, c)}
                    className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded text-xs font-black transition ${
                      cell === "hit"
                        ? "bg-rose-600 text-white"
                        : cell === "miss"
                          ? "bg-slate-800 text-slate-400"
                          : "bg-sky-900/80 hover:bg-sky-700"
                    }`}
                  >
                    {cell === "hit" ? "💥" : cell === "miss" ? "•" : ""}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
