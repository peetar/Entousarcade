"use client";

import React, { useEffect, useState } from "react";
import { ArrowRightLeft, ArrowUpDown, Heart } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";
import { useArcade } from "@/context/ArcadeContext";
import {
  chooseAiHeartCard,
  completeHeartsPass,
  createHeartsGame,
  finishResolvingTrick,
  getLegalHeartCards,
  HeartsState,
  playHeartCard,
} from "./engine";

interface HeartsGameProps {
  controls: GameShellControls;
  resetSignal: number;
}

const SEAT_ANIM = [
  "anim-card-bottom",
  "anim-card-left",
  "anim-card-top",
  "anim-card-right",
];

const SEAT_COLLECT_OFFSET: Record<number, { x: string; y: string }> = {
  0: { x: "0px", y: "70px" },
  1: { x: "-90px", y: "0px" },
  2: { x: "0px", y: "-70px" },
  3: { x: "90px", y: "0px" },
};

export function HeartsGame({ controls, resetSignal }: HeartsGameProps) {
  const { user, getEquippedCosmetic } = useArcade();
  const cardTheme = getEquippedCosmetic("cards");

  const playerNames = [
    user?.displayName || "You",
    "Bot West",
    "Bot North",
    "Bot East",
  ];

  const [state, setState] = useState<HeartsState>(() => createHeartsGame());
  const [selectedPassIds, setSelectedPassIds] = useState<string[]>([]);
  const [sweeping, setSweeping] = useState(false);

  useEffect(() => {
    setState(createHeartsGame());
    setSelectedPassIds([]);
    setSweeping(false);
  }, [resetSignal]);

  // When all 4 cards are on the table, show all 4 cards, then sweep them to the winner!
  useEffect(() => {
    if (state.resolvingTrickWinner === null) return;
    setSweeping(false);
    const sweepTimer = setTimeout(() => setSweeping(true), 950);
    const finishTimer = setTimeout(() => {
      setSweeping(false);
      setState((prev) => {
        const next = finishResolvingTrick(prev, playerNames);
        if (next.status === "finished" && prev.status === "playing") {
          const minScore = Math.min(...next.totalScores);
          const humanWon = next.totalScores[0] === minScore;
          controls.recordGameEnd(
            humanWon,
            `Round scores — You: ${next.totalScores[0]} • Bots: ${next.totalScores
              .slice(1)
              .join(", ")} (Lowest wins!)`
          );
        }
        return next;
      });
    }, 1450);

    return () => {
      clearTimeout(sweepTimer);
      clearTimeout(finishTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.resolvingTrickWinner]);

  // Bot automation for seats 1, 2, 3 (only after passing phase and not while resolving!)
  useEffect(() => {
    if (
      state.phase !== "playing" ||
      state.status !== "playing" ||
      state.resolvingTrickWinner !== null ||
      state.turn === 0
    ) {
      return;
    }
    const timer = setTimeout(() => {
      const card = chooseAiHeartCard(state, state.turn);
      const next = playHeartCard(state, state.turn, card.id, playerNames);
      setState(next);
    }, 650);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const legalIds = new Set(
    state.phase === "playing" &&
      state.turn === 0 &&
      state.status === "playing" &&
      state.resolvingTrickWinner === null
      ? getLegalHeartCards(state, 0).map((c) => c.id)
      : []
  );

  const togglePassCard = (cardId: string) => {
    setSelectedPassIds((prev) => {
      if (prev.includes(cardId)) return prev.filter((id) => id !== cardId);
      if (prev.length >= 3) return prev;
      return [...prev, cardId];
    });
  };

  const handleConfirmPass = () => {
    if (selectedPassIds.length !== 3) return;
    controls.requestTurnGate("Pass 3 Cards in Hearts", () => {
      setState((prev) => completeHeartsPass(prev, selectedPassIds));
      setSelectedPassIds([]);
    });
  };

  const handlePlayCard = (cardId: string) => {
    if (
      state.phase !== "playing" ||
      state.status !== "playing" ||
      state.resolvingTrickWinner !== null ||
      state.turn !== 0 ||
      !legalIds.has(cardId)
    ) {
      return;
    }

    controls.requestTurnGate(`Play ${cardId} in Hearts`, (res) => {
      const chosenId =
        !res.correct && res.ruleApplied === "skip_turn"
          ? Array.from(legalIds)[legalIds.size - 1]
          : cardId;

      const next = playHeartCard(state, 0, chosenId, playerNames);
      setState(next);
    });
  };

  const winnerOffset =
    state.resolvingTrickWinner !== null
      ? SEAT_COLLECT_OFFSET[state.resolvingTrickWinner]
      : { x: "0px", y: "0px" };

  return (
    <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      {/* Scoreboard */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {playerNames.map((name, idx) => {
          const isTaking = state.resolvingTrickWinner === idx;
          return (
            <div
              key={name}
              className={`rounded-2xl border p-3 text-center transition ${
                isTaking
                  ? "scale-105 border-amber-400 bg-amber-500/20 shadow-lg shadow-amber-500/20"
                  : state.phase === "playing" &&
                      state.turn === idx &&
                      state.status === "playing"
                    ? "border-rose-400 bg-rose-500/15"
                    : "border-slate-800 bg-slate-950/60"
              }`}
            >
              <div className="text-xs font-bold text-slate-300">
                {name} {isTaking ? "✨" : ""}
              </div>
              <div className="mt-0.5 text-xl font-black text-white">
                {state.roundPoints[idx]}{" "}
                <span className="text-xs font-semibold text-rose-300">pts</span>
              </div>
              <div className="text-[10px] text-slate-400">
                {state.hands[idx].length} cards left
              </div>
            </div>
          );
        })}
      </div>

      {/* Passing Phase OR Felt Table Center */}
      {state.phase === "passing" ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-500/40 bg-indigo-950/40 p-6 text-center">
          <div className="flex items-center gap-2 text-sm font-black text-indigo-200">
            <ArrowRightLeft className="h-5 w-5 text-indigo-400" />
            Pass 3 Cards to Bot West (Left)
          </div>
          <p className="text-xs text-slate-300">
            Click 3 cards in your hand below to pass them before Trick 1 begins.
            Selected: <strong>{selectedPassIds.length} / 3</strong>
          </p>
          <button
            type="button"
            disabled={selectedPassIds.length !== 3}
            onClick={handleConfirmPass}
            className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-extrabold text-white shadow-lg transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Pass Selected 3 Cards ({selectedPassIds.length}/3)
          </button>
        </div>
      ) : (
        <div className="relative flex min-h-[210px] flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-950/70 via-slate-950 to-slate-950 p-5">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <Heart className="h-3.5 w-3.5 text-rose-400" />
            Trick {state.trickNumber}/13 •{" "}
            {state.heartsBroken ? "Hearts Broken 💔" : "Hearts Not Broken"}
          </div>

          <div
            className={`flex flex-wrap items-center justify-center gap-3 ${
              sweeping ? "anim-card-collect" : ""
            }`}
            style={
              sweeping
                ? ({
                    "--collect-x": winnerOffset.x,
                    "--collect-y": winnerOffset.y,
                  } as React.CSSProperties)
                : undefined
            }
          >
            {state.trick.length === 0 ? (
              <span className="text-xs text-slate-400">
                Waiting for {playerNames[state.turn]} to lead...
              </span>
            ) : (
              state.trick.map(({ player, card }) => {
                const isRed = card.suit === "♥" || card.suit === "♦";
                const isWinnerCard = state.resolvingTrickWinner === player;
                return (
                  <div
                    key={card.id}
                    className={`flex flex-col items-center gap-1 ${
                      !sweeping ? SEAT_ANIM[player] : ""
                    }`}
                  >
                    <div
                      className={`flex h-22 w-15 flex-col items-center justify-between rounded-xl border-2 p-1.5 shadow-lg ${
                        isWinnerCard ? "ring-4 ring-amber-400" : ""
                      }`}
                      style={{
                        backgroundColor: cardTheme.tokens.faceBg,
                        borderColor: cardTheme.tokens.faceBorder,
                        color: isRed ? "#dc2626" : "#0f172a",
                      }}
                    >
                      <span className="self-start text-xs font-black">
                        {card.label}
                      </span>
                      <span className="text-xl">{card.suit}</span>
                      <span className="self-end text-xs font-black">
                        {card.label}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-bold ${
                        isWinnerCard ? "text-amber-300" : "text-slate-300"
                      }`}
                    >
                      {playerNames[player]}
                      {isWinnerCard ? " 🏆" : ""}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <div className="text-xs font-semibold text-slate-200">
            {state.lastMessage}
          </div>
        </div>
      )}

      {/* Player Hand */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-400">
          <span>Your Hand ({state.hands[0].length} cards)</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  hands: [
                    [...prev.hands[0]].sort(
                      (a, b) =>
                        ["♣", "♦", "♠", "♥"].indexOf(a.suit) -
                          ["♣", "♦", "♠", "♥"].indexOf(b.suit) ||
                        a.rank - b.rank
                    ),
                    prev.hands[1],
                    prev.hands[2],
                    prev.hands[3],
                  ],
                }))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-300 hover:text-white"
            >
              <ArrowUpDown className="h-3 w-3" />
              Sort Suit
            </button>
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  hands: [
                    [...prev.hands[0]].sort((a, b) => a.rank - b.rank),
                    prev.hands[1],
                    prev.hands[2],
                    prev.hands[3],
                  ],
                }))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-300 hover:text-white"
            >
              <ArrowUpDown className="h-3 w-3" />
              Sort Rank
            </button>
            <span className="text-indigo-300">
              {state.phase === "passing"
                ? `Pick 3 cards to pass (${selectedPassIds.length}/3 selected)`
                : state.resolvingTrickWinner !== null
                  ? `${playerNames[state.resolvingTrickWinner]} is taking the trick...`
                  : state.turn === 0
                    ? "Your turn!"
                    : `${playerNames[state.turn]} is playing...`}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {state.hands[0].map((card) => {
            const isPassing = state.phase === "passing";
            const isSelectedToPass = selectedPassIds.includes(card.id);
            const isLegal = isPassing || legalIds.has(card.id);
            const isRed = card.suit === "♥" || card.suit === "♦";
            return (
              <button
                key={card.id}
                type="button"
                disabled={!isLegal}
                onClick={() =>
                  isPassing ? togglePassCard(card.id) : handlePlayCard(card.id)
                }
                className={`flex h-24 w-16 flex-col items-center justify-between rounded-xl border-2 p-2 shadow-md transition ${
                  isSelectedToPass
                    ? "-translate-y-3 ring-2 ring-amber-400"
                    : isLegal
                      ? "cursor-pointer hover:-translate-y-1.5 hover:ring-2 hover:ring-indigo-400"
                      : "cursor-not-allowed opacity-40"
                }`}
                style={{
                  backgroundColor: cardTheme.tokens.faceBg,
                  borderColor: cardTheme.tokens.faceBorder,
                  color: isRed ? "#dc2626" : "#0f172a",
                }}
              >
                <span className="self-start text-xs font-black">
                  {card.label}
                </span>
                <span className="text-2xl">{card.suit}</span>
                <span className="self-end text-xs font-black">
                  {card.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
