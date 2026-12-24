"use client";

import React, { useEffect, useRef, useState } from "react";
import { Coins, Heart, Shield, Sparkles, Swords } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";
import { MultiplayerLobby } from "@/components/MultiplayerLobby";
import { useArcade } from "@/context/ArcadeContext";
import { connectOnlineRoom, OnlineRoomHandle } from "@/lib/multiplayer";
import { generateShortCode } from "@/lib/seededRandom";
import {
  applyCardStep,
  applyMissedTurnHit,
  canStepToCol,
  createScrollboundGame,
  FoldCard,
  ScrollboundState,
} from "./engine";

interface ScrollboundGameProps {
  controls: GameShellControls;
  resetSignal: number;
}

function cardStyle(type: FoldCard["type"]) {
  switch (type) {
    case "boss":
      return "border-rose-500 bg-gradient-to-b from-rose-950/90 to-slate-950";
    case "monster":
      return "border-orange-500/70 bg-gradient-to-b from-orange-950/70 to-slate-950";
    case "shield":
      return "border-sky-400/70 bg-gradient-to-b from-sky-950/70 to-slate-950";
    case "potion":
      return "border-emerald-400/70 bg-gradient-to-b from-emerald-950/70 to-slate-950";
    case "weapon":
      return "border-violet-400/70 bg-gradient-to-b from-violet-950/70 to-slate-950";
    case "chest":
      return "border-amber-400/70 bg-gradient-to-b from-amber-950/70 to-slate-950";
  }
}

export function ScrollboundGame({
  controls,
  resetSignal,
}: ScrollboundGameProps) {
  const { user, getEquippedCosmetic, hasExpansion } = useArcade();
  const cardTheme = getEquippedCosmetic("cards");
  const hasHeroPack = hasExpansion("scrollbound-hero-pack");

  const makeInitial = (seed: string) => {
    const base = createScrollboundGame(seed);
    if (!hasHeroPack) return base;
    return {
      ...base,
      hp: base.hp + 2,
      maxHp: base.maxHp + 2,
      shield: base.shield + 2,
      attack: base.attack + 1,
    };
  };

  const [state, setState] = useState<ScrollboundState>(() =>
    makeInitial(generateShortCode("FOLD"))
  );
  const [history, setHistory] = useState<ScrollboundState[]>([]);

  // Online Seed Race state
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [roomStatus, setRoomStatus] = useState<
    "idle" | "connecting" | "connected" | "error"
  >("idle");
  const [peerProgress, setPeerProgress] = useState<{
    name: string;
    row: number;
    hp: number;
    status: string;
  } | null>(null);
  const roomRef = useRef<OnlineRoomHandle<{
    seed?: string;
    row: number;
    hp: number;
    status: string;
  }> | null>(null);

  useEffect(() => {
    setState(makeInitial(generateShortCode("FOLD")));
    setHistory([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal, hasHeroPack]);

  useEffect(() => {
    return () => {
      roomRef.current?.leave();
    };
  }, []);

  const handleJoinOrCreateRoom = (code: string, isHost: boolean) => {
    roomRef.current?.leave();
    const sharedSeed = `RACE-${code}`;
    setState(createScrollboundGame(sharedSeed));
    setRoomCode(code);
    const handle = connectOnlineRoom<{
      seed?: string;
      row: number;
      hp: number;
      status: string;
    }>(
      code,
      "scrollbound",
      (msg) => {
        setPeerProgress({
          name: msg.senderName,
          row: msg.payload.row,
          hp: msg.payload.hp,
          status: msg.payload.status,
        });
      },
      setRoomStatus
    );
    roomRef.current = handle;
    if (handle) {
      handle.send({
        type: "join",
        senderId: user?.id || "guest",
        senderName: user?.displayName || (isHost ? "Host" : "Challenger"),
        payload: { seed: sharedSeed, row: 0, hp: 12, status: "playing" },
      });
    }
  };

  const handleSelectCard = (colIdx: number) => {
    if (state.status !== "playing") return;
    if (!canStepToCol(state.heroCol, colIdx)) return;

    controls.requestTurnGate("Advance in Scrollbound", (result) => {
      setState((prev) => {
        setHistory((h) => [...h, prev]);
        let next: ScrollboundState;
        if (result.correct) {
          next = applyCardStep(prev, colIdx, false);
        } else if (result.ruleApplied === "penalty") {
          next = applyCardStep(prev, colIdx, true);
        } else {
          next = applyMissedTurnHit(prev);
        }

        if (roomRef.current) {
          roomRef.current.send({
            type: "state",
            senderId: user?.id || "guest",
            senderName: user?.displayName || "Player",
            payload: { row: next.row, hp: next.hp, status: next.status },
          });
        }

        if (next.status === "won" && prev.status === "playing") {
          controls.recordGameEnd(
            true,
            `You escaped the Fold with ${next.gold} Gold and ${next.hp} HP remaining!`
          );
        } else if (next.status === "lost" && prev.status === "playing") {
          controls.recordGameEnd(
            false,
            `Reached Row ${next.row + 1}/${next.totalRows} with ${next.gold} Gold.`
          );
        }
        return next;
      });
    });
  };

  const currentRowCards = state.rows[state.row] || [];
  const previewRowCards = state.rows[state.row + 1] || [];

  return (
    <div className="space-y-4">
      {controls.playMode === "online" && (
        <MultiplayerLobby
          gameName="Scrollbound Seed Race"
          roomCode={roomCode}
          status={roomStatus}
          peerName={peerProgress?.name || null}
          onJoinOrCreate={handleJoinOrCreateRoom}
          onLeave={() => {
            roomRef.current?.leave();
            roomRef.current = null;
            setRoomCode(null);
            setPeerProgress(null);
          }}
        />
      )}

      {peerProgress && (
        <div className="flex items-center justify-between rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-xs font-bold text-indigo-200">
          <span>
            🏁 Seed Race Rival: <strong>{peerProgress.name}</strong>
          </span>
          <span>
            Row {peerProgress.row}/{state.totalRows} • ❤️ {peerProgress.hp} •{" "}
            {peerProgress.status.toUpperCase()}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Main 3-Card Dungeon Area */}
        <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Row {Math.min(state.row + 1, state.totalRows)} of{" "}
                {state.totalRows}
                {state.row === state.totalRows - 1 ? " • BOSS ROW!" : ""}
              </span>
              <h2 className="text-sm text-slate-300">
                Pick 1 reachable card directly ahead or diagonally adjacent to
                your hero.
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {history.length > 0 && state.status === "playing" && (
                <button
                  type="button"
                  onClick={() => {
                    controls.requestForcedQuestion(
                      "Undo Last Step in Scrollbound",
                      (res) => {
                        if (!res.correct) return;
                        const prev = history[history.length - 1];
                        setHistory((h) => h.slice(0, -1));
                        setState(prev);
                      }
                    );
                  }}
                  className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25"
                >
                  ↩️ Undo (1 Q)
                </button>
              )}
              <span className="rounded-lg bg-slate-950 px-2.5 py-1 font-mono text-xs text-slate-400">
                Seed: {state.seed}
              </span>
            </div>
          </div>

          {/* Peek Next Row (dimmed preview just like Forward!) */}
          {previewRowCards.length > 0 && state.status === "playing" && (
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Upcoming Row (Preview)
              </div>
              <div className="grid grid-cols-3 gap-3 opacity-55">
                {previewRowCards.map((card) => (
                  <div
                    key={card.id}
                    className={`rounded-xl border p-2.5 text-center ${cardStyle(card.type)}`}
                  >
                    <div className="text-xl">{card.icon}</div>
                    <div className="truncate text-xs font-bold text-white">
                      {card.name}
                    </div>
                    <div className="text-[11px] text-slate-300">
                      {card.type === "monster" || card.type === "boss"
                        ? `⚔️ ${card.value}`
                        : card.type === "shield"
                          ? `🛡️ +${card.value}`
                          : card.type === "potion"
                            ? `❤️ +${card.value}`
                            : card.type === "weapon"
                              ? `🗡️ +${card.value}`
                              : `💰 +${card.value}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Row of 3 Cards */}
          {state.status === "playing" && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Current Row — Choose Your Path
              </div>
              <div className="grid grid-cols-3 gap-3">
                {currentRowCards.map((card, colIdx) => {
                  const reachable = canStepToCol(state.heroCol, colIdx);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      disabled={!reachable}
                      onClick={() => handleSelectCard(colIdx)}
                      className={`group flex flex-col items-center justify-between rounded-2xl border-2 p-4 text-center transition ${cardStyle(card.type)} ${
                        reachable
                          ? "cursor-pointer hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/20"
                          : "cursor-not-allowed opacity-35 grayscale"
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        {card.type}
                      </span>
                      <div className="my-2 text-4xl transition group-hover:scale-110">
                        {card.icon}
                      </div>
                      <div className="text-sm font-extrabold text-white">
                        {card.name}
                      </div>
                      <div className="mt-1 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-xs font-black text-amber-300">
                        {card.type === "monster" || card.type === "boss"
                          ? `Power ${card.value}`
                          : card.type === "shield"
                            ? `+${card.value} Shield`
                            : card.type === "potion"
                              ? `+${card.value} HP`
                              : card.type === "weapon"
                                ? `+${card.value} Attack`
                                : `+${card.value} Gold`}
                      </div>
                      <p className="mt-2 text-[11px] leading-tight text-slate-300">
                        {card.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Hero Position Row (3 Columns) */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            {[0, 1, 2].map((col) => {
              const isHeroHere = state.heroCol === col;
              return (
                <div
                  key={col}
                  className={`flex min-h-[76px] items-center justify-center rounded-2xl border-2 p-3 transition ${
                    isHeroHere
                      ? "shadow-lg"
                      : "border-dashed border-slate-800 bg-slate-950/40"
                  }`}
                  style={
                    isHeroHere
                      ? {
                          background: cardTheme.tokens.backBg,
                          borderColor: cardTheme.tokens.backBorder,
                        }
                      : undefined
                  }
                >
                  {isHeroHere ? (
                    <div className="text-center">
                      <div className="text-2xl">🧙</div>
                      <div className="text-xs font-black text-white">
                        {user?.displayName || "Hero"}
                      </div>
                      <div className="text-[10px] text-white/80">
                        {cardTheme.tokens.emblem} Ready
                      </div>
                    </div>
                  ) : (
                    <span className="text-[10px] font-bold uppercase text-slate-600">
                      Lane {col + 1}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Hero Stats, Relics & Combat Log */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
            <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-slate-300">
              Hero Stats
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                  <Heart className="h-4 w-4" />
                  Health
                </div>
                <div className="mt-1 text-xl font-black text-white">
                  {state.hp} / {state.maxHp}
                </div>
              </div>
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                  <Shield className="h-4 w-4" />
                  Shield
                </div>
                <div className="mt-1 text-xl font-black text-white">
                  {state.shield}
                </div>
              </div>
              <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-violet-300">
                  <Swords className="h-4 w-4" />
                  Attack
                </div>
                <div className="mt-1 text-xl font-black text-white">
                  {state.attack}
                </div>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Coins className="h-4 w-4" />
                  Gold
                </div>
                <div className="mt-1 text-xl font-black text-white">
                  {state.gold}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Relics ({state.relics.length})
              </div>
              {state.relics.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Open Relic Chests to gain passive abilities!
                </p>
              ) : (
                <div className="space-y-1.5">
                  {state.relics.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs"
                    >
                      <div className="font-bold text-amber-200">
                        {r.icon} {r.name}
                      </div>
                      <div className="text-slate-300">{r.description}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
            <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Adventure Log
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {state.log.map((entry, idx) => (
                <li
                  key={idx}
                  className="rounded-lg bg-slate-950/70 px-2.5 py-1.5 leading-snug"
                >
                  {entry}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
