"use client";

import React, { useEffect, useState } from "react";
import { Clock, Hand, Layers } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";

interface SetCard {
  id: string;
  count: 1 | 2 | 3;
  shape: "oval" | "diamond" | "squiggle";
  color: "red" | "green" | "purple";
  shading: "solid" | "striped" | "open";
}

function createSetDeck(): SetCard[] {
  const counts: (1 | 2 | 3)[] = [1, 2, 3];
  const shapes: SetCard["shape"][] = ["oval", "diamond", "squiggle"];
  const colors: SetCard["color"][] = ["red", "green", "purple"];
  const shadings: SetCard["shading"][] = ["solid", "striped", "open"];
  const deck: SetCard[] = [];
  let i = 0;
  for (const count of counts)
    for (const shape of shapes)
      for (const color of colors)
        for (const shading of shadings)
          deck.push({ id: `s-${i++}`, count, shape, color, shading });

  for (let k = deck.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [deck[k], deck[j]] = [deck[j], deck[k]];
  }
  return deck;
}

function attrValid<T>(a: T, b: T, c: T): boolean {
  return (a === b && b === c) || (a !== b && b !== c && a !== c);
}

function isValidSet(a: SetCard, b: SetCard, c: SetCard): boolean {
  return (
    attrValid(a.count, b.count, c.count) &&
    attrValid(a.shape, b.shape, c.shape) &&
    attrValid(a.color, b.color, c.color) &&
    attrValid(a.shading, b.shading, c.shading)
  );
}

function findAnySet(board: SetCard[]): [number, number, number] | null {
  for (let i = 0; i < board.length; i++) {
    for (let j = i + 1; j < board.length; j++) {
      for (let k = j + 1; k < board.length; k++) {
        if (isValidSet(board[i], board[j], board[k])) return [i, j, k];
      }
    }
  }
  return null;
}

const HEX: Record<SetCard["color"], string> = {
  red: "#e11d48",
  green: "#059669",
  purple: "#7c3aed",
};

function ShapeSvg({ card }: { card: SetCard }) {
  const stroke = HEX[card.color];
  const fill =
    card.shading === "solid"
      ? stroke
      : card.shading === "striped"
        ? `${stroke}44`
        : "transparent";

  return (
    <svg width="26" height="44" viewBox="0 0 26 44">
      {card.shape === "oval" && (
        <rect
          x="3"
          y="3"
          width="20"
          height="38"
          rx="10"
          fill={fill}
          stroke={stroke}
          strokeWidth="3"
        />
      )}
      {card.shape === "diamond" && (
        <polygon
          points="13,3 23,22 13,41 3,22"
          fill={fill}
          stroke={stroke}
          strokeWidth="3"
        />
      )}
      {card.shape === "squiggle" && (
        <path
          d="M8,4 C18,4 22,12 16,22 C10,32 14,40 20,40 C10,40 4,32 10,22 C16,12 12,4 8,4 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="3"
        />
      )}
    </svg>
  );
}

export function SetGame({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const [deck, setDeck] = useState<SetCard[]>([]);
  const [board, setBoard] = useState<SetCard[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [mySets, setMySets] = useState(0);
  const [botSets, setBotSets] = useState(0);
  const [playerVotedNoSet, setPlayerVotedNoSet] = useState(false);
  const [botVotedNoSet, setBotVotedNoSet] = useState(false);
  const [botEtaSec, setBotEtaSec] = useState(45);
  const [status, setStatus] = useState<"playing" | "finished">("playing");
  const [msg, setMsg] = useState(
    "Pick 3 cards where each attribute (count, shape, color, shading) is ALL SAME or ALL DIFFERENT!"
  );

  useEffect(() => {
    const fresh = createSetDeck();
    setBoard(fresh.splice(0, 12));
    setDeck(fresh);
    setSelected([]);
    setMySets(0);
    setBotSets(0);
    setPlayerVotedNoSet(false);
    setBotVotedNoSet(false);
    setStatus("playing");
    setMsg("Find a SET before the Bot! (Bot takes 30 sec – 2 min to spot one.)");
  }, [resetSignal]);

  // Bot waits a random 30 seconds to 2 minutes (30s–120s) to find a SET or call No Set!
  useEffect(() => {
    if (status !== "playing" || board.length === 0) return;
    const delaySec = 30 + Math.floor(Math.random() * 91); // 30 to 120 seconds!
    setBotEtaSec(delaySec);

    const timer = window.setTimeout(() => {
      const found = findAnySet(board);
      if (found) {
        const [i, j, k] = found;
        const ids = new Set([board[i].id, board[j].id, board[k].id]);
        const remaining = board.filter((c) => !ids.has(c.id));
        const nextDeck = [...deck];
        while (remaining.length < 12 && nextDeck.length > 0) {
          remaining.push(nextDeck.pop()!);
        }
        setBoard(remaining);
        setDeck(nextDeck);
        setSelected([]);
        setPlayerVotedNoSet(false);
        setBotVotedNoSet(false);
        setBotSets((s) => s + 1);
        setMsg("🤖 Bot spotted a SET!");

        if (nextDeck.length === 0 && !findAnySet(remaining)) {
          setStatus("finished");
          controls.recordGameEnd(
            mySets >= botSets + 1,
            `Game Over! You: ${mySets} Sets • Bot: ${botSets + 1} Sets`
          );
        }
      } else {
        setBotVotedNoSet(true);
        setMsg("🤖 Bot says: 'No Set on the board!' Click 'Agree: No Set' to flip 3 more cards.");
      }
    }, delaySec * 1000);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, status]);

  // If BOTH players agree there are no sets, flip up 3 more cards!
  useEffect(() => {
    if (!playerVotedNoSet || !botVotedNoSet || status !== "playing") return;
    if (deck.length === 0) {
      setStatus("finished");
      controls.recordGameEnd(
        mySets >= botSets,
        `No more cards! Final — You: ${mySets} Sets • Bot: ${botSets} Sets`
      );
      return;
    }
    const nextDeck = [...deck];
    const extra = nextDeck.splice(0, Math.min(3, nextDeck.length));
    setBoard((prev) => [...prev, ...extra]);
    setDeck(nextDeck);
    setPlayerVotedNoSet(false);
    setBotVotedNoSet(false);
    setMsg(`Both players agreed: No Set! Flipped up ${extra.length} more cards.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerVotedNoSet, botVotedNoSet]);

  const toggleCard = (id: string) => {
    if (status !== "playing") return;
    const nextSel = selected.includes(id)
      ? selected.filter((x) => x !== id)
      : [...selected, id];

    if (nextSel.length < 3) {
      setSelected(nextSel);
      return;
    }

    const picked = nextSel
      .map((cid) => board.find((c) => c.id === cid)!)
      .filter(Boolean);
    setSelected([]);

    if (picked.length === 3 && isValidSet(picked[0], picked[1], picked[2])) {
      controls.requestTurnGate("Claim this SET!", (res) => {
        if (!res.correct && res.ruleApplied === "skip_turn") {
          setMsg("Missed question — SET not claimed! Try again.");
          return;
        }
        const ids = new Set(nextSel);
        const remaining = board.filter((c) => !ids.has(c.id));
        const nextDeck = [...deck];
        while (remaining.length < 12 && nextDeck.length > 0) {
          remaining.push(nextDeck.pop()!);
        }
        const nextMySets = mySets + 1;
        setBoard(remaining);
        setDeck(nextDeck);
        setMySets(nextMySets);
        setPlayerVotedNoSet(false);
        setBotVotedNoSet(false);
        setMsg(`✨ Nice SET! You now have ${nextMySets} Sets!`);

        if (nextDeck.length === 0 && !findAnySet(remaining)) {
          setStatus("finished");
          controls.recordGameEnd(
            nextMySets >= botSets,
            `Deck finished! You: ${nextMySets} Sets • Bot: ${botSets} Sets`
          );
        }
      });
    } else {
      setMsg("❌ Not a valid SET — check count, shape, color, and shading!");
    }
  };

  const handleVoteNoSet = () => {
    setPlayerVotedNoSet(true);
    if (!findAnySet(board)) {
      // Bot checks and agrees!
      setBotVotedNoSet(true);
    } else {
      setMsg(
        "You voted No Set — waiting for Bot to agree (hint: there might still be a Set on the board!)."
      );
    }
  };

  return (
    <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-indigo-500/20 px-3 py-1.5 text-indigo-200">
            Your Sets: {mySets}
          </span>
          <span className="rounded-xl bg-amber-500/20 px-3 py-1.5 text-amber-200">
            Bot Sets: {botSets}
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-slate-950 px-3 py-1.5 text-slate-300">
            <Layers className="h-3.5 w-3.5" />
            Deck: {deck.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            Bot thinking ({botEtaSec}s window)
          </span>
          <button
            type="button"
            onClick={handleVoteNoSet}
            disabled={status !== "playing" || playerVotedNoSet}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-1.5 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
          >
            <Hand className="h-3.5 w-3.5" />
            {botVotedNoSet
              ? "Agree: No Set (+3 Cards)"
              : playerVotedNoSet
                ? "Voted No Set"
                : "Vote: No Set"}
          </button>
        </div>
      </div>

      <p className="text-center text-xs font-bold text-white">{msg}</p>

      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {board.map((card) => {
          const isSel = selected.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => toggleCard(card.id)}
              className={`flex h-24 items-center justify-center gap-1.5 rounded-2xl border-2 bg-white p-2 shadow-md transition ${
                isSel
                  ? "-translate-y-1 border-amber-400 ring-4 ring-amber-400/40"
                  : "border-slate-300 hover:border-indigo-400"
              }`}
            >
              {Array.from({ length: card.count }).map((_, i) => (
                <ShapeSvg key={i} card={card} />
              ))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
