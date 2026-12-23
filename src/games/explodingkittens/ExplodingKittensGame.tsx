"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpDown, Eye, Flame, Shield } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";
import { useArcade } from "@/context/ArcadeContext";

type EkType =
  | "exploding"
  | "imploding"
  | "defuse"
  | "skip"
  | "attack"
  | "future"
  | "shuffle"
  | "favor"
  | "bottom"
  | "curse"
  | "catomic"
  | "taco_cat"
  | "melon_cat"
  | "beard_cat";

interface EkCard {
  id: string;
  type: EkType;
  name: string;
  icon: string;
  desc: string;
  isCat?: boolean;
}

const META: Record<EkType, { name: string; icon: string; desc: string; isCat?: boolean }> = {
  exploding: { name: "Exploding Kitten", icon: "💣", desc: "BOOM unless Defused!" },
  imploding: { name: "Imploding Kitten", icon: "🌀", desc: "Imploding Pack chaos!" },
  defuse: { name: "Defuse", icon: "🔧", desc: "Saves you from an Exploding Kitten!" },
  skip: { name: "Skip", icon: "⏭️", desc: "End turn without drawing." },
  attack: { name: "Attack", icon: "⚔️", desc: "End turn & force opponent to take 2 turns!" },
  future: { name: "See the Future", icon: "🔮", desc: "Peek at the top 3 cards." },
  shuffle: { name: "Shuffle", icon: "🔀", desc: "Shuffle the draw pile." },
  favor: { name: "Favor", icon: "🤝", desc: "Steal a random card from opponent." },
  bottom: { name: "Draw Bottom", icon: "⬇️", desc: "Draw from the bottom of the deck!" },
  curse: {
    name: "Curse of the Cat Butt",
    icon: "😾",
    desc: "Curse You! Blinds opponent's hand face-down until they draw!",
  },
  catomic: {
    name: "Catomic Bomb",
    icon: "☢️",
    desc: "Curse You! Moves all Exploding Kittens to the top of the deck & ends turn!",
  },
  taco_cat: {
    name: "Taco Cat",
    icon: "🌮",
    desc: "Cat Card! Select 2 matching to steal random, or 3 matching to steal a Defuse!",
    isCat: true,
  },
  melon_cat: {
    name: "Watermelon Cat",
    icon: "🍉",
    desc: "Cat Card! Select 2 matching to steal random, or 3 matching to steal a Defuse!",
    isCat: true,
  },
  beard_cat: {
    name: "Beard Cat",
    icon: "🧔",
    desc: "Cat Card! Select 2 matching to steal random, or 3 matching to steal a Defuse!",
    isCat: true,
  },
};

function makeCard(type: EkType, idx: number): EkCard {
  return { id: `ek-${type}-${idx}-${Math.random()}`, type, ...META[type] };
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function ExplodingKittensGame({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const { hasExpansion } = useArcade();
  const canImploding = hasExpansion("ek-imploding");
  const canCurseYou = hasExpansion("ek-curse-you");
  const [useImploding, setUseImploding] = useState(canImploding);
  const [useCurseYou, setUseCurseYou] = useState(canCurseYou);

  const hasImploding = canImploding && useImploding;
  const hasCurseYou = canCurseYou && useCurseYou;

  const [deck, setDeck] = useState<EkCard[]>([]);
  const [pHand, setPHand] = useState<EkCard[]>([]);
  const [bHand, setBHand] = useState<EkCard[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [turn, setTurn] = useState<"player" | "bot">("player");
  const [turnsNeeded, setTurnsNeeded] = useState(1);
  const [playerBlinded, setPlayerBlinded] = useState(false);
  const [botBlinded, setBotBlinded] = useState(false);
  const [peekCards, setPeekCards] = useState<EkCard[] | null>(null);
  const [status, setStatus] = useState<"playing" | "finished">("playing");
  const [msg, setMsg] = useState(
    "Select 1 action card OR select 2–3 matching Cat Cards to play a combo!"
  );

  useEffect(() => {
    const basePool: EkType[] = [
      "skip", "skip", "skip",
      "attack", "attack",
      "future", "future", "future",
      "shuffle", "shuffle",
      "favor", "favor",
      "taco_cat", "taco_cat", "taco_cat",
      "melon_cat", "melon_cat", "melon_cat",
      "beard_cat", "beard_cat", "beard_cat",
      ...(hasImploding ? (["bottom", "bottom"] as EkType[]) : []),
      ...(hasCurseYou ? (["curse", "curse", "catomic"] as EkType[]) : []),
    ];
    let cards = shuffle(basePool.map((t, i) => makeCard(t, i)));
    const ph = [makeCard("defuse", 99), ...cards.splice(0, 5)];
    const bh = [makeCard("defuse", 98), ...cards.splice(0, 5)];
    cards.push(makeCard("exploding", 1), makeCard("exploding", 2));
    if (hasImploding) cards.push(makeCard("imploding", 3));
    cards = shuffle(cards);

    setDeck(cards);
    setPHand(ph);
    setBHand(bh);
    setSelectedIds([]);
    setTurn("player");
    setTurnsNeeded(1);
    setPlayerBlinded(false);
    setBotBlinded(false);
    setPeekCards(null);
    setStatus("playing");
    setMsg(
      "Select 1 action card OR 2–3 matching Cat Cards, then click Play Selected (or Draw Card to end turn)!"
    );
  }, [resetSignal, hasImploding, hasCurseYou]);

  const drawFor = (who: "player" | "bot", fromBottom = false) => {
    if (deck.length === 0) return;
    const nextDeck = [...deck];
    const drawn = fromBottom ? nextDeck.shift()! : nextDeck.pop()!;
    const hand = who === "player" ? [...pHand] : [...bHand];

    if (who === "player") setPlayerBlinded(false);
    else setBotBlinded(false);

    if (drawn.type === "exploding" || drawn.type === "imploding") {
      const defIdx = hand.findIndex((c) => c.type === "defuse");
      if (defIdx !== -1) {
        hand.splice(defIdx, 1);
        const insertAt = Math.floor(Math.random() * (nextDeck.length + 1));
        nextDeck.splice(insertAt, 0, drawn);
        if (who === "player") setPHand(hand);
        else setBHand(hand);
        setDeck(nextDeck);
        setMsg(
          `🔧 ${who === "player" ? "You" : "Bot"} drew ${drawn.name} and DEFUSED it!`
        );
      } else {
        setDeck(nextDeck);
        setStatus("finished");
        const playerWon = who === "bot";
        setMsg(
          playerWon
            ? "💥 Bot drew an Exploding Kitten with no Defuse — YOU WIN!"
            : "💥 BOOM! You drew an Exploding Kitten with no Defuse!"
        );
        controls.recordGameEnd(
          playerWon,
          playerWon ? "Bot exploded! You survived!" : "You exploded!"
        );
        return;
      }
    } else {
      hand.push(drawn);
      if (who === "player") setPHand(hand);
      else setBHand(hand);
      setDeck(nextDeck);
      setMsg(`${who === "player" ? "You" : "Bot"} drew a safe card.`);
    }

    if (turnsNeeded > 1) {
      setTurnsNeeded((t) => t - 1);
    } else {
      setTurn(who === "player" ? "bot" : "player");
      setTurnsNeeded(1);
    }
  };

  // Bot turn
  useEffect(() => {
    if (status !== "playing" || turn !== "bot") return;
    const timer = setTimeout(() => {
      if (!botBlinded) {
        const curseIdx = bHand.findIndex((c) => c.type === "curse");
        if (curseIdx !== -1 && Math.random() > 0.4) {
          setBHand((b) => b.filter((_, i) => i !== curseIdx));
          setPlayerBlinded(true);
          setMsg("😾 Bot played Curse of the Cat Butt! Your hand is blinded until you draw!");
          return;
        }
        const skipIdx = bHand.findIndex((c) => c.type === "skip");
        if (skipIdx !== -1 && deck.length < 10) {
          setBHand((b) => b.filter((_, i) => i !== skipIdx));
          setTurn("player");
          setTurnsNeeded(1);
          setMsg("🤖 Bot played Skip! Your turn.");
          return;
        }
      }
      drawFor("bot", false);
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, status, turnsNeeded, botBlinded, bHand]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handlePlaySelected = () => {
    if (status !== "playing" || turn !== "player" || selectedIds.length === 0)
      return;
    const picked = pHand.filter((c) => selectedIds.includes(c.id));

    // Multi-card Combo: 2 or 3 matching Cat Cards (or any matching pair/triple)
    if (picked.length >= 2) {
      const sameType = picked.every((c) => c.type === picked[0].type);
      if (!sameType || (picked.length !== 2 && picked.length !== 3)) {
        setMsg(
          "❌ Multi-card combos must be 2 or 3 matching cards of the same type!"
        );
        return;
      }

      controls.requestTurnGate(
        `Play ${picked.length}× ${picked[0].name} Combo`,
        (res) => {
          if (!res.correct && res.ruleApplied === "skip_turn") {
            setSelectedIds([]);
            setMsg("Missed question — combo cancelled!");
            return;
          }
          setPHand((prev) => prev.filter((c) => !selectedIds.includes(c.id)));
          setSelectedIds([]);

          if (bHand.length === 0) {
            setMsg("Combo played, but Bot has no cards to steal!");
            return;
          }
          if (picked.length === 3) {
            // 3 of a kind: steal a Defuse if Bot has one, otherwise random!
            const defIdx = bHand.findIndex((c) => c.type === "defuse");
            const stealIdx =
              defIdx !== -1 ? defIdx : Math.floor(Math.random() * bHand.length);
            const stolen = bHand[stealIdx];
            setBHand((b) => b.filter((_, i) => i !== stealIdx));
            setPHand((p) => [...p, stolen]);
            setMsg(
              `🎯 3-of-a-Kind Combo! You stole ${stolen.icon} ${stolen.name} from Bot!`
            );
          } else {
            // 2 of a kind: steal random card
            const stealIdx = Math.floor(Math.random() * bHand.length);
            const stolen = bHand[stealIdx];
            setBHand((b) => b.filter((_, i) => i !== stealIdx));
            setPHand((p) => [...p, stolen]);
            setMsg(
              `🐱 Pair Combo! You stole ${stolen.icon} ${stolen.name} from Bot!`
            );
          }
        }
      );
      return;
    }

    // Single action card
    const card = picked[0];
    if (card.type === "defuse" || card.isCat) {
      setMsg(
        card.isCat
          ? "Select 2 or 3 matching Cat Cards together to play a steal combo!"
          : "Defuse cards activate automatically when you draw an Exploding Kitten!"
      );
      return;
    }

    controls.requestTurnGate(`Play ${card.name}`, (res) => {
      if (!res.correct && res.ruleApplied === "skip_turn") {
        setSelectedIds([]);
        setMsg("Missed question — card cancelled!");
        return;
      }
      setPHand((prev) => prev.filter((c) => c.id !== card.id));
      setSelectedIds([]);
      setPeekCards(null);

      if (card.type === "skip") {
        setMsg("⏭️ You played Skip — ended turn without drawing!");
        setTurn("bot");
        setTurnsNeeded(1);
      } else if (card.type === "attack") {
        setMsg("⚔️ You played Attack! Bot must take 2 turns!");
        setTurn("bot");
        setTurnsNeeded(2);
      } else if (card.type === "future") {
        setPeekCards([...deck].slice(-3).reverse());
        setMsg("🔮 Peeking at the top 3 cards of the deck!");
      } else if (card.type === "shuffle") {
        setDeck((d) => shuffle(d));
        setMsg("🔀 Deck shuffled!");
      } else if (card.type === "favor") {
        if (bHand.length > 0) {
          const idx = Math.floor(Math.random() * bHand.length);
          const stolen = bHand[idx];
          setBHand((b) => b.filter((_, i) => i !== idx));
          setPHand((p) => [...p, stolen]);
          setMsg(`🤝 Stole ${stolen.icon} ${stolen.name} from Bot!`);
        }
      } else if (card.type === "bottom") {
        drawFor("player", true);
      } else if (card.type === "curse") {
        setBotBlinded(true);
        setMsg("😾 Played Curse of the Cat Butt! Bot is blinded until it draws!");
      } else if (card.type === "catomic") {
        setDeck((d) => {
          const kittens = d.filter(
            (c) => c.type === "exploding" || c.type === "imploding"
          );
          const safe = shuffle(
            d.filter((c) => c.type !== "exploding" && c.type !== "imploding")
          );
          return [...safe, ...kittens];
        });
        setTurn("bot");
        setTurnsNeeded(1);
        setMsg("☢️ Catomic Bomb! All Exploding Kittens moved to the TOP of the deck!");
      }
    });
  };

  const handleDrawTurn = () => {
    if (status !== "playing" || turn !== "player") return;
    setPeekCards(null);
    setSelectedIds([]);
    controls.requestTurnGate("Draw a Card in Exploding Kittens", () => {
      drawFor("player", false);
    });
  };

  // Hand organizer helpers
  const sortHand = () => {
    setPHand((prev) => [...prev].sort((a, b) => a.name.localeCompare(b.name)));
  };

  const shiftSelected = (dir: -1 | 1) => {
    if (selectedIds.length !== 1) return;
    setPHand((prev) => {
      const idx = prev.findIndex((c) => c.id === selectedIds[0]);
      const target = idx + dir;
      if (idx === -1 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  return (
    <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-xl bg-rose-500/15 px-3 py-1.5 text-rose-300">
            💣 Deck: {deck.length} cards
          </span>
          <span className="rounded-xl bg-slate-950 px-3 py-1.5 text-slate-300">
            Bot Hand: {bHand.length} {botBlinded ? "😾 Blinded" : ""}
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-emerald-300">
            <Shield className="h-3.5 w-3.5" />
            Defuses: {pHand.filter((c) => c.type === "defuse").length}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canImploding}
            onClick={() => setUseImploding((v) => !v)}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              hasImploding
                ? "bg-orange-600 text-white"
                : canImploding
                  ? "border border-slate-700 bg-slate-950 text-slate-300"
                  : "border border-slate-800 bg-slate-950/60 text-slate-500"
            }`}
          >
            💥 Imploding Pack: {hasImploding ? "ON" : canImploding ? "OFF" : "Locked"}
          </button>
          <button
            type="button"
            disabled={!canCurseYou}
            onClick={() => setUseCurseYou((v) => !v)}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              hasCurseYou
                ? "bg-fuchsia-600 text-white"
                : canCurseYou
                  ? "border border-slate-700 bg-slate-950 text-slate-300"
                  : "border border-slate-800 bg-slate-950/60 text-slate-500"
            }`}
          >
            😾 Curse You! Pack: {hasCurseYou ? "ON" : canCurseYou ? "OFF" : "Locked"}
          </button>
          {(!canImploding || !canCurseYou) && (
            <Link href="/shop" className="text-amber-300 hover:underline">
              Unlock in Shop →
            </Link>
          )}
        </div>
      </div>

      {peekCards && (
        <div className="rounded-2xl border border-violet-500/40 bg-violet-950/40 p-3 text-center">
          <div className="mb-1.5 inline-flex items-center gap-1 text-xs font-bold text-violet-300">
            <Eye className="h-3.5 w-3.5" />
            Top 3 Cards (Left = Next Draw)
          </div>
          <div className="flex justify-center gap-2">
            {peekCards.map((c, i) => (
              <div
                key={i}
                className="rounded-xl border border-violet-400/40 bg-slate-950 px-3 py-2 text-xs font-bold text-white"
              >
                {c.icon} {c.name}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/80 p-5">
        <p className="text-center text-sm font-bold text-white">{msg}</p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            disabled={
              turn !== "player" ||
              status !== "playing" ||
              selectedIds.length === 0
            }
            onClick={handlePlaySelected}
            className="rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-black text-white shadow-lg transition hover:bg-indigo-500 disabled:opacity-40"
          >
            Play Selected ({selectedIds.length})
          </button>
          <button
            type="button"
            disabled={turn !== "player" || status !== "playing"}
            onClick={handleDrawTurn}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-rose-600 to-orange-500 px-6 py-3 text-sm font-black text-white shadow-lg transition hover:brightness-110 disabled:opacity-40"
          >
            <Flame className="h-4 w-4" />
            Draw Card (End Turn)
          </button>
        </div>
      </div>

      {/* Organize Hand Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-400">
          Your Hand ({pHand.length} cards){" "}
          {playerBlinded ? "— 😾 CURSED (Blinded until you draw!)" : ""}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={sortHand}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-bold text-slate-300 hover:text-white"
          >
            <ArrowUpDown className="h-3 w-3" />
            Sort Hand
          </button>
          <button
            type="button"
            disabled={selectedIds.length !== 1}
            onClick={() => shiftSelected(-1)}
            className="rounded-lg border border-slate-700 bg-slate-950 p-1 text-slate-300 hover:text-white disabled:opacity-35"
            title="Move selected card left"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={selectedIds.length !== 1}
            onClick={() => shiftSelected(1)}
            className="rounded-lg border border-slate-700 bg-slate-950 p-1 text-slate-300 hover:text-white disabled:opacity-35"
            title="Move selected card right"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2.5">
        {pHand.map((card) => {
          const isSel = selectedIds.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              disabled={turn !== "player" || status !== "playing"}
              onClick={() => toggleSelect(card.id)}
              className={`flex w-28 flex-col items-center rounded-2xl border-2 p-3 text-center transition ${
                isSel
                  ? "-translate-y-2.5 border-amber-400 bg-indigo-950/90 ring-2 ring-amber-400"
                  : card.type === "defuse" && !playerBlinded
                    ? "border-emerald-400/60 bg-emerald-950/40 text-emerald-200 hover:-translate-y-1"
                    : "border-slate-700 bg-slate-800/80 text-white hover:-translate-y-1 hover:border-indigo-400"
              }`}
            >
              {playerBlinded ? (
                <>
                  <span className="text-2xl">😾</span>
                  <span className="mt-1 text-xs font-black text-rose-300">
                    Blinded Card
                  </span>
                  <span className="mt-0.5 text-[10px] text-slate-400">
                    Curse of the Cat Butt!
                  </span>
                </>
              ) : (
                <>
                  <span className="text-2xl">{card.icon}</span>
                  <span className="mt-1 text-xs font-black">{card.name}</span>
                  <span className="mt-0.5 text-[10px] leading-tight text-slate-300">
                    {card.desc}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
