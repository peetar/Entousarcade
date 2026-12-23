"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpDown, Layers } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";
import { useArcade } from "@/context/ArcadeContext";

interface CCard {
  id: string;
  rank: string;
  suit: string;
  wild?: boolean;
  isRedThree?: boolean;
  isBlackThree?: boolean;
  pts: number;
}

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS = ["♠", "♥", "♦", "♣"];

function cardPts(rank: string, suit: string): number {
  if (rank === "JOKER") return 50;
  if (rank === "3" && (suit === "♥" || suit === "♦")) return 100;
  if (rank === "A" || rank === "2") return 20;
  if (["8", "9", "10", "J", "Q", "K"].includes(rank)) return 10;
  return 5; // 4,5,6,7 and Black 3
}

function createDoubleDeck(): CCard[] {
  const deck: CCard[] = [];
  let id = 0;
  for (let d = 0; d < 2; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        const isRedThree = rank === "3" && (suit === "♥" || suit === "♦");
        const isBlackThree = rank === "3" && (suit === "♠" || suit === "♣");
        deck.push({
          id: `c-${id++}`,
          rank,
          suit,
          wild: rank === "2",
          isRedThree,
          isBlackThree,
          pts: cardPts(rank, suit),
        });
      }
    }
    deck.push({ id: `c-${id++}`, rank: "JOKER", suit: "🃏", wild: true, pts: 50 });
    deck.push({ id: `c-${id++}`, rank: "JOKER", suit: "🃏", wild: true, pts: 50 });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function calcTeamScore(
  melds: Record<string, CCard[]>,
  redThrees: CCard[]
): number {
  let total = 0;
  // Red 3s: 100 each, or 800 if all 4!
  total += redThrees.length >= 4 ? 800 : redThrees.length * 100;

  for (const cards of Object.values(melds)) {
    for (const c of cards) total += c.pts;
    if (cards.length >= 7) {
      const hasWild = cards.some((c) => c.wild);
      total += hasWild ? 300 : 500; // Mixed vs Natural Canasta!
    }
  }
  return total;
}

function rankOrder(r: string): number {
  if (r === "JOKER") return 99;
  return RANKS.indexOf(r);
}

const SEAT_NAMES = ["You (Team A)", "Bot West (Team B)", "Partner North (Team A)", "Bot East (Team B)"];

export function CanastaGame({
  controls,
  resetSignal,
}: {
  controls: GameShellControls;
  resetSignal: number;
}) {
  const { getEquippedCosmetic } = useArcade();
  const cardTheme = getEquippedCosmetic("cards");

  const [stock, setStock] = useState<CCard[]>([]);
  const [discard, setDiscard] = useState<CCard[]>([]);
  const [hands, setHands] = useState<[CCard[], CCard[], CCard[], CCard[]]>([
    [],
    [],
    [],
    [],
  ]);
  /** Team 0 = You + Partner North, Team 1 = Bot West + Bot East */
  const [teamMelds, setTeamMelds] = useState<
    [Record<string, CCard[]>, Record<string, CCard[]>]
  >([{}, {}]);
  const [teamRedThrees, setTeamRedThrees] = useState<[CCard[], CCard[]]>([
    [],
    [],
  ]);
  const [turn, setTurn] = useState<number>(0);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [status, setStatus] = useState<"playing" | "finished">("playing");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const fresh = createDoubleDeck();
    const h0 = fresh.splice(0, 11);
    const h1 = fresh.splice(0, 11);
    const h2 = fresh.splice(0, 11);
    const h3 = fresh.splice(0, 11);

    // Ensure top initial discard is not a wild/red 3
    let firstDiscard = fresh.pop()!;
    while ((firstDiscard.wild || firstDiscard.isRedThree) && fresh.length > 0) {
      fresh.unshift(firstDiscard);
      firstDiscard = fresh.pop()!;
    }

    setHands([h0, h1, h2, h3]);
    setDiscard([firstDiscard]);
    setStock(fresh);
    setTeamMelds([{}, {}]);
    setTeamRedThrees([[], []]);
    setTurn(0);
    setHasDrawn(false);
    setSelectedIds([]);
    setStatus("playing");
    setMsg(
      "4-Player Partnership Canasta! You & Partner North vs. Bot West & Bot East. Draw from Stock or Pick Up the Discard Pile!"
    );
  }, [resetSignal]);

  const teamAScore = calcTeamScore(teamMelds[0], teamRedThrees[0]);
  const teamBScore = calcTeamScore(teamMelds[1], teamRedThrees[1]);
  const topDiscard = discard[discard.length - 1] || null;
  const pileFrozen = discard.some((c) => c.wild || c.isBlackThree);

  const canHumanPickUpPile = (() => {
    if (!topDiscard || topDiscard.wild || topDiscard.isBlackThree || topDiscard.isRedThree) {
      return false;
    }
    const matchingNaturals = hands[0].filter(
      (c) => !c.wild && c.rank === topDiscard.rank
    );
    if (matchingNaturals.length >= 2) return true;
    if (!pileFrozen && teamMelds[0][topDiscard.rank]) return true;
    return false;
  })();

  const checkEndGame = (
    nextHands: [CCard[], CCard[], CCard[], CCard[]],
    nextMelds: [Record<string, CCard[]>, Record<string, CCard[]>],
    nextReds: [CCard[], CCard[]],
    nextStock: CCard[]
  ) => {
    const scoreA = calcTeamScore(nextMelds[0], nextReds[0]);
    const scoreB = calcTeamScore(nextMelds[1], nextReds[1]);
    const wentOut = nextHands.findIndex((h) => h.length === 0);
    if (wentOut !== -1 || nextStock.length === 0 || scoreA >= 1500 || scoreB >= 1500) {
      const bonusA = wentOut === 0 || wentOut === 2 ? 100 : 0;
      const bonusB = wentOut === 1 || wentOut === 3 ? 100 : 0;
      const finalA = scoreA + bonusA;
      const finalB = scoreB + bonusB;
      setStatus("finished");
      const won = finalA >= finalB;
      setMsg(
        `Round Over! Your Team: ${finalA} pts • Opponents: ${finalB} pts`
      );
      controls.recordGameEnd(
        won,
        `4-Player Canasta — Your Team: ${finalA} pts vs Opponents: ${finalB} pts`
      );
      return true;
    }
    return false;
  };

  // Real Bot Turn Engine for seats 1 (West), 2 (Partner North), 3 (East)
  useEffect(() => {
    if (status !== "playing" || turn === 0) return;
    const timer = setTimeout(() => {
      const teamIdx = turn % 2; // 0 = Your Team, 1 = Opponents
      const nextStock = [...stock];
      const nextDiscard = [...discard];
      const nextHands = hands.map((h) => [...h]) as [CCard[], CCard[], CCard[], CCard[]];
      const nextMelds: [Record<string, CCard[]>, Record<string, CCard[]>] = [
        { ...teamMelds[0] },
        { ...teamMelds[1] },
      ];
      const nextReds: [CCard[], CCard[]] = [
        [...teamRedThrees[0]],
        [...teamRedThrees[1]],
      ];

      let botHand = nextHands[turn];
      let actionLog = "";

      // 1. Lay down any Red 3s in bot's hand & replace from stock
      const botReds = botHand.filter((c) => c.isRedThree);
      if (botReds.length > 0) {
        botHand = botHand.filter((c) => !c.isRedThree);
        nextReds[teamIdx].push(...botReds);
        for (let k = 0; k < botReds.length && nextStock.length > 0; k++) {
          botHand.push(nextStock.pop()!);
        }
        actionLog += `laid down ${botReds.length} Red 3(s), `;
      }

      // 2. Check if bot can pick up discard pile with a matching natural pair
      const top = nextDiscard[nextDiscard.length - 1];
      const matching = top && !top.wild && !top.isBlackThree && !top.isRedThree
        ? botHand.filter((c) => !c.wild && c.rank === top.rank)
        : [];
      if (top && matching.length >= 2 && nextDiscard.length >= 2) {
        botHand.push(...nextDiscard.splice(0, nextDiscard.length));
        actionLog += `picked up the discard pile (${top.rank}s), `;
      } else if (nextStock.length > 0) {
        const drawn = nextStock.pop()!;
        if (drawn.isRedThree) {
          nextReds[teamIdx].push(drawn);
          if (nextStock.length > 0) botHand.push(nextStock.pop()!);
          actionLog += `drew a Red 3 (+100), `;
        } else {
          botHand.push(drawn);
        }
      }

      // 3. Meld any 3+ matching naturals (or add to existing team meld!)
      const byRank = new Map<string, CCard[]>();
      for (const c of botHand) {
        if (c.wild || c.isBlackThree || c.isRedThree) continue;
        const arr = byRank.get(c.rank) || [];
        arr.push(c);
        byRank.set(c.rank, arr);
      }

      for (const [rank, cards] of byRank.entries()) {
        const existing = nextMelds[teamIdx][rank];
        if (existing && cards.length > 0 && botHand.length - cards.length >= 1) {
          nextMelds[teamIdx][rank] = [...existing, ...cards];
          const ids = new Set(cards.map((c) => c.id));
          botHand = botHand.filter((c) => !ids.has(c.id));
          actionLog += `added ${cards.length} ${rank}s to meld, `;
          break;
        } else if (!existing && cards.length >= 3 && botHand.length - cards.length >= 1) {
          nextMelds[teamIdx][rank] = [...cards];
          const ids = new Set(cards.map((c) => c.id));
          botHand = botHand.filter((c) => !ids.has(c.id));
          actionLog += `melded ${cards.length} ${rank}s, `;
          break;
        }
      }

      // 4. Discard 1 non-wild card (prefer black 3 or lowest singleton)
      if (botHand.length > 0) {
        const discIdx =
          botHand.findIndex((c) => c.isBlackThree) !== -1
            ? botHand.findIndex((c) => c.isBlackThree)
            : botHand.findIndex((c) => !c.wild) !== -1
              ? botHand.findIndex((c) => !c.wild)
              : 0;
        const [discarded] = botHand.splice(discIdx, 1);
        nextDiscard.push(discarded);
        actionLog += `discarded ${discarded.rank}${discarded.suit}.`;
      }

      nextHands[turn] = botHand;
      setStock(nextStock);
      setDiscard(nextDiscard);
      setHands(nextHands);
      setTeamMelds(nextMelds);
      setTeamRedThrees(nextReds);

      if (!checkEndGame(nextHands, nextMelds, nextReds, nextStock)) {
        const nextTurn = (turn + 1) % 4;
        setTurn(nextTurn);
        setMsg(
          `${SEAT_NAMES[turn]} ${actionLog || "played."} ${
            nextTurn === 0 ? "Your turn!" : ""
          }`
        );
      }
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, status]);

  const handleDrawStock = () => {
    if (status !== "playing" || turn !== 0 || hasDrawn || stock.length === 0)
      return;
    controls.requestTurnGate("Draw from Stock in Canasta", (res) => {
      if (!res.correct && res.ruleApplied === "skip_turn") {
        setTurn(1);
        setMsg("Missed question — turn passes to Bot West!");
        return;
      }
      const nextStock = [...stock];
      const nextReds: [CCard[], CCard[]] = [
        [...teamRedThrees[0]],
        [...teamRedThrees[1]],
      ];
      let drawn = nextStock.pop()!;
      let redCount = 0;
      while (drawn.isRedThree && nextStock.length > 0) {
        nextReds[0].push(drawn);
        redCount++;
        drawn = nextStock.pop()!;
      }
      const nextHands = hands.map((h, i) =>
        i === 0 ? [...h, drawn] : h
      ) as [CCard[], CCard[], CCard[], CCard[]];
      setStock(nextStock);
      setTeamRedThrees(nextReds);
      setHands(nextHands);
      setHasDrawn(true);
      setMsg(
        `${redCount > 0 ? `Auto-laid ${redCount} Red 3 (+${redCount * 100})! ` : ""}Drew ${
          drawn.rank
        }${drawn.suit}. Meld cards, lay Red 3s, or select 1 card to Discard.`
      );
    });
  };

  const handlePickUpDiscard = () => {
    if (status !== "playing" || turn !== 0 || hasDrawn || !canHumanPickUpPile)
      return;
    controls.requestTurnGate(
      `Pick up Discard Pile (${discard.length} cards)`,
      (res) => {
        if (!res.correct && res.ruleApplied === "skip_turn") {
          setTurn(1);
          setMsg("Missed question — couldn't pick up pile!");
          return;
        }
        const nextHands = hands.map((h, i) =>
          i === 0 ? [...h, ...discard] : h
        ) as [CCard[], CCard[], CCard[], CCard[]];
        setHands(nextHands);
        setDiscard([]);
        setHasDrawn(true);
        setMsg(
          `Picked up the entire discard pile (${discard.length} cards)! Now meld & discard 1 card.`
        );
      }
    );
  };

  const handlePlayRedThrees = () => {
    if (turn !== 0 || status !== "playing") return;
    const reds = hands[0].filter((c) => c.isRedThree);
    if (reds.length === 0) return;

    const nextStock = [...stock];
    const replacements: CCard[] = [];
    for (let k = 0; k < reds.length && nextStock.length > 0; k++) {
      replacements.push(nextStock.pop()!);
    }
    const nextHands = hands.map((h, i) =>
      i === 0 ? [...h.filter((c) => !c.isRedThree), ...replacements] : h
    ) as [CCard[], CCard[], CCard[], CCard[]];
    const nextReds: [CCard[], CCard[]] = [
      [...teamRedThrees[0], ...reds],
      [...teamRedThrees[1]],
    ];
    setStock(nextStock);
    setHands(nextHands);
    setTeamRedThrees(nextReds);
    setSelectedIds([]);
    setMsg(
      `♥️ Played ${reds.length} Red 3(s) for +${reds.length * 100} pts and drew ${replacements.length} replacement card(s)!`
    );
  };

  const handleMeld = () => {
    if (!hasDrawn || turn !== 0 || selectedIds.length === 0) return;
    const picked = hands[0].filter((c) => selectedIds.includes(c.id));

    // If user selected Red 3s, play them directly!
    if (picked.every((c) => c.isRedThree)) {
      handlePlayRedThrees();
      return;
    }

    if (picked.some((c) => c.isRedThree || c.isBlackThree)) {
      setMsg("3s cannot be melded in normal sets — use the Play Red 3s button for Red 3s!");
      return;
    }

    const naturals = picked.filter((c) => !c.wild);
    const wilds = picked.filter((c) => c.wild);
    if (naturals.length === 0) {
      setMsg("Select at least 1 natural card to define the meld rank!");
      return;
    }
    const targetRank = naturals[0].rank;
    if (!naturals.every((c) => c.rank === targetRank)) {
      setMsg("All natural cards in a meld must share the same rank!");
      return;
    }

    const existing = teamMelds[0][targetRank] || [];
    const combined = [...existing, ...picked];
    const totalNaturals = combined.filter((c) => !c.wild).length;
    const totalWilds = combined.filter((c) => c.wild).length;

    if (existing.length === 0 && (combined.length < 3 || naturals.length < 2)) {
      setMsg("A new meld requires at least 3 cards (including at least 2 natural cards)!");
      return;
    }
    if (totalWilds > 3 || totalWilds >= totalNaturals) {
      setMsg("Too many wilds! A meld must have more natural cards than wilds (max 3 wilds).");
      return;
    }

    const nextMelds: [Record<string, CCard[]>, Record<string, CCard[]>] = [
      { ...teamMelds[0], [targetRank]: combined },
      { ...teamMelds[1] },
    ];
    const nextHands = hands.map((h, i) =>
      i === 0 ? h.filter((c) => !selectedIds.includes(c.id)) : h
    ) as [CCard[], CCard[], CCard[], CCard[]];

    setTeamMelds(nextMelds);
    setHands(nextHands);
    setSelectedIds([]);
    setMsg(
      combined.length >= 7 && existing.length < 7
        ? `🏆 CANASTA of ${targetRank}s completed! (+${totalWilds === 0 ? 500 : 300} bonus!)`
        : `Melded ${picked.length} card(s) to ${targetRank}s!`
    );
    checkEndGame(nextHands, nextMelds, teamRedThrees, stock);
  };

  const handleDiscard = () => {
    if (!hasDrawn || turn !== 0 || selectedIds.length !== 1) return;
    const card = hands[0].find((c) => c.id === selectedIds[0]);
    if (!card) return;
    if (card.isRedThree) {
      setMsg("You can't discard a Red 3! Click 'Play Red 3s' to score +100 pts!");
      return;
    }

    const nextHands = hands.map((h, i) =>
      i === 0 ? h.filter((c) => c.id !== card.id) : h
    ) as [CCard[], CCard[], CCard[], CCard[]];
    const nextDiscard = [...discard, card];

    setHands(nextHands);
    setDiscard(nextDiscard);
    setSelectedIds([]);
    setHasDrawn(false);

    if (!checkEndGame(nextHands, teamMelds, teamRedThrees, stock)) {
      setTurn(1);
      setMsg(`Discarded ${card.rank}${card.suit}. Bots are playing...`);
    }
  };

  // Hand organizer helpers
  const sortHandByRank = () => {
    setHands((prev) => [
      [...prev[0]].sort((a, b) => rankOrder(a.rank) - rankOrder(b.rank)),
      prev[1],
      prev[2],
      prev[3],
    ]);
  };

  const sortHandBySuit = () => {
    setHands((prev) => [
      [...prev[0]].sort(
        (a, b) =>
          SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) ||
          rankOrder(a.rank) - rankOrder(b.rank)
      ),
      prev[1],
      prev[2],
      prev[3],
    ]);
  };

  const shiftSelected = (dir: -1 | 1) => {
    if (selectedIds.length !== 1) return;
    setHands((prev) => {
      const h0 = [...prev[0]];
      const idx = h0.findIndex((c) => c.id === selectedIds[0]);
      const target = idx + dir;
      if (idx === -1 || target < 0 || target >= h0.length) return prev;
      [h0[idx], h0[target]] = [h0[target], h0[idx]];
      return [h0, prev[1], prev[2], prev[3]];
    });
  };

  const redThreesInHand = hands[0].filter((c) => c.isRedThree).length;

  return (
    <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
      {/* 4-Player Seat Status */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-center text-xs font-bold">
        {SEAT_NAMES.map((name, idx) => (
          <div
            key={name}
            className={`rounded-xl border p-2.5 ${
              turn === idx && status === "playing"
                ? "border-amber-400 bg-amber-500/15 text-amber-200"
                : "border-slate-800 bg-slate-950/70 text-slate-300"
            }`}
          >
            <div className="truncate">{name}</div>
            <div className="text-sm font-black text-white">
              {hands[idx].length} cards
            </div>
          </div>
        ))}
      </div>

      {/* Team Melds Comparison (See BOTH Your Team & Opponents!) */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-3.5">
          <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-emerald-300">
            <span>Your Team (You + Partner North)</span>
            <span className="rounded-lg bg-slate-950 px-2.5 py-0.5 text-sm text-white">
              {teamAScore} pts
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {teamRedThrees[0].length > 0 && (
              <span className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-2 py-1 font-bold text-rose-200">
                ♥️ Red 3s × {teamRedThrees[0].length} (+
                {teamRedThrees[0].length >= 4
                  ? 800
                  : teamRedThrees[0].length * 100}
                )
              </span>
            )}
            {Object.entries(teamMelds[0]).length === 0 &&
            teamRedThrees[0].length === 0 ? (
              <span className="text-slate-500">No melds yet.</span>
            ) : (
              Object.entries(teamMelds[0]).map(([rank, cards]) => (
                <span
                  key={rank}
                  className="rounded-lg border border-emerald-500/40 bg-slate-950 px-2 py-1 font-bold text-emerald-200"
                >
                  {rank}s × {cards.length}
                  {cards.length >= 7 ? " 🏆" : ""}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-950/15 p-3.5">
          <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-amber-300">
            <span>Opponents (Bot West + Bot East)</span>
            <span className="rounded-lg bg-slate-950 px-2.5 py-0.5 text-sm text-white">
              {teamBScore} pts
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {teamRedThrees[1].length > 0 && (
              <span className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-2 py-1 font-bold text-rose-200">
                ♥️ Red 3s × {teamRedThrees[1].length}
              </span>
            )}
            {Object.entries(teamMelds[1]).length === 0 &&
            teamRedThrees[1].length === 0 ? (
              <span className="text-slate-500">No melds yet.</span>
            ) : (
              Object.entries(teamMelds[1]).map(([rank, cards]) => (
                <span
                  key={rank}
                  className="rounded-lg border border-amber-500/40 bg-slate-950 px-2 py-1 font-bold text-amber-200"
                >
                  {rank}s × {cards.length}
                  {cards.length >= 7 ? " 🏆" : ""}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Stock, Discard Pile & Turn Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
        <div className="flex items-center gap-4 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <Layers className="h-4 w-4 text-indigo-400" />
            Stock: <strong className="text-white">{stock.length}</strong>
          </span>
          <span className="text-slate-300">
            Discard Pile ({discard.length}):{" "}
            <strong className="rounded bg-white px-2 py-0.5 text-slate-950">
              {topDiscard ? `${topDiscard.rank}${topDiscard.suit}` : "Empty"}
            </strong>
            {pileFrozen && (
              <span className="ml-1.5 text-sky-300">(Frozen)</span>
            )}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-extrabold">
          {redThreesInHand > 0 && turn === 0 && (
            <button
              type="button"
              onClick={handlePlayRedThrees}
              className="rounded-xl bg-rose-600 px-3.5 py-2 text-white hover:bg-rose-500"
            >
              ♥️ Play {redThreesInHand} Red 3(s) (+{redThreesInHand * 100})
            </button>
          )}
          <button
            type="button"
            disabled={turn !== 0 || hasDrawn || status !== "playing"}
            onClick={handleDrawStock}
            className="rounded-xl bg-indigo-600 px-3.5 py-2 text-white hover:bg-indigo-500 disabled:opacity-40"
          >
            Draw Stock
          </button>
          <button
            type="button"
            disabled={
              turn !== 0 || hasDrawn || !canHumanPickUpPile || status !== "playing"
            }
            onClick={handlePickUpDiscard}
            className="rounded-xl bg-violet-600 px-3.5 py-2 text-white hover:bg-violet-500 disabled:opacity-40"
          >
            Pick Up Pile ({discard.length})
          </button>
          <button
            type="button"
            disabled={turn !== 0 || !hasDrawn || selectedIds.length === 0}
            onClick={handleMeld}
            className="rounded-xl bg-emerald-600 px-3.5 py-2 text-white hover:bg-emerald-500 disabled:opacity-40"
          >
            Meld ({selectedIds.length})
          </button>
          <button
            type="button"
            disabled={turn !== 0 || !hasDrawn || selectedIds.length !== 1}
            onClick={handleDiscard}
            className="rounded-xl bg-amber-500 px-3.5 py-2 text-slate-950 hover:bg-amber-400 disabled:opacity-40"
          >
            Discard (End Turn)
          </button>
        </div>
      </div>

      <p className="text-center text-xs font-bold text-white">{msg}</p>

      {/* Organize Hand Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-400">
          Your Hand ({hands[0].length} cards)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={sortHandByRank}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-bold text-slate-300 hover:text-white"
          >
            <ArrowUpDown className="h-3 w-3" />
            Sort Rank
          </button>
          <button
            type="button"
            onClick={sortHandBySuit}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-bold text-slate-300 hover:text-white"
          >
            <ArrowUpDown className="h-3 w-3" />
            Sort Suit
          </button>
          <button
            type="button"
            disabled={selectedIds.length !== 1}
            onClick={() => shiftSelected(-1)}
            className="rounded-lg border border-slate-700 bg-slate-950 p-1 text-slate-300 hover:text-white disabled:opacity-35"
            title="Move card left"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={selectedIds.length !== 1}
            onClick={() => shiftSelected(1)}
            className="rounded-lg border border-slate-700 bg-slate-950 p-1 text-slate-300 hover:text-white disabled:opacity-35"
            title="Move card right"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Hand */}
      <div className="flex flex-wrap justify-center gap-1.5">
        {hands[0].map((c) => {
          const isSel = selectedIds.includes(c.id);
          const isRed = c.suit === "♥" || c.suit === "♦";
          return (
            <button
              key={c.id}
              type="button"
              onClick={() =>
                setSelectedIds((prev) =>
                  prev.includes(c.id)
                    ? prev.filter((x) => x !== c.id)
                    : [...prev, c.id]
                )
              }
              className={`flex h-24 w-15 flex-col items-center justify-between rounded-xl border-2 p-1.5 shadow transition ${
                isSel
                  ? "-translate-y-2.5 ring-2 ring-amber-400"
                  : c.isRedThree
                    ? "ring-2 ring-rose-500 hover:-translate-y-1"
                    : "hover:-translate-y-1"
              }`}
              style={{
                backgroundColor: cardTheme.tokens.faceBg,
                borderColor: c.wild ? "#f59e0b" : cardTheme.tokens.faceBorder,
                color: isRed ? "#dc2626" : "#0f172a",
              }}
            >
              <span className="self-start text-[11px] font-black">{c.rank}</span>
              <span className="text-xl">{c.suit}</span>
              <span className="self-end text-[9px] font-bold">
                {c.isRedThree ? "RED 3" : c.wild ? "WILD" : `${c.pts}p`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
