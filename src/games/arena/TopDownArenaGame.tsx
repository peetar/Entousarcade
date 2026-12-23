"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Gem, Zap } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";

const W = 11;
const H = 9;
const GOAL_GEMS = 10;

type Pt = { x: number; y: number };

const STATION: Pt = { x: 5, y: 4 };

function spawnGems(count: number, avoid: Pt): Pt[] {
  const list: Pt[] = [];
  while (list.length < count) {
    const p = {
      x: Math.floor(Math.random() * W),
      y: Math.floor(Math.random() * H),
    };
    if (
      (p.x === avoid.x && p.y === avoid.y) ||
      (p.x === STATION.x && p.y === STATION.y) ||
      list.some((g) => g.x === p.x && g.y === p.y)
    ) {
      continue;
    }
    list.push(p);
  }
  return list;
}

export function TopDownArenaGame({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const [player, setPlayer] = useState<Pt>({ x: 1, y: 1 });
  const [gems, setGems] = useState<Pt[]>(() => spawnGems(5, { x: 1, y: 1 }));
  const [collected, setCollected] = useState(0);
  const [energy, setEnergy] = useState(25);
  const [status, setStatus] = useState<"playing" | "won">("playing");
  const [msg, setMsg] = useState(
    "Roam freely with WASD / Arrows! Moving costs 1 Energy. Visit ⚡ or click Recharge to answer questions for +30 Energy!"
  );

  useEffect(() => {
    setPlayer({ x: 1, y: 1 });
    setGems(spawnGems(5, { x: 1, y: 1 }));
    setCollected(0);
    setEnergy(25);
    setStatus("playing");
    setMsg("Collect 10 Gems! Step on the ⚡ Question Station anytime to recharge Energy.");
  }, [resetSignal]);

  const recharge = useCallback(() => {
    controls.requestTurnGate("Recharge Arena Energy", (res) => {
      if (res.correct) {
        setEnergy((e) => Math.min(100, e + 30));
        setMsg("⚡ Recharged +30 Energy! Keep exploring!");
      } else if (res.ruleApplied === "penalty") {
        setEnergy((e) => Math.min(100, e + 12));
        setMsg("Missed question — gained +12 Energy.");
      } else {
        setMsg("Missed question! Try again to recharge Energy.");
      }
    });
  }, [controls]);

  const move = useCallback(
    (dx: number, dy: number) => {
      if (status !== "playing") return;
      if (energy <= 0) {
        setMsg("Out of Energy! Answer a question to recharge.");
        recharge();
        return;
      }

      const nx = Math.max(0, Math.min(W - 1, player.x + dx));
      const ny = Math.max(0, Math.min(H - 1, player.y + dy));
      if (nx === player.x && ny === player.y) return;

      setPlayer({ x: nx, y: ny });
      setEnergy((e) => Math.max(0, e - 1));

      if (nx === STATION.x && ny === STATION.y) {
        recharge();
        return;
      }

      if (gems.some((g) => g.x === nx && g.y === ny)) {
        const nextCollected = collected + 1;
        setCollected(nextCollected);
        const remaining = gems.filter((g) => !(g.x === nx && g.y === ny));
        if (nextCollected >= GOAL_GEMS) {
          setGems([]);
          setStatus("won");
          setMsg("🏆 You collected all 10 Gems!");
          controls.recordGameEnd(true, "Collected all 10 Gems in the Top-Down Arena!");
        } else {
          setGems(
            remaining.length <= 2
              ? [...remaining, ...spawnGems(3, { x: nx, y: ny })]
              : remaining
          );
          setMsg(`💎 Gem collected! (${nextCollected}/${GOAL_GEMS})`);
        }
      }
    },
    [status, energy, player, gems, collected, recharge, controls]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        move(0, -1);
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        move(0, 1);
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        move(-1, 0);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        move(1, 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move]);

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      <div className="flex w-full max-w-lg flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-black">
          <span className="inline-flex items-center gap-1 rounded-xl bg-sky-500/15 px-3 py-1.5 text-sky-300">
            <Gem className="h-4 w-4" />
            Gems: {collected} / {GOAL_GEMS}
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-amber-500/15 px-3 py-1.5 text-amber-300">
            <Zap className="h-4 w-4" />
            Energy: {energy}
          </span>
        </div>
        <button
          type="button"
          onClick={recharge}
          disabled={status !== "playing"}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-amber-400"
        >
          <Zap className="h-3.5 w-3.5" />
          Question Station (+30 Energy)
        </button>
      </div>

      <p className="text-center text-xs font-semibold text-slate-300">{msg}</p>

      <div className="grid grid-cols-11 gap-1 rounded-2xl border-2 border-indigo-500/30 bg-slate-950 p-2">
        {Array.from({ length: W * H }).map((_, i) => {
          const x = i % W;
          const y = Math.floor(i / W);
          const isPlayer = player.x === x && player.y === y;
          const isStation = STATION.x === x && STATION.y === y;
          const isGem = gems.some((g) => g.x === x && g.y === y);

          return (
            <div
              key={i}
              className={`flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg text-lg ${
                isStation
                  ? "border border-amber-400 bg-amber-500/20"
                  : "bg-slate-900/90"
              }`}
            >
              {isPlayer ? "🧑‍🎓" : isStation ? "⚡" : isGem ? "💎" : ""}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <div />
        <button
          type="button"
          onClick={() => move(0, -1)}
          className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <div />
        <button
          type="button"
          onClick={() => move(-1, 0)}
          className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => move(0, 1)}
          className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
        >
          <ArrowDown className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => move(1, 0)}
          className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
