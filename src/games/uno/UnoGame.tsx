"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, Flame, Lock, RefreshCw } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";
import { useArcade } from "@/context/ArcadeContext";

type UnoVariant = "classic" | "flip" | "no_mercy";
type LightColor = "red" | "blue" | "green" | "yellow" | "wild";
type DarkColor = "magenta" | "teal" | "orange" | "purple" | "wild";

interface UnoCard {
  id: string;
  lightColor: LightColor;
  lightValue: string;
  darkColor: DarkColor;
  darkValue: string;
}

const LIGHT_COLORS: LightColor[] = ["red", "blue", "green", "yellow"];
const DARK_COLORS: DarkColor[] = ["magenta", "teal", "orange", "purple"];

const COLOR_STYLES: Record<string, string> = {
  red: "bg-rose-600 border-rose-300 text-white",
  blue: "bg-blue-600 border-blue-300 text-white",
  green: "bg-emerald-600 border-emerald-300 text-white",
  yellow: "bg-amber-400 border-amber-200 text-slate-950",
  magenta: "bg-fuchsia-700 border-fuchsia-300 text-white",
  teal: "bg-teal-700 border-teal-300 text-white",
  orange: "bg-orange-600 border-orange-300 text-white",
  purple: "bg-violet-800 border-violet-300 text-white",
  wild: "bg-slate-900 border-amber-400 text-amber-300",
};

function createUnoDeck(variant: UnoVariant): UnoCard[] {
  const deck: UnoCard[] = [];
  let id = 0;
  const lightVals =
    variant === "no_mercy"
      ? ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Skip", "+2", "+4"]
      : variant === "flip"
        ? ["1", "2", "3", "4", "5", "6", "7", "Skip", "+1", "FLIP"]
        : ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Skip", "Rev", "+2"];

  const darkVals = ["1", "2", "3", "4", "5", "6", "SkipAll", "+5", "FLIP"];

  for (let cIdx = 0; cIdx < 4; cIdx++) {
    for (const val of lightVals) {
      deck.push({
        id: `u-${id++}`,
        lightColor: LIGHT_COLORS[cIdx],
        lightValue: val,
        darkColor: DARK_COLORS[cIdx],
        darkValue: darkVals[id % darkVals.length],
      });
    }
  }

  const wilds =
    variant === "no_mercy"
      ? ["Wild", "Wild+6", "Wild+10", "Wild+6"]
      : ["Wild", "Wild+4", "Wild", "Wild+4"];

  for (const w of wilds) {
    deck.push({
      id: `u-${id++}`,
      lightColor: "wild",
      lightValue: w,
      darkColor: "wild",
      darkValue: variant === "flip" ? "Wild+5" : w,
    });
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function UnoGame({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const { hasExpansion } = useArcade();
  const canFlip = hasExpansion("uno-flip");
  const canNoMercy = hasExpansion("uno-no-mercy");

  const [variant, setVariant] = useState<UnoVariant>("classic");
  const [darkSide, setDarkSide] = useState(false);
  const [deck, setDeck] = useState<UnoCard[]>([]);
  const [pHand, setPHand] = useState<UnoCard[]>([]);
  const [bHand, setBHand] = useState<UnoCard[]>([]);
  const [topCard, setTopCard] = useState<UnoCard | null>(null);
  const [activeColor, setActiveColor] = useState<string>("red");
  const [turn, setTurn] = useState<"player" | "bot">("player");
  const [pendingDraw, setPendingDraw] = useState(0);
  const [status, setStatus] = useState<"playing" | "finished">("playing");
  const [msg, setMsg] = useState("Match color or value! Answer a question to play.");

  const initGame = (v: UnoVariant) => {
    const fresh = createUnoDeck(v);
    const ph = fresh.splice(0, 7);
    const bh = fresh.splice(0, 7);
    const first = fresh.find((c) => c.lightColor !== "wild") || fresh[0];
    const remaining = fresh.filter((c) => c.id !== first.id);
    setDeck(remaining);
    setPHand(ph);
    setBHand(bh);
    setTopCard(first);
    setActiveColor(first.lightColor);
    setDarkSide(false);
    setTurn("player");
    setPendingDraw(0);
    setStatus("playing");
    setMsg(
      v === "flip"
        ? "Switch! FLIP Mode — play a FLIP card to switch everyone to the Dark Side!"
        : v === "no_mercy"
          ? "Switch! NO MERCY — +4/+6/+10 stack & hitting 25 cards eliminates you!"
          : "Switch! Classic — match the top card's color or symbol!"
    );
  };

  useEffect(() => {
    initGame(variant);
  }, [resetSignal, variant]);

  const cardColor = (c: UnoCard) => (darkSide ? c.darkColor : c.lightColor);
  const cardValue = (c: UnoCard) => (darkSide ? c.darkValue : c.lightValue);

  const isPlayable = (card: UnoCard) => {
    if (!topCard) return false;
    const c = cardColor(card);
    const v = cardValue(card);
    const tv = cardValue(topCard);
    if (pendingDraw > 0) {
      return v.includes("+");
    }
    return c === "wild" || c === activeColor || v === tv;
  };

  const drawCardsFromDeck = (count: number, currentDeck: UnoCard[]) => {
    let pool = [...currentDeck];
    if (pool.length < count) {
      pool = [...pool, ...createUnoDeck(variant)];
    }
    const drawn = pool.splice(0, count);
    return { drawn, rest: pool };
  };

  const resolveCardPlay = (
    who: "player" | "bot",
    card: UnoCard,
    chosenColor?: string
  ) => {
    const c = cardColor(card);
    const v = cardValue(card);
    const nextColor =
      c === "wild"
        ? chosenColor || (darkSide ? DARK_COLORS[0] : LIGHT_COLORS[0])
        : c;

    const newPHand =
      who === "player" ? pHand.filter((x) => x.id !== card.id) : [...pHand];
    const newBHand =
      who === "bot" ? bHand.filter((x) => x.id !== card.id) : [...bHand];

    let nextDark = darkSide;
    let nextTurn: "player" | "bot" = who === "player" ? "bot" : "player";
    let nextPending = pendingDraw;
    let nextDeck = [...deck];
    let text = `${who === "player" ? "You" : "Bot"} played ${v}!`;

    if (v === "FLIP") {
      nextDark = !darkSide;
      text = `🔄 ${who === "player" ? "You" : "Bot"} played FLIP! Table flipped to the ${
        nextDark ? "DARK SIDE" : "LIGHT SIDE"
      }!`;
    } else if (v === "Skip" || v === "Rev" || v === "SkipAll") {
      nextTurn = who;
      text += " Opponent skipped — go again!";
    } else if (v.includes("+")) {
      const amt = Number(v.replace(/[^0-9]/g, "")) || 2;
      if (variant === "no_mercy") {
        nextPending += amt;
        text += ` Draw stack is now +${nextPending}!`;
      } else {
        const { drawn, rest } = drawCardsFromDeck(amt, nextDeck);
        nextDeck = rest;
        if (who === "player") newBHand.push(...drawn);
        else newPHand.push(...drawn);
        nextTurn = who;
        text += ` Opponent drew ${amt} cards!`;
      }
    }

    setDeck(nextDeck);
    setPHand(newPHand);
    setBHand(newBHand);
    setTopCard(card);
    setDarkSide(nextDark);
    setActiveColor(
      nextDark && LIGHT_COLORS.includes(nextColor as LightColor)
        ? DARK_COLORS[LIGHT_COLORS.indexOf(nextColor as LightColor)]
        : !nextDark && DARK_COLORS.includes(nextColor as DarkColor)
          ? LIGHT_COLORS[DARK_COLORS.indexOf(nextColor as DarkColor)]
          : nextColor
    );
    setPendingDraw(nextPending);
    setTurn(nextTurn);
    setMsg(text);

    // Check Win / No Mercy 25-card Elimination
    if (newPHand.length === 0 || (variant === "no_mercy" && newBHand.length >= 25)) {
      setStatus("finished");
      controls.recordGameEnd(true, "You won Switch! UNO!");
    } else if (
      newBHand.length === 0 ||
      (variant === "no_mercy" && newPHand.length >= 25)
    ) {
      setStatus("finished");
      controls.recordGameEnd(
        false,
        newPHand.length >= 25
          ? "Mercy Rule! You hit 25 cards!"
          : "Bot emptied its hand first!"
      );
    }
  };

  // Bot turn
  useEffect(() => {
    if (status !== "playing" || turn !== "bot") return;
    const timer = setTimeout(() => {
      const playable = bHand.find((c) => isPlayable(c));
      if (playable) {
        const botColor = darkSide
          ? DARK_COLORS[Math.floor(Math.random() * 4)]
          : LIGHT_COLORS[Math.floor(Math.random() * 4)];
        resolveCardPlay("bot", playable, botColor);
      } else {
        const drawAmt = Math.max(1, pendingDraw);
        const { drawn, rest } = drawCardsFromDeck(drawAmt, deck);
        const nextB = [...bHand, ...drawn];
        setDeck(rest);
        setBHand(nextB);
        setPendingDraw(0);
        setTurn("player");
        setMsg(`Bot drew ${drawAmt} card${drawAmt > 1 ? "s" : ""}. Your turn!`);
        if (variant === "no_mercy" && nextB.length >= 25) {
          setStatus("finished");
          controls.recordGameEnd(true, "Mercy Rule! Bot hit 25 cards — you win!");
        }
      }
    }, 750);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, status, bHand, pendingDraw]);

  const handlePlayerCard = (card: UnoCard) => {
    if (status !== "playing" || turn !== "player" || !isPlayable(card)) return;
    controls.requestTurnGate(`Play ${cardValue(card)} in Switch!`, (res) => {
      if (!res.correct && res.ruleApplied === "skip_turn") {
        setTurn("bot");
        setMsg("Missed question — turn skipped to Bot!");
        return;
      }
      const wildPick = darkSide ? DARK_COLORS[0] : LIGHT_COLORS[0];
      resolveCardPlay("player", card, wildPick);
    });
  };

  const handlePlayerDraw = () => {
    if (status !== "playing" || turn !== "player") return;
    const drawAmt = Math.max(1, pendingDraw);
    const { drawn, rest } = drawCardsFromDeck(drawAmt, deck);
    const nextP = [...pHand, ...drawn];
    setDeck(rest);
    setPHand(nextP);
    setPendingDraw(0);
    setTurn("bot");
    setMsg(`You drew ${drawAmt} card${drawAmt > 1 ? "s" : ""}. Bot's turn.`);
    if (variant === "no_mercy" && nextP.length >= 25) {
      setStatus("finished");
      controls.recordGameEnd(false, "Mercy Rule! You hit 25 cards!");
    }
  };

  return (
    <div
      className={`space-y-4 rounded-3xl border p-5 transition ${
        darkSide
          ? "border-fuchsia-500/50 bg-gradient-to-b from-fuchsia-950/60 to-slate-950"
          : "border-slate-800 bg-slate-900/90"
      }`}
    >
      {/* Expansion Variant Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setVariant("classic")}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
              variant === "classic"
                ? "bg-indigo-600 text-white"
                : "bg-slate-950 text-slate-300"
            }`}
          >
            Classic
          </button>
          <button
            type="button"
            disabled={!canFlip}
            onClick={() => setVariant("flip")}
            className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
              variant === "flip"
                ? "bg-fuchsia-600 text-white"
                : canFlip
                  ? "bg-slate-950 text-fuchsia-300"
                  : "bg-slate-950/60 text-slate-500"
            }`}
          >
            {canFlip ? <RefreshCw className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            FLIP Mode
          </button>
          <button
            type="button"
            disabled={!canNoMercy}
            onClick={() => setVariant("no_mercy")}
            className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
              variant === "no_mercy"
                ? "bg-rose-600 text-white"
                : canNoMercy
                  ? "bg-slate-950 text-rose-300"
                  : "bg-slate-950/60 text-slate-500"
            }`}
          >
            {canNoMercy ? <Flame className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            NO MERCY
          </button>
        </div>
        {(!canFlip || !canNoMercy) && (
          <Link
            href="/shop"
            className="text-xs font-bold text-amber-300 hover:underline"
          >
            Unlock FLIP &amp; No Mercy in Checkout Station →
          </Link>
        )}
      </div>

      {/* Table Status */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        <div className="text-xs font-bold text-slate-300">
          Bot Cards: <strong className="text-white">{bHand.length}</strong>
          {variant === "no_mercy" && " / 25"}
        </div>

        <div className="flex items-center gap-4">
          {topCard && (
            <div
              className={`flex h-24 w-16 flex-col items-center justify-center rounded-xl border-2 text-lg font-black shadow-xl ${
                COLOR_STYLES[activeColor] || COLOR_STYLES.wild
              }`}
            >
              {cardValue(topCard)}
            </div>
          )}
          <button
            type="button"
            disabled={turn !== "player" || status !== "playing"}
            onClick={handlePlayerDraw}
            className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-3 text-xs font-black text-amber-200 hover:bg-amber-500/25 disabled:opacity-40"
          >
            {pendingDraw > 0 ? `Take +${pendingDraw}` : "Draw Card"}
          </button>
        </div>

        <div className="text-xs font-bold text-indigo-300">
          Active Color: <span className="uppercase">{activeColor}</span>
        </div>
      </div>

      <p className="text-center text-xs font-bold text-white">{msg}</p>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-400">
          Your Hand ({pHand.length} cards)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setPHand((prev) =>
                [...prev].sort((a, b) =>
                  cardColor(a).localeCompare(cardColor(b)) ||
                  cardValue(a).localeCompare(cardValue(b))
                )
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-bold text-slate-300 hover:text-white"
          >
            <ArrowUpDown className="h-3 w-3" />
            Sort Color
          </button>
          <button
            type="button"
            onClick={() =>
              setPHand((prev) =>
                [...prev].sort((a, b) =>
                  cardValue(a).localeCompare(cardValue(b))
                )
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-bold text-slate-300 hover:text-white"
          >
            <ArrowUpDown className="h-3 w-3" />
            Sort Value
          </button>
        </div>
      </div>

      {/* Player Hand */}
      <div className="flex flex-wrap justify-center gap-2">
        {pHand.map((card) => {
          const playable = turn === "player" && isPlayable(card);
          const col = cardColor(card);
          return (
            <button
              key={card.id}
              type="button"
              disabled={!playable}
              onClick={() => handlePlayerCard(card)}
              className={`flex h-24 w-16 flex-col items-center justify-center rounded-xl border-2 text-sm font-black shadow transition ${
                COLOR_STYLES[col]
              } ${
                playable
                  ? "cursor-pointer hover:-translate-y-2 ring-2 ring-white/40"
                  : "cursor-not-allowed opacity-40"
              }`}
            >
              {cardValue(card)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
