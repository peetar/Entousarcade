"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowUpDown, Eye, Fish } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";
import { MultiplayerLobby } from "@/components/MultiplayerLobby";
import { useArcade } from "@/context/ArcadeContext";
import { connectOnlineRoom, OnlineRoomHandle } from "@/lib/multiplayer";
import {
  createGoFishGame,
  GoFishState,
  performAsk,
  pickAiRank,
  Rank,
} from "./engine";

interface GoFishGameProps {
  controls: GameShellControls;
  resetSignal: number;
}

export function GoFishGame({ controls, resetSignal }: GoFishGameProps) {
  const { user, getEquippedCosmetic } = useArcade();
  const cardTheme = getEquippedCosmetic("cards");

  const [state, setState] = useState<GoFishState>(() => createGoFishGame());
  const [privacyScreen, setPrivacyScreen] = useState(false);

  // Online Room
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [roomStatus, setRoomStatus] = useState<
    "idle" | "connecting" | "connected" | "error"
  >("idle");
  const [peerName, setPeerName] = useState<string | null>(null);
  const [mySeat, setMySeat] = useState<0 | 1>(0);
  const roomRef = useRef<OnlineRoomHandle<GoFishState> | null>(null);

  useEffect(() => {
    setState(createGoFishGame());
    setPrivacyScreen(false);
  }, [resetSignal, controls.playMode]);

  useEffect(() => {
    return () => {
      roomRef.current?.leave();
    };
  }, []);

  // AI Turn Automation
  useEffect(() => {
    if (
      controls.playMode !== "ai" ||
      state.status !== "playing" ||
      state.turn !== 1
    ) {
      return;
    }
    const timer = setTimeout(() => {
      const rank = pickAiRank(state.hands[1]);
      if (!rank) return;
      const next = performAsk(
        state,
        1,
        rank,
        "Bot",
        user?.displayName || "You"
      );
      setState(next);
      if (next.status === "finished") {
        const won = next.winner === 0;
        controls.recordGameEnd(
          won,
          `Final Books — You: ${next.books[0].length} • Bot: ${next.books[1].length}`
        );
      }
    }, 850);
    return () => clearTimeout(timer);
  }, [state, controls, user]);

  const handleJoinOrCreate = (code: string, isHost: boolean) => {
    roomRef.current?.leave();
    setRoomCode(code);
    setMySeat(isHost ? 0 : 1);
    const fresh = createGoFishGame();
    if (isHost) setState(fresh);

    const handle = connectOnlineRoom<GoFishState>(
      code,
      "gofish",
      (msg) => {
        setPeerName(msg.senderName);
        if (msg.type === "state") {
          setState(msg.payload);
        } else if (msg.type === "join" && isHost) {
          handle?.send({
            type: "state",
            senderId: user?.id || "host",
            senderName: user?.displayName || "Host",
            payload: fresh,
          });
        }
      },
      setRoomStatus
    );
    roomRef.current = handle;
    if (handle && !isHost) {
      handle.send({
        type: "join",
        senderId: user?.id || "guest",
        senderName: user?.displayName || "Challenger",
        payload: fresh,
      });
    }
  };

  const activeSeat: 0 | 1 =
    controls.playMode === "pass_and_play"
      ? state.turn
      : controls.playMode === "online"
        ? mySeat
        : 0;

  const isMyTurn =
    state.status === "playing" &&
    (controls.playMode === "pass_and_play" || state.turn === activeSeat);

  const p1Name = user?.displayName || "Player 1";
  const p2Name =
    controls.playMode === "ai"
      ? "Arcade Bot"
      : controls.playMode === "online"
        ? peerName || "Opponent"
        : "Player 2";

  const handleAskRank = (rank: Rank) => {
    if (!isMyTurn) return;
    const asker = state.turn;
    const askerLabel = asker === 0 ? p1Name : p2Name;
    const targetLabel = asker === 0 ? p2Name : p1Name;

    controls.requestTurnGate(`${askerLabel} asks for ${rank}s`, (result) => {
      if (!result.correct && result.ruleApplied === "skip_turn") {
        const skipped: GoFishState = {
          ...state,
          turn: asker === 0 ? 1 : 0,
          lastMessage: `${askerLabel} missed the question — turn passes to ${targetLabel}!`,
        };
        setState(skipped);
        if (controls.playMode === "pass_and_play") setPrivacyScreen(true);
        roomRef.current?.send({
          type: "state",
          senderId: user?.id || "p",
          senderName: p1Name,
          payload: skipped,
        });
        return;
      }

      const next = performAsk(state, asker, rank, askerLabel, targetLabel);
      setState(next);
      if (controls.playMode === "pass_and_play" && next.turn !== asker) {
        setPrivacyScreen(true);
      }
      roomRef.current?.send({
        type: "state",
        senderId: user?.id || "p",
        senderName: p1Name,
        payload: next,
      });

      if (next.status === "finished") {
        const won =
          controls.playMode === "pass_and_play"
            ? next.winner !== "tie"
            : next.winner === activeSeat;
        controls.recordGameEnd(
          won,
          `Final Books — ${p1Name}: ${next.books[0].length} • ${p2Name}: ${next.books[1].length}`
        );
      }
    });
  };

  const myHand = state.hands[activeSeat];
  const oppSeat: 0 | 1 = activeSeat === 0 ? 1 : 0;
  const oppHand = state.hands[oppSeat];
  const uniqueRanks = Array.from(new Set(myHand.map((c) => c.rank)));

  return (
    <div className="space-y-4">
      {controls.playMode === "online" && (
        <MultiplayerLobby
          gameName="Go Fish"
          roomCode={roomCode}
          status={roomStatus}
          peerName={peerName}
          onJoinOrCreate={handleJoinOrCreate}
          onLeave={() => {
            roomRef.current?.leave();
            roomRef.current = null;
            setRoomCode(null);
            setPeerName(null);
          }}
        />
      )}

      {/* Privacy Curtain for Pass-and-Play */}
      {privacyScreen && controls.playMode === "pass_and_play" ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-indigo-500/40 bg-slate-900 p-10 text-center">
          <Eye className="h-10 w-10 text-indigo-400" />
          <h2 className="text-xl font-black text-white">
            Pass Device to {state.turn === 0 ? p1Name : p2Name}
          </h2>
          <p className="text-sm text-slate-400">{state.lastMessage}</p>
          <button
            type="button"
            onClick={() => setPrivacyScreen(false)}
            className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white hover:bg-indigo-500"
          >
            Reveal My Hand
          </button>
        </div>
      ) : (
        <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
          {/* Scoreboard */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div
              className={`rounded-2xl border p-3 ${
                state.turn === activeSeat
                  ? "border-indigo-400 bg-indigo-500/15"
                  : "border-slate-800 bg-slate-950/60"
              }`}
            >
              <div className="text-xs font-bold text-slate-400">
                {activeSeat === 0 ? p1Name : p2Name} (You)
              </div>
              <div className="text-2xl font-black text-white">
                {state.books[activeSeat].length}{" "}
                <span className="text-xs font-semibold text-indigo-300">
                  Books
                </span>
              </div>
            </div>
            <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-3">
              <div className="flex items-center justify-center gap-1 text-xs font-bold text-cyan-300">
                <Fish className="h-4 w-4" />
                The Pond
              </div>
              <div className="text-2xl font-black text-white">
                {state.pond.length}{" "}
                <span className="text-xs font-semibold text-cyan-200">
                  Cards
                </span>
              </div>
            </div>
            <div
              className={`rounded-2xl border p-3 ${
                state.turn === oppSeat
                  ? "border-amber-400 bg-amber-500/15"
                  : "border-slate-800 bg-slate-950/60"
              }`}
            >
              <div className="text-xs font-bold text-slate-400">
                {oppSeat === 0 ? p1Name : p2Name}
              </div>
              <div className="text-2xl font-black text-white">
                {state.books[oppSeat].length}{" "}
                <span className="text-xs font-semibold text-amber-300">
                  Books
                </span>
              </div>
            </div>
          </div>

          {/* Opponent Hand (Card Backs with Equipped Cosmetic!) */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 py-2">
            {oppHand.map((c) => (
              <div
                key={c.id}
                className="flex h-16 w-11 items-center justify-center rounded-lg border-2 text-lg shadow"
                style={{
                  background: cardTheme.tokens.backBg,
                  borderColor: cardTheme.tokens.backBorder,
                }}
              >
                {cardTheme.tokens.emblem}
              </div>
            ))}
          </div>

          {/* Status Message */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-center text-sm font-semibold text-slate-200">
            {state.lastMessage}
          </div>

          {/* Ask Rank Buttons */}
          {isMyTurn && uniqueRanks.length > 0 && (
            <div className="space-y-2">
              <div className="text-center text-xs font-bold uppercase tracking-wider text-indigo-300">
                Click a rank to ask {oppSeat === 0 ? p1Name : p2Name}:
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {uniqueRanks.map((rank) => (
                  <button
                    key={rank}
                    type="button"
                    onClick={() => handleAskRank(rank)}
                    className="rounded-xl border border-indigo-400/50 bg-indigo-600/20 px-4 py-2 text-sm font-black text-white transition hover:-translate-y-0.5 hover:bg-indigo-600"
                  >
                    Ask for {rank}s
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Player's Hand */}
          <div className="space-y-2 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <span>Your Hand ({myHand.length} cards)</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => {
                      const nextHands: [typeof prev.hands[0], typeof prev.hands[1]] = [
                        [...prev.hands[0]],
                        [...prev.hands[1]],
                      ];
                      nextHands[activeSeat].sort((a, b) =>
                        a.rank.localeCompare(b.rank)
                      );
                      return { ...prev, hands: nextHands };
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] normal-case text-slate-300 hover:text-white"
                >
                  <ArrowUpDown className="h-3 w-3" />
                  Sort Rank
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => {
                      const nextHands: [typeof prev.hands[0], typeof prev.hands[1]] = [
                        [...prev.hands[0]],
                        [...prev.hands[1]],
                      ];
                      nextHands[activeSeat].sort((a, b) =>
                        a.suit.localeCompare(b.suit)
                      );
                      return { ...prev, hands: nextHands };
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] normal-case text-slate-300 hover:text-white"
                >
                  <ArrowUpDown className="h-3 w-3" />
                  Sort Suit
                </button>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {myHand.map((card) => {
                const isRed = card.suit === "♥" || card.suit === "♦";
                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={!isMyTurn}
                    onClick={() => handleAskRank(card.rank)}
                    className="flex h-24 w-16 flex-col items-center justify-between rounded-xl border-2 p-2 shadow-md transition hover:-translate-y-1 disabled:cursor-default disabled:hover:translate-y-0"
                    style={{
                      backgroundColor: cardTheme.tokens.faceBg,
                      borderColor: cardTheme.tokens.faceBorder,
                      color: isRed ? "#dc2626" : "#0f172a",
                    }}
                  >
                    <span className="self-start text-xs font-black">
                      {card.rank}
                    </span>
                    <span className="text-2xl">{card.suit}</span>
                    <span className="self-end text-xs font-black">
                      {card.rank}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
