"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Dices } from "lucide-react";
import { GameShellControls } from "@/components/GameShell";
import { MultiplayerLobby } from "@/components/MultiplayerLobby";
import { useArcade } from "@/context/ArcadeContext";
import { connectOnlineRoom, OnlineRoomHandle } from "@/lib/multiplayer";
import {
  applyBgMove,
  BackgammonState,
  BgMove,
  BgPlayer,
  chooseAiBgMove,
  createBackgammonGame,
  getLegalBgMoves,
  rollDiceValues,
} from "./engine";

interface BackgammonGameProps {
  controls: GameShellControls;
  resetSignal: number;
}

export function BackgammonGame({ controls, resetSignal }: BackgammonGameProps) {
  const { user, getEquippedCosmetic } = useArcade();
  const bgTheme = getEquippedCosmetic("backgammon");

  const [state, setState] = useState<BackgammonState>(() =>
    createBackgammonGame()
  );
  const [prevState, setPrevState] = useState<BackgammonState | null>(null);
  const [selectedFrom, setSelectedFrom] = useState<number | "bar" | null>(null);

  // Online multiplayer
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [roomStatus, setRoomStatus] = useState<
    "idle" | "connecting" | "connected" | "error"
  >("idle");
  const [peerName, setPeerName] = useState<string | null>(null);
  const [mySide, setMySide] = useState<BgPlayer>(1);
  const roomRef = useRef<OnlineRoomHandle<BackgammonState> | null>(null);

  useEffect(() => {
    setState(createBackgammonGame());
    setPrevState(null);
    setSelectedFrom(null);
  }, [resetSignal, controls.playMode]);

  useEffect(() => {
    return () => {
      roomRef.current?.leave();
    };
  }, []);

  const syncOnline = (next: BackgammonState) => {
    roomRef.current?.send({
      type: "state",
      senderId: user?.id || "p",
      senderName: user?.displayName || "Player",
      payload: next,
    });
  };

  // AI Turn Automation (Player -1)
  useEffect(() => {
    if (
      controls.playMode !== "ai" ||
      state.status !== "playing" ||
      state.turn !== -1
    ) {
      return;
    }

    const timer = setTimeout(() => {
      if (!state.rolled) {
        const dice = rollDiceValues();
        const rolledState: BackgammonState = {
          ...state,
          dice,
          rolled: true,
          lastMessage: `Bot rolled [${dice.join(", ")}].`,
        };
        if (getLegalBgMoves(rolledState, -1).length === 0) {
          setState({
            ...rolledState,
            turn: 1,
            dice: [],
            rolled: false,
            lastMessage: `Bot rolled [${dice.join(", ")}] — no legal moves. Your turn!`,
          });
        } else {
          setState(rolledState);
        }
        return;
      }

      const move = chooseAiBgMove(state);
      if (!move) {
        setState((prev) => ({
          ...prev,
          turn: 1,
          dice: [],
          rolled: false,
          lastMessage: "Bot finished its turn. Your turn!",
        }));
        return;
      }
      const next = applyBgMove(state, move);
      setState(next);
      if (next.status === "finished") {
        controls.recordGameEnd(false, "Bot bore off all 15 checkers first!");
      }
    }, 650);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, controls.playMode]);

  const legalMoves = useMemo(
    () => getLegalBgMoves(state, state.turn),
    [state]
  );

  const movesFromSelected = useMemo(() => {
    if (selectedFrom === null) return [];
    return legalMoves.filter((m) => m.from === selectedFrom);
  }, [legalMoves, selectedFrom]);

  const canActNow =
    state.status === "playing" &&
    (controls.playMode === "pass_and_play" ||
      (controls.playMode === "ai" && state.turn === 1) ||
      (controls.playMode === "online" && state.turn === mySide));

  const handleJoinOrCreate = (code: string, isHost: boolean) => {
    roomRef.current?.leave();
    setRoomCode(code);
    setMySide(isHost ? 1 : -1);
    const fresh = createBackgammonGame();
    setState(fresh);

    const handle = connectOnlineRoom<BackgammonState>(
      code,
      "backgammon",
      (msg) => {
        setPeerName(msg.senderName);
        if (msg.type === "state") {
          setState(msg.payload);
        }
      },
      setRoomStatus
    );
    roomRef.current = handle;
    handle?.send({
      type: "join",
      senderId: user?.id || "p",
      senderName: user?.displayName || (isHost ? "Player 1" : "Player 2"),
      payload: fresh,
    });
  };

  const handleRollDice = () => {
    if (!canActNow || state.rolled) return;
    const label = state.turn === 1 ? "Player 1" : "Player 2";

    controls.requestTurnGate(`${label} rolls dice in Backgammon`, (res) => {
      if (!res.correct && res.ruleApplied === "skip_turn") {
        const skipped: BackgammonState = {
          ...state,
          turn: state.turn === 1 ? -1 : 1,
          dice: [],
          rolled: false,
          lastMessage: `${label} missed the question — turn skipped!`,
        };
        setState(skipped);
        syncOnline(skipped);
        return;
      }

      let dice = rollDiceValues();
      // If penalty rule triggered, reduce doubles to single pair or drop 1 from first die
      if (!res.correct && res.ruleApplied === "penalty") {
        dice = [Math.max(1, dice[0] - 1), dice[1]];
      }

      const next: BackgammonState = {
        ...state,
        dice,
        rolled: true,
        lastMessage: `${label} rolled [${dice.join(", ")}]. Click a highlighted checker to move.`,
      };

      if (getLegalBgMoves(next, state.turn).length === 0) {
        const passed: BackgammonState = {
          ...next,
          turn: state.turn === 1 ? -1 : 1,
          dice: [],
          rolled: false,
          lastMessage: `${label} rolled [${dice.join(", ")}] — no legal moves! Turn passes.`,
        };
        setState(passed);
        syncOnline(passed);
      } else {
        setState(next);
        syncOnline(next);
      }
    });
  };

  const executeMove = (move: BgMove) => {
    setPrevState(state);
    const next = applyBgMove(state, move);
    setSelectedFrom(null);
    setState(next);
    syncOnline(next);
    if (next.status === "finished") {
      const won =
        controls.playMode === "pass_and_play"
          ? true
          : controls.playMode === "online"
            ? next.winner === mySide
            : next.winner === 1;
      controls.recordGameEnd(won, next.lastMessage);
    }
  };

  const handlePointClick = (idx: number) => {
    if (!canActNow || !state.rolled) return;

    // If clicking a valid target for selectedFrom
    const targetMove = movesFromSelected.find((m) => m.to === idx);
    if (targetMove) {
      executeMove(targetMove);
      return;
    }

    // Otherwise select this point if it has legal moves
    if (legalMoves.some((m) => m.from === idx)) {
      setSelectedFrom(selectedFrom === idx ? null : idx);
    } else {
      setSelectedFrom(null);
    }
  };

  const renderPoint = (idx: number, isTop: boolean) => {
    const val = state.points[idx];
    const count = Math.abs(val);
    const owner: BgPlayer | 0 = val > 0 ? 1 : val < 0 ? -1 : 0;
    const isSource = legalMoves.some((m) => m.from === idx);
    const isTarget = movesFromSelected.some((m) => m.to === idx);
    const isSelected = selectedFrom === idx;

    return (
      <button
        key={idx}
        type="button"
        onClick={() => handlePointClick(idx)}
        className={`relative flex h-36 flex-col items-center ${
          isTop ? "justify-start pt-1" : "justify-end pb-1"
        } rounded-md transition ${
          isSelected
            ? "ring-2 ring-amber-400 bg-amber-400/20"
            : isTarget
              ? "ring-2 ring-emerald-400 bg-emerald-400/20"
              : isSource && canActNow && state.rolled
                ? "hover:bg-white/10"
                : ""
        }`}
        style={{
          backgroundColor:
            idx % 2 === 0
              ? bgTheme.tokens.pointLight
              : bgTheme.tokens.pointDark,
        }}
      >
        <span className="text-[9px] font-bold text-white/50">{idx + 1}</span>
        <div
          className={`flex flex-col items-center gap-0.5 ${
            isTop ? "" : "flex-col-reverse"
          }`}
        >
          {Array.from({ length: Math.min(count, 5) }).map((_, cIdx) => (
            <div
              key={cIdx}
              className="flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full border-2 text-[10px] font-black shadow"
              style={{
                backgroundColor:
                  owner === 1 ? bgTheme.tokens.p1Fill : bgTheme.tokens.p2Fill,
                borderColor:
                  owner === 1
                    ? bgTheme.tokens.p1Border
                    : bgTheme.tokens.p2Border,
                color:
                  owner === 1 ? bgTheme.tokens.p1Text : bgTheme.tokens.p2Text,
              }}
            >
              {cIdx === 4 && count > 5 ? count : ""}
            </div>
          ))}
        </div>
      </button>
    );
  };

  const bearOffMove = movesFromSelected.find((m) => m.to === "off");
  const canMoveFromBar = legalMoves.some((m) => m.from === "bar");

  return (
    <div className="space-y-4">
      {controls.playMode === "online" && (
        <MultiplayerLobby
          gameName="Backgammon"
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

      <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
        {/* Controls & Dice Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-sm font-black text-white">
              <span>{state.lastMessage}</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-3 w-3 rounded-full border"
                  style={{
                    backgroundColor: bgTheme.tokens.p1Fill,
                    borderColor: bgTheme.tokens.p1Border,
                  }}
                />
                P1 Borne Off: <strong>{state.borneOff[0]}/15</strong> (Bar:{" "}
                {state.bar[0]})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-3 w-3 rounded-full border"
                  style={{
                    backgroundColor: bgTheme.tokens.p2Fill,
                    borderColor: bgTheme.tokens.p2Border,
                  }}
                />
                P2 Borne Off: <strong>{state.borneOff[1]}/15</strong> (Bar:{" "}
                {state.bar[1]})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {state.dice.length > 0 && (
              <div className="flex items-center gap-1.5">
                {state.dice.map((d, i) => (
                  <span
                    key={i}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/50 bg-slate-950 font-mono text-base font-black text-amber-300"
                  >
                    {d}
                  </span>
                ))}
              </div>
            )}

            {canActNow && !state.rolled && (
              <button
                type="button"
                onClick={handleRollDice}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg hover:brightness-110"
              >
                <Dices className="h-4 w-4" />
                Roll Dice
              </button>
            )}

            {prevState && controls.playMode !== "online" && (
              <button
                type="button"
                onClick={() => {
                  controls.requestForcedQuestion("Undo Backgammon Move", (res) => {
                    if (!res.correct) return;
                    setState(prevState);
                    setPrevState(null);
                    setSelectedFrom(null);
                  });
                }}
                className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25"
              >
                ↩️ Undo (1 Q)
              </button>
            )}

            {canActNow && canMoveFromBar && (
              <button
                type="button"
                onClick={() => setSelectedFrom("bar")}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                  selectedFrom === "bar"
                    ? "bg-amber-400 text-slate-950"
                    : "bg-rose-600 text-white"
                }`}
              >
                Re-enter from Bar
              </button>
            )}

            {bearOffMove && (
              <button
                type="button"
                onClick={() => executeMove(bearOffMove)}
                className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                Bear Off Checker!
              </button>
            )}
          </div>
        </div>

        {/* 24-Point Board */}
        <div
          className="space-y-3 rounded-2xl border-4 border-slate-700 p-3 shadow-inner"
          style={{ backgroundColor: bgTheme.tokens.boardBg }}
        >
          {/* Top Row: Points 13..24 (indices 12..23) */}
          <div className="grid grid-cols-12 gap-1">
            {[12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23].map((idx) =>
              renderPoint(idx, true)
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-950/60 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            <span>← P2 Home (1–6)</span>
            <span>Theme: {bgTheme.name}</span>
            <span>P1 Home (19–24) →</span>
          </div>

          {/* Bottom Row: Points 12..1 (indices 11..0) */}
          <div className="grid grid-cols-12 gap-1">
            {[11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((idx) =>
              renderPoint(idx, false)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
