"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Zap } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";
import { useArcade } from "@/context/ArcadeContext";

const SIZE = 15;
const WIN_APPLES = 12;

type Pt = { x: number; y: number };

function randomApple(snake: Pt[]): Pt {
  while (true) {
    const p = {
      x: Math.floor(Math.random() * SIZE),
      y: Math.floor(Math.random() * SIZE),
    };
    if (!snake.some((s) => s.x === p.x && s.y === p.y)) return p;
  }
}

export function SnakeGame({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const { hasExpansion } = useArcade();
  const startEnergy = hasExpansion("snake-turbo-pack") ? 70 : 40;
  const [snake, setSnake] = useState<Pt[]>([
    { x: 5, y: 7 },
    { x: 4, y: 7 },
    { x: 3, y: 7 },
  ]);
  const [apple, setApple] = useState<Pt>({ x: 10, y: 7 });
  const [energy, setEnergy] = useState(startEnergy);
  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(true);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const dirRef = useRef<Pt>({ x: 1, y: 0 });
  const energyRef = useRef(40);
  energyRef.current = energy;

  useEffect(() => {
    const start = [
      { x: 5, y: 7 },
      { x: 4, y: 7 },
      { x: 3, y: 7 },
    ];
    setSnake(start);
    setApple({ x: 10, y: 7 });
    setEnergy(startEnergy);
    setScore(0);
    setPaused(true);
    setStatus("playing");
    dirRef.current = { x: 1, y: 0 };
  }, [resetSignal, startEnergy]);

  const setDir = useCallback((dx: number, dy: number) => {
    if (dirRef.current.x === -dx && dirRef.current.y === -dy) return;
    dirRef.current = { x: dx, y: dy };
    setPaused(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (status !== "playing") return;
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        setDir(0, -1);
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        setDir(0, 1);
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        setDir(-1, 0);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        setDir(1, 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setDir, status]);

  const rechargeEnergy = () => {
    setPaused(true);
    controls.requestTurnGate("Recharge Snake Energy", (res) => {
      if (res.correct) {
        setEnergy((e) => Math.min(100, e + 35));
      } else if (res.ruleApplied === "penalty") {
        setEnergy((e) => Math.min(100, e + 15));
      }
    });
  };

  useEffect(() => {
    if (paused || status !== "playing") return;
    const interval = window.setInterval(() => {
      if (energyRef.current <= 0) {
        setPaused(true);
        return;
      }

      setSnake((prev) => {
        const head = prev[0];
        const nextHead = {
          x: head.x + dirRef.current.x,
          y: head.y + dirRef.current.y,
        };

        if (
          nextHead.x < 0 ||
          nextHead.x >= SIZE ||
          nextHead.y < 0 ||
          nextHead.y >= SIZE ||
          prev.some((s) => s.x === nextHead.x && s.y === nextHead.y)
        ) {
          setStatus("lost");
          setPaused(true);
          controls.recordGameEnd(false, `Snake bonked with ${score} apples eaten!`);
          return prev;
        }

        setEnergy((e) => Math.max(0, e - 1));

        const ate = nextHead.x === apple.x && nextHead.y === apple.y;
        const nextSnake = ate ? [nextHead, ...prev] : [nextHead, ...prev.slice(0, -1)];

        if (ate) {
          const nextScore = score + 1;
          setScore(nextScore);
          setApple(randomApple(nextSnake));
          if (nextScore >= WIN_APPLES) {
            setStatus("won");
            setPaused(true);
            controls.recordGameEnd(true, `Ate ${nextScore} apples in Google Snake!`);
          }
        }
        return nextSnake;
      });
    }, 155);

    return () => window.clearInterval(interval);
  }, [paused, status, apple, score, controls]);

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      {/* Energy & Score Bar */}
      <div className="flex w-full max-w-md flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-black text-white">
          <span>🍎 {score} / {WIN_APPLES}</span>
          <span className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs text-amber-300">
            ⚡ Energy: {energy}
          </span>
        </div>
        <button
          type="button"
          onClick={rechargeEnergy}
          disabled={status !== "playing"}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-amber-400 disabled:opacity-50"
        >
          <Zap className="h-3.5 w-3.5" />
          Answer Question (+35 Energy)
        </button>
      </div>

      {energy <= 0 && status === "playing" && (
        <div className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200">
          Out of Energy! Click &ldquo;Answer Question (+35 Energy)&rdquo; to keep slithering!
        </div>
      )}

      {/* Google-Snake style checkerboard */}
      <div className="grid grid-cols-15 overflow-hidden rounded-2xl border-4 border-emerald-700 shadow-2xl">
        {Array.from({ length: SIZE * SIZE }).map((_, i) => {
          const x = i % SIZE;
          const y = Math.floor(i / SIZE);
          const isHead = snake[0]?.x === x && snake[0]?.y === y;
          const isBody = !isHead && snake.some((s) => s.x === x && s.y === y);
          const isApple = apple.x === x && apple.y === y;
          const isLight = (x + y) % 2 === 0;

          return (
            <div
              key={i}
              className="flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center text-xs"
              style={{
                backgroundColor: isLight ? "#a2d149" : "#aad751",
              }}
            >
              {isHead ? (
                <div className="h-full w-full rounded-sm bg-blue-600 flex items-center justify-center text-[10px]">
                  👀
                </div>
              ) : isBody ? (
                <div className="h-[85%] w-[85%] rounded-sm bg-blue-500" />
              ) : isApple ? (
                "🍎"
              ) : null}
            </div>
          );
        })}
      </div>

      {/* On-screen D-Pad + Instructions */}
      <div className="flex flex-col items-center gap-1.5">
        <p className="text-[11px] text-slate-400">
          Use Arrow Keys / WASD or tap below to steer!
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          <div />
          <button
            type="button"
            onClick={() => setDir(0, -1)}
            className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div />
          <button
            type="button"
            onClick={() => setDir(-1, 0)}
            className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDir(0, 1)}
            className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDir(1, 0)}
            className="rounded-xl bg-slate-800 p-2.5 text-white hover:bg-indigo-600"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
