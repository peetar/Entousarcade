"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpDown, Users } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";
import { useArcade } from "@/context/ArcadeContext";

interface TicCard {
  id: string;
  rank: number;
  label: string;
  suit: string;
}

const LABELS: Record<number, string> = {
  11: "J",
  12: "Q",
  13: "K",
  14: "A",
};
const SUITS = ["♠", "♥", "♦", "♣"];

function createMultiDeck(deckCount: number): TicCard[] {
  const deck: TicCard[] = [];
  let id = 0;
  for (let d = 0; d < Math.max(2, deckCount); d++) {
    for (const suit of SUITS) {
      for (let rank = 2; rank <= 14; rank++) {
        deck.push({
          id: `t-${id++}`,
          rank,
          label: LABELS[rank] || String(rank),
          suit,
        });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function TicGame({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const { user, getEquippedCosmetic } = useArcade();
  const cardTheme = getEquippedCosmetic("cards");
  const decksOwned = Math.max(2, user?.cardDecksOwned ?? 2);
  const maxPlayers = decksOwned * 2 + 2; // More decks = more players at once!

  const [playerCount, setPlayerCount] = useState(Math.min(4, maxPlayers));
  const [hands, setHands] = useState<TicCard[][]>([]);
  const [tableRank, setTableRank] = useState<number>(0);
  const [turn, setTurn] = useState(0);
  const [status, setStatus] = useState<"playing" | "finished">("playing");
  const [msg, setMsg] = useState(
    "Tic! Play a higher card than the table (or Pass to clear the pile). First to empty their hand wins!"
  );

  useEffect(() => {
    const fresh = createMultiDeck(decksOwned);
    const dealt: TicCard[][] = Array.from({ length: playerCount }, () =>
      fresh.splice(0, 9).sort((a, b) => a.rank - b.rank)
    );
    setHands(dealt);
    setTableRank(0);
    setTurn(0);
    setStatus("playing");
    setMsg(`Playing Tic with ${playerCount} seats (${decksOwned} decks)! Lead any card.`);
  }, [resetSignal, playerCount, decksOwned]);

  // Bot turns (seats 1..playerCount-1)
  useEffect(() => {
    if (status !== "playing" || turn === 0 || hands.length === 0) return;
    const timer = setTimeout(() => {
      const botHand = hands[turn] || [];
      const playable = botHand.find((c) => c.rank > tableRank);
      if (playable) {
        const nextHands = hands.map((h, i) =>
          i === turn ? h.filter((c) => c.id !== playable.id) : h
        );
        setHands(nextHands);
        setTableRank(playable.rank);
        if (nextHands[turn].length === 0) {
          setStatus("finished");
          setMsg(`Bot ${turn} emptied its hand and won Tic!`);
          controls.recordGameEnd(false, `Bot ${turn} won Tic!`);
          return;
        }
        setMsg(`Bot ${turn} played ${playable.label}${playable.suit}.`);
      } else {
        setTableRank(0);
        setMsg(`Bot ${turn} passed — table cleared!`);
      }
      setTurn((t) => (t + 1) % playerCount);
    }, 550);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, status, hands, tableRank]);

  const handlePlay = (card: TicCard) => {
    if (status !== "playing" || turn !== 0 || card.rank <= tableRank) return;
    controls.requestTurnGate(`Play ${card.label}${card.suit} in Tic`, (res) => {
      if (!res.correct && res.ruleApplied === "skip_turn") {
        setTurn(1 % playerCount);
        setMsg("Missed question — turn passed!");
        return;
      }
      const nextHands = hands.map((h, i) =>
        i === 0 ? h.filter((c) => c.id !== card.id) : h
      );
      setHands(nextHands);
      setTableRank(card.rank);
      if (nextHands[0].length === 0) {
        setStatus("finished");
        setMsg("🏆 You emptied your hand and won Tic!");
        controls.recordGameEnd(true, `Won ${playerCount}-player Tic!`);
        return;
      }
      setMsg(`You played ${card.label}${card.suit}!`);
      setTurn(1 % playerCount);
    });
  };

  const handlePass = () => {
    if (status !== "playing" || turn !== 0) return;
    setTableRank(0);
    setMsg("You passed and cleared the table!");
    setTurn(1 % playerCount);
  };

  return (
    <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div className="flex items-center gap-2 text-indigo-300">
          <Users className="h-4 w-4" />
          <span>
            {decksOwned} Decks Owned → Up to {maxPlayers} Players!
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-400">Seats:</span>
          {[3, 4, 6, 8]
            .filter((n) => n <= maxPlayers)
            .map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPlayerCount(n)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  playerCount === n
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-950 text-slate-300"
                }`}
              >
                {n}P
              </button>
            ))}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {hands.map((h, i) => (
          <div
            key={i}
            className={`rounded-xl border px-3 py-2 text-xs font-bold ${
              turn === i
                ? "border-amber-400 bg-amber-500/15 text-amber-200"
                : "border-slate-800 bg-slate-950 text-slate-300"
            }`}
          >
            {i === 0 ? "You" : `Bot ${i}`}: {h.length} cards
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/80 p-5">
        <div className="text-xs font-bold text-slate-400">
          Card to Beat:{" "}
          <span className="text-base font-black text-amber-300">
            {tableRank === 0 ? "Any Card" : LABELS[tableRank] || tableRank}
          </span>
        </div>
        <p className="text-center text-xs font-semibold text-white">{msg}</p>
        {turn === 0 && status === "playing" && tableRank > 0 && (
          <button
            type="button"
            onClick={handlePass}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
          >
            Pass &amp; Clear Table
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-400">
          Your Hand ({(hands[0] || []).length} cards)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setHands((prev) =>
                prev.map((h, i) =>
                  i === 0 ? [...h].sort((a, b) => a.rank - b.rank) : h
                )
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-bold text-slate-300 hover:text-white"
          >
            <ArrowUpDown className="h-3 w-3" />
            Low → High
          </button>
          <button
            type="button"
            onClick={() =>
              setHands((prev) =>
                prev.map((h, i) =>
                  i === 0 ? [...h].sort((a, b) => b.rank - a.rank) : h
                )
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-bold text-slate-300 hover:text-white"
          >
            <ArrowUpDown className="h-3 w-3" />
            High → Low
          </button>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {(hands[0] || []).map((c) => {
          const playable = turn === 0 && c.rank > tableRank;
          const isRed = c.suit === "♥" || c.suit === "♦";
          return (
            <button
              key={c.id}
              type="button"
              disabled={!playable}
              onClick={() => handlePlay(c)}
              className={`flex h-24 w-16 flex-col items-center justify-between rounded-xl border-2 p-2 shadow transition ${
                playable
                  ? "cursor-pointer hover:-translate-y-1.5 ring-2 ring-indigo-400/50"
                  : "cursor-not-allowed opacity-40"
              }`}
              style={{
                backgroundColor: cardTheme.tokens.faceBg,
                borderColor: cardTheme.tokens.faceBorder,
                color: isRed ? "#dc2626" : "#0f172a",
              }}
            >
              <span className="self-start text-xs font-black">{c.label}</span>
              <span className="text-2xl">{c.suit}</span>
              <span className="self-end text-xs font-black">{c.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
