"use client";

import React, { useEffect, useState } from "react";
import { ArrowDownToLine, ArrowUpDown, Crown, Users } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";
import { useArcade } from "@/context/ArcadeContext";

interface DdzCard {
  id: string;
  power: number; // 3..15 (11=J..14=A, 15=2), 16=SJ, 17=BJ
  label: string;
  suit: string;
}

type ComboType =
  | "single"
  | "pair"
  | "triple"
  | "triple_one"
  | "straight"
  | "bomb"
  | "rocket";

interface Combo {
  type: ComboType;
  mainPower: number;
  length: number;
  cards: DdzCard[];
}

const SUITS = ["♠", "♥", "♦", "♣"];
const POWER_LABELS: Record<number, string> = {
  3: "3",
  4: "4",
  5: "5",
  6: "6",
  7: "7",
  8: "8",
  9: "9",
  10: "10",
  11: "J",
  12: "Q",
  13: "K",
  14: "A",
  15: "2",
  16: "SJ",
  17: "BJ",
};

function sortDdz(cards: DdzCard[]): DdzCard[] {
  return [...cards].sort((a, b) => a.power - b.power);
}

function create54Deck(): DdzCard[] {
  const deck: DdzCard[] = [];
  let idx = 0;
  for (let p = 3; p <= 15; p++) {
    for (const s of SUITS) {
      deck.push({ id: `d-${idx++}`, power: p, label: POWER_LABELS[p], suit: s });
    }
  }
  deck.push({ id: `d-${idx++}`, power: 16, label: "SJ", suit: "🃏" });
  deck.push({ id: `d-${idx++}`, power: 17, label: "BJ", suit: "👑" });

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function classifyCombo(cards: DdzCard[]): Combo | null {
  const n = cards.length;
  if (n === 0) return null;
  const sorted = sortDdz(cards);
  const counts = new Map<number, number>();
  for (const c of sorted) counts.set(c.power, (counts.get(c.power) || 0) + 1);
  const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);

  if (n === 2 && sorted[0].power === 16 && sorted[1].power === 17) {
    return { type: "rocket", mainPower: 100, length: 2, cards: sorted };
  }
  if (n === 1) {
    return { type: "single", mainPower: sorted[0].power, length: 1, cards: sorted };
  }
  if (n === 2 && entries.length === 1) {
    return { type: "pair", mainPower: entries[0][0], length: 2, cards: sorted };
  }
  if (n === 3 && entries.length === 1) {
    return { type: "triple", mainPower: entries[0][0], length: 3, cards: sorted };
  }
  if (n === 4 && entries.length === 1) {
    return { type: "bomb", mainPower: entries[0][0], length: 4, cards: sorted };
  }
  if (n === 4 && entries.length === 2 && entries[0][1] === 3) {
    return { type: "triple_one", mainPower: entries[0][0], length: 4, cards: sorted };
  }
  if (
    n >= 5 &&
    entries.length === n &&
    sorted[n - 1].power <= 14 &&
    sorted.every((c, i) => i === 0 || c.power === sorted[i - 1].power + 1)
  ) {
    return {
      type: "straight",
      mainPower: sorted[n - 1].power,
      length: n,
      cards: sorted,
    };
  }
  return null;
}

function canBeat(candidate: Combo, table: Combo | null): boolean {
  if (!table) return true;
  if (candidate.type === "rocket") return true;
  if (table.type === "rocket") return false;
  if (candidate.type === "bomb" && table.type !== "bomb") return true;
  if (candidate.type !== table.type) return false;
  if (candidate.length !== table.length) return false;
  return candidate.mainPower > table.mainPower;
}

function findBotMove(
  hand: DdzCard[],
  table: Combo | null,
  difficulty: "beginner" | "intermediate" | "hard"
): Combo | null {
  const sorted = sortDdz(hand);
  if (sorted.length === 0) return null;
  if (table && difficulty === "beginner" && Math.random() < 0.35) {
    return null; // Beginner bots sometimes pass
  }

  const byPower = new Map<number, DdzCard[]>();
  for (const c of sorted) {
    const arr = byPower.get(c.power) || [];
    arr.push(c);
    byPower.set(c.power, arr);
  }

  if (!table) {
    for (const [, arr] of byPower.entries()) {
      if (arr.length === 2) return classifyCombo(arr);
    }
    return classifyCombo([sorted[0]]);
  }

  if (table.type === "single") {
    const found = sorted.find((c) => c.power > table.mainPower);
    if (found) return classifyCombo([found]);
  } else if (table.type === "pair") {
    for (const [p, arr] of byPower.entries()) {
      if (p > table.mainPower && arr.length >= 2) {
        return classifyCombo(arr.slice(0, 2));
      }
    }
  } else if (table.type === "triple") {
    for (const [p, arr] of byPower.entries()) {
      if (p > table.mainPower && arr.length >= 3) {
        return classifyCombo(arr.slice(0, 3));
      }
    }
  }

  if (difficulty !== "beginner") {
    for (const [, arr] of byPower.entries()) {
      if (arr.length === 4) {
        const bomb = classifyCombo(arr);
        if (bomb && canBeat(bomb, table)) return bomb;
      }
    }
  }
  return null;
}

const SEAT_ANIM = ["anim-card-bottom", "anim-card-left", "anim-card-right"];
const SEAT_COLLECT: Record<number, { x: string; y: string }> = {
  0: { x: "0px", y: "65px" },
  1: { x: "-95px", y: "-15px" },
  2: { x: "95px", y: "-15px" },
};

export function LandlordGame({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const { getEquippedCosmetic } = useArcade();
  const cardTheme = getEquippedCosmetic("cards");

  const [hands, setHands] = useState<[DdzCard[], DdzCard[], DdzCard[]]>([
    [],
    [],
    [],
  ]);
  const [kitty, setKitty] = useState<DdzCard[]>([]);
  const [bottomCards, setBottomCards] = useState<DdzCard[]>([]);
  const [phase, setPhase] = useState<
    "three_hearts" | "discard_three" | "playing" | "finished"
  >("three_hearts");
  const [threeHeartsHolder, setThreeHeartsHolder] = useState<number>(0);
  const [landlord, setLandlord] = useState<number>(0);
  const [turn, setTurn] = useState<number>(0);
  const [tableCombo, setTableCombo] = useState<Combo | null>(null);
  const [lastPlayedBy, setLastPlayedBy] = useState<number | null>(null);
  const [playAnimKey, setPlayAnimKey] = useState(0);
  const [collectingTo, setCollectingTo] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const fresh = create54Deck();
    const h0 = sortDdz(fresh.splice(0, 17));
    const h1 = sortDdz(fresh.splice(0, 17));
    const h2 = sortDdz(fresh.splice(0, 17));
    const bonus3 = fresh;

    const holder = [h0, h1, h2].findIndex((h) =>
      h.some((c) => c.power === 3 && c.suit === "♥")
    );
    const actualHolder = holder === -1 ? 0 : holder;

    setHands([h0, h1, h2]);
    setKitty(bonus3);
    setBottomCards([]);
    setThreeHeartsHolder(actualHolder);
    setTableCombo(null);
    setLastPlayedBy(null);
    setCollectingTo(null);
    setSelectedIds([]);

    if (actualHolder === 0) {
      setPhase("three_hearts");
      setMsg(
        "♥️ You have the 3 of Hearts! Take the 3 bonus cards to become the Landlord (then put 3 cards on the bottom), or pass!"
      );
    } else {
      // Bot holding 3♥ takes the 3 bonus cards and puts its 3 weakest cards on the bottom!
      const combined = sortDdz([
        ...(actualHolder === 1 ? h1 : h2),
        ...bonus3,
      ]);
      const sentToBottom = combined.slice(0, 3);
      const remaining = combined.slice(3);
      const nextHands: [DdzCard[], DdzCard[], DdzCard[]] = [h0, h1, h2];
      nextHands[actualHolder] = remaining;

      setHands(nextHands);
      setBottomCards(sentToBottom);
      setLandlord(actualHolder);
      setPhase("playing");
      setTurn(actualHolder);
      setMsg(
        `♥️ Bot ${actualHolder} had the 3♥, became Landlord, and sent 3 cards to the bottom!`
      );
    }
  }, [resetSignal]);

  const handleThreeHeartsDecision = (takeCards: boolean) => {
    if (takeCards) {
      const nextHands: [DdzCard[], DdzCard[], DdzCard[]] = [
        sortDdz([...hands[0], ...kitty]),
        [...hands[1]],
        [...hands[2]],
      ];
      setHands(nextHands);
      setLandlord(0);
      setSelectedIds([]);
      setPhase("discard_three");
      setMsg(
        `👑 You took the 3 bonus cards (${kitty
          .map((c) => c.label + c.suit)
          .join(" ")})! Select 3 cards to send to the bottom.`
      );
    } else {
      const combined = sortDdz([...hands[1], ...kitty]);
      const sentToBottom = combined.slice(0, 3);
      const remaining = combined.slice(3);
      const nextHands: [DdzCard[], DdzCard[], DdzCard[]] = [
        [...hands[0]],
        remaining,
        [...hands[2]],
      ];
      setHands(nextHands);
      setBottomCards(sentToBottom);
      setLandlord(1);
      setPhase("playing");
      setTurn(1);
      setMsg(
        "🌾 You passed! Bot 1 became Landlord (sent 3 cards to the bottom). You & Bot 2 are Farmers!"
      );
    }
  };

  const handleConfirmBottomThree = () => {
    if (phase !== "discard_three" || selectedIds.length !== 3) return;
    const ids = new Set(selectedIds);
    const chosenBottom = hands[0].filter((c) => ids.has(c.id));
    const remaining = hands[0].filter((c) => !ids.has(c.id));
    setHands([remaining, hands[1], hands[2]]);
    setBottomCards(chosenBottom);
    setSelectedIds([]);
    setPhase("playing");
    setTurn(0);
    setMsg("👑 3 cards sent to the bottom! You lead first — play any combo.");
  };

  // FIXED: Sweep/collect animation when play returns to lastPlayedBy!
  // Note: collectingTo is NOT in the dependency array so setting it does NOT cancel the timeout!
  useEffect(() => {
    if (
      phase !== "playing" ||
      tableCombo === null ||
      lastPlayedBy === null ||
      turn !== lastPlayedBy
    ) {
      return;
    }
    const winnerSeat = lastPlayedBy;
    setCollectingTo(winnerSeat);
    setMsg(
      `✨ Everyone passed — ${
        winnerSeat === 0 ? "You take" : `Bot ${winnerSeat} takes`
      } control of the table! Play any combo.`
    );
    const timer = window.setTimeout(() => {
      setCollectingTo(null);
      setTableCombo(null);
      setLastPlayedBy(null);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [turn, lastPlayedBy, tableCombo, phase]);

  // Bot turns (seats 1 and 2)
  useEffect(() => {
    if (phase !== "playing" || turn === 0 || collectingTo !== null) return;
    // If play just returned to this bot after everyone passed, wait for the sweep effect to clear tableCombo first
    if (tableCombo !== null && lastPlayedBy === turn) return;

    const timer = window.setTimeout(() => {
      const effectiveTable = lastPlayedBy === turn ? null : tableCombo;
      const move = findBotMove(
        hands[turn],
        effectiveTable,
        controls.aiDifficulty
      );
      if (move) {
        const ids = new Set(move.cards.map((c) => c.id));
        const nextHands = hands.map((h, i) =>
          i === turn ? h.filter((c) => !ids.has(c.id)) : h
        ) as [DdzCard[], DdzCard[], DdzCard[]];
        setHands(nextHands);
        setTableCombo(move);
        setLastPlayedBy(turn);
        setPlayAnimKey((k) => k + 1);

        if (nextHands[turn].length === 0) {
          setPhase("finished");
          const botIsLandlord = turn === landlord;
          const humanIsLandlord = landlord === 0;
          const humanWon =
            (humanIsLandlord && botIsLandlord) ||
            (!humanIsLandlord && !botIsLandlord);
          setMsg(
            humanWon
              ? `🏆 Your Farmer teammate Bot ${turn} emptied their hand — Farmers win!`
              : `👑 Bot ${turn} (${botIsLandlord ? "Landlord" : "Farmer"}) emptied its hand first!`
          );
          controls.recordGameEnd(
            humanWon,
            humanWon
              ? "Your team won Fight the Landlord!"
              : "Opposing team emptied their hand first!"
          );
          return;
        }
        setMsg(
          `Bot ${turn} played ${move.type.toUpperCase()}: ${move.cards
            .map((c) => c.label + c.suit)
            .join(" ")}`
        );
      } else {
        setMsg(`Bot ${turn} passed.`);
      }
      setTurn((t) => (t + 1) % 3);
    }, 800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, phase, hands, tableCombo, lastPlayedBy, collectingTo]);

  const effectiveTableForHuman = lastPlayedBy === 0 ? null : tableCombo;

  const handlePlaySelected = () => {
    if (
      phase !== "playing" ||
      turn !== 0 ||
      collectingTo !== null ||
      selectedIds.length === 0
    ) {
      return;
    }
    const picked = hands[0].filter((c) => selectedIds.includes(c.id));
    const combo = classifyCombo(picked);
    if (!combo) {
      setMsg(
        "❌ Invalid combo! Play Single, Pair, Triple, Triple+1, 5+ Straight, 4-of-a-Kind Bomb, or Joker Rocket."
      );
      return;
    }
    if (!canBeat(combo, effectiveTableForHuman)) {
      setMsg("❌ That combo doesn't beat the current cards on the table!");
      return;
    }

    controls.requestTurnGate(
      `Play ${combo.type.toUpperCase()} in Landlord`,
      (res) => {
        if (!res.correct && res.ruleApplied === "skip_turn") {
          setSelectedIds([]);
          setTurn(1);
          setMsg("Missed question — turn passed!");
          return;
        }
        const ids = new Set(selectedIds);
        const nextHands = hands.map((h, i) =>
          i === 0 ? h.filter((c) => !ids.has(c.id)) : h
        ) as [DdzCard[], DdzCard[], DdzCard[]];
        setHands(nextHands);
        setSelectedIds([]);
        setTableCombo(combo);
        setLastPlayedBy(0);
        setPlayAnimKey((k) => k + 1);

        if (nextHands[0].length === 0) {
          setPhase("finished");
          setMsg("🏆 You emptied your hand and won Fight the Landlord!");
          controls.recordGameEnd(
            true,
            `Won Fight the Landlord as ${landlord === 0 ? "Landlord" : "Farmers"}!`
          );
          return;
        }
        setMsg(
          `You played ${combo.type.toUpperCase()}: ${combo.cards
            .map((c) => c.label + c.suit)
            .join(" ")}`
        );
        setTurn(1);
      }
    );
  };

  const handlePass = () => {
    if (phase !== "playing" || turn !== 0 || !effectiveTableForHuman) return;
    setSelectedIds([]);
    setMsg("You passed.");
    setTurn(1);
  };

  const seatRole = (idx: number) =>
    phase === "three_hearts"
      ? idx === threeHeartsHolder
        ? "Has 3♥"
        : "Waiting"
      : idx === landlord
        ? "👑 Landlord"
        : "🌾 Farmer";

  const collectOffset =
    collectingTo !== null
      ? SEAT_COLLECT[collectingTo]
      : { x: "0px", y: "0px" };

  return (
    <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      {/* Players */}
      <div className="grid grid-cols-3 gap-2.5 text-center text-xs font-bold">
        {[0, 1, 2].map((i) => {
          const isCollecting = collectingTo === i;
          return (
            <div
              key={i}
              className={`rounded-2xl border p-3 transition ${
                isCollecting
                  ? "scale-105 border-emerald-400 bg-emerald-500/20 shadow-lg"
                  : phase === "playing" && turn === i
                    ? "border-amber-400 bg-amber-500/15"
                    : "border-slate-800 bg-slate-950/70"
              }`}
            >
              <div className="text-white">
                {i === 0 ? "You" : `Bot ${i}`}{" "}
                <span className="text-amber-300">({seatRole(i)})</span>
              </div>
              <div className="mt-0.5 text-lg font-black text-indigo-300">
                {hands[i].length} cards
              </div>
            </div>
          );
        })}
      </div>

      {/* 3♥ Decision OR Discard 3 to Bottom OR Active Table */}
      {phase === "three_hearts" ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-rose-500/40 bg-rose-950/25 p-6 text-center">
          <div className="flex items-center gap-2 text-base font-black text-rose-300">
            <Crown className="h-5 w-5 text-amber-400" />
            You Hold the 3 of Hearts (3♥)!
          </div>
          <p className="max-w-md text-xs text-slate-300">{msg}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => handleThreeHeartsDecision(true)}
              className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-400"
            >
              👑 Take the 3 Bonus Cards (Become Landlord)
            </button>
            <button
              type="button"
              onClick={() => handleThreeHeartsDecision(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-5 py-2.5 text-xs font-bold text-slate-200 hover:text-white"
            >
              <Users className="h-3.5 w-3.5" />
              Pass (Play as Farmer)
            </button>
          </div>
        </div>
      ) : phase === "discard_three" ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/25 p-6 text-center">
          <div className="flex items-center gap-2 text-base font-black text-amber-300">
            <ArrowDownToLine className="h-5 w-5" />
            Send 3 Cards to the Bottom ({selectedIds.length}/3 selected)
          </div>
          <p className="max-w-md text-xs text-slate-300">{msg}</p>
          <button
            type="button"
            disabled={selectedIds.length !== 3}
            onClick={handleConfirmBottomThree}
            className="rounded-xl bg-amber-500 px-6 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-400 disabled:opacity-40"
          >
            Put 3 Selected Cards on the Bottom ({selectedIds.length}/3)
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950/60 via-slate-950 to-slate-950 p-5">
          <div className="text-xs font-bold text-amber-300">
            3 Bottom Cards Set Aside: {bottomCards.length} hidden cards
          </div>

          <div
            key={playAnimKey}
            className={`flex min-h-[88px] flex-wrap items-center justify-center gap-1.5 ${
              collectingTo !== null
                ? "anim-card-collect"
                : lastPlayedBy !== null
                  ? SEAT_ANIM[lastPlayedBy]
                  : ""
            }`}
            style={
              collectingTo !== null
                ? ({
                    "--collect-x": collectOffset.x,
                    "--collect-y": collectOffset.y,
                  } as React.CSSProperties)
                : undefined
            }
          >
            {tableCombo ? (
              tableCombo.cards.map((c) => {
                const isRed =
                  c.suit === "♥" || c.suit === "♦" || c.power === 17;
                return (
                  <div
                    key={c.id}
                    className="flex h-20 w-14 flex-col items-center justify-between rounded-xl border-2 p-1.5 shadow-lg"
                    style={{
                      backgroundColor: cardTheme.tokens.faceBg,
                      borderColor: cardTheme.tokens.faceBorder,
                      color: isRed ? "#dc2626" : "#0f172a",
                    }}
                  >
                    <span className="self-start text-xs font-black">
                      {c.label}
                    </span>
                    <span className="text-xl">{c.suit}</span>
                    <span className="self-end text-xs font-black">
                      {c.label}
                    </span>
                  </div>
                );
              })
            ) : (
              <span className="text-xs font-bold text-emerald-300">
                Free Lead! Play any valid combo.
              </span>
            )}
          </div>

          <p className="text-center text-xs font-bold text-white">{msg}</p>

          {turn === 0 && phase === "playing" && collectingTo === null && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handlePlaySelected}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-black text-white hover:bg-indigo-500 disabled:opacity-40"
              >
                Play Selected ({selectedIds.length})
              </button>
              {effectiveTableForHuman && (
                <button
                  type="button"
                  onClick={handlePass}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-bold text-slate-300 hover:text-white"
                >
                  Pass
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Organize Hand */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-400">
          Your Hand ({hands[0].length} cards)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setHands((prev) => [
                [...prev[0]].sort((a, b) => a.power - b.power),
                prev[1],
                prev[2],
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-bold text-slate-300 hover:text-white"
          >
            <ArrowUpDown className="h-3 w-3" />
            Low → High
          </button>
          <button
            type="button"
            onClick={() =>
              setHands((prev) => [
                [...prev[0]].sort((a, b) => b.power - a.power),
                prev[1],
                prev[2],
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-bold text-slate-300 hover:text-white"
          >
            <ArrowUpDown className="h-3 w-3" />
            High → Low
          </button>
        </div>
      </div>

      {/* Human Hand */}
      <div className="flex flex-wrap justify-center gap-1.5">
        {hands[0].map((c) => {
          const isSel = selectedIds.includes(c.id);
          const isRed = c.suit === "♥" || c.suit === "♦" || c.power === 17;
          const isThreeHearts = c.power === 3 && c.suit === "♥";
          return (
            <button
              key={c.id}
              type="button"
              onClick={() =>
                setSelectedIds((prev) => {
                  if (prev.includes(c.id)) return prev.filter((x) => x !== c.id);
                  if (phase === "discard_three" && prev.length >= 3) return prev;
                  return [...prev, c.id];
                })
              }
              className={`flex h-24 w-14 sm:w-16 flex-col items-center justify-between rounded-xl border-2 p-1.5 shadow transition ${
                isSel
                  ? "-translate-y-3 ring-2 ring-amber-400"
                  : isThreeHearts && phase === "three_hearts"
                    ? "-translate-y-2 ring-2 ring-rose-400"
                    : "hover:-translate-y-1"
              }`}
              style={{
                backgroundColor: cardTheme.tokens.faceBg,
                borderColor: cardTheme.tokens.faceBorder,
                color: isRed ? "#dc2626" : "#0f172a",
              }}
            >
              <span className="self-start text-xs font-black">{c.label}</span>
              <span className="text-xl">{c.suit}</span>
              <span className="self-end text-xs font-black">{c.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
