"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Chess, Square } from "chess.js";
import { GameShellControls } from "@/components/GameShell";
import { MultiplayerLobby } from "@/components/MultiplayerLobby";
import { useArcade } from "@/context/ArcadeContext";
import { connectOnlineRoom, OnlineRoomHandle } from "@/lib/multiplayer";
import { chooseBestChessMove, PIECE_UNICODE } from "./engine";

interface ChessGameProps {
  controls: GameShellControls;
  resetSignal: number;
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1];

export function ChessGame({ controls, resetSignal }: ChessGameProps) {
  const { user, getEquippedCosmetic } = useArcade();
  const boardTheme = getEquippedCosmetic("chess");

  const [fen, setFen] = useState(() => new Chess().fen());
  const [fenHistory, setFenHistory] = useState<string[]>([]);
  const [selectedSq, setSelectedSq] = useState<Square | null>(null);
  const [statusMsg, setStatusMsg] = useState("White's turn — select a piece to move.");
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(
    null
  );

  // Online multiplayer
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [roomStatus, setRoomStatus] = useState<
    "idle" | "connecting" | "connected" | "error"
  >("idle");
  const [peerName, setPeerName] = useState<string | null>(null);
  const [myColor, setMyColor] = useState<"w" | "b">("w");
  const roomRef = useRef<OnlineRoomHandle<{ fen: string; from?: string; to?: string }> | null>(null);

  const chess = useMemo(() => new Chess(fen), [fen]);

  useEffect(() => {
    setFen(new Chess().fen());
    setFenHistory([]);
    setSelectedSq(null);
    setLastMove(null);
    setStatusMsg("White's turn — select a piece to move.");
  }, [resetSignal, controls.playMode]);

  useEffect(() => {
    return () => {
      roomRef.current?.leave();
    };
  }, []);

  const checkAndReportEnd = (nextChess: Chess) => {
    if (!nextChess.isGameOver()) return;
    if (nextChess.isCheckmate()) {
      const winnerColor = nextChess.turn() === "w" ? "Black" : "White";
      const humanWon =
        controls.playMode === "pass_and_play"
          ? true
          : controls.playMode === "online"
            ? (winnerColor === "White" && myColor === "w") ||
              (winnerColor === "Black" && myColor === "b")
            : winnerColor === "White";
      setStatusMsg(`Checkmate! ${winnerColor} wins!`);
      controls.recordGameEnd(humanWon, `Checkmate! ${winnerColor} won the match.`);
    } else {
      setStatusMsg("Draw!");
      controls.recordGameEnd(false, "The chess game ended in a draw.");
    }
  };

  // AI turn for Black
  useEffect(() => {
    if (
      controls.playMode !== "ai" ||
      chess.isGameOver() ||
      chess.turn() !== "b"
    ) {
      return;
    }
    const timer = setTimeout(() => {
      const move = chooseBestChessMove(fen, controls.aiDifficulty);
      if (!move) return;
      const next = new Chess(fen);
      next.move(move);
      setFen(next.fen());
      setLastMove({ from: move.from, to: move.to });
      setStatusMsg(
        next.inCheck()
          ? `Bot played ${move.san} — Check! Your turn.`
          : `Bot played ${move.san}. White's turn.`
      );
      checkAndReportEnd(next);
    }, 550);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, controls.playMode]);

  const legalTargets = useMemo(() => {
    if (!selectedSq) return new Set<string>();
    const moves = chess.moves({ square: selectedSq, verbose: true });
    return new Set(moves.map((m) => m.to));
  }, [chess, selectedSq]);

  const canActNow =
    !chess.isGameOver() &&
    (controls.playMode === "pass_and_play" ||
      (controls.playMode === "ai" && chess.turn() === "w") ||
      (controls.playMode === "online" && chess.turn() === myColor));

  const handleJoinOrCreate = (code: string, isHost: boolean) => {
    roomRef.current?.leave();
    setRoomCode(code);
    setMyColor(isHost ? "w" : "b");
    const freshFen = new Chess().fen();
    setFen(freshFen);

    const handle = connectOnlineRoom<{ fen: string; from?: string; to?: string }>(
      code,
      "chess",
      (msg) => {
        setPeerName(msg.senderName);
        if (msg.type === "state") {
          setFen(msg.payload.fen);
          if (msg.payload.from && msg.payload.to) {
            setLastMove({ from: msg.payload.from, to: msg.payload.to });
          }
          const updated = new Chess(msg.payload.fen);
          setStatusMsg(
            updated.turn() === "w" ? "White's turn." : "Black's turn."
          );
          checkAndReportEnd(updated);
        }
      },
      setRoomStatus
    );
    roomRef.current = handle;
    handle?.send({
      type: "join",
      senderId: user?.id || "p",
      senderName: user?.displayName || (isHost ? "White" : "Black"),
      payload: { fen: freshFen },
    });
  };

  const handleSquareClick = (sq: Square) => {
    if (!canActNow) return;

    if (selectedSq && legalTargets.has(sq)) {
      const fromSq = selectedSq;
      const turnLabel = chess.turn() === "w" ? "White" : "Black";
      setSelectedSq(null);

      controls.requestTurnGate(`${turnLabel} moves ${fromSq} → ${sq}`, (res) => {
        if (!res.correct && res.ruleApplied === "skip_turn") {
          // Flip turn in FEN (clearing en passant) so opponent goes next
          const parts = fen.split(" ");
          parts[1] = parts[1] === "w" ? "b" : "w";
          parts[3] = "-";
          const skippedFen = parts.join(" ");
          try {
            const next = new Chess(skippedFen);
            setFen(next.fen());
            setStatusMsg(
              `${turnLabel} missed the question — turn skipped!`
            );
            roomRef.current?.send({
              type: "state",
              senderId: user?.id || "p",
              senderName: user?.displayName || turnLabel,
              payload: { fen: next.fen() },
            });
          } catch {
            // If player is in check, FEN turn flip would be illegal; keep turn with warning
            setStatusMsg("Missed question! Answer again to get out of check.");
          }
          return;
        }

        const next = new Chess(fen);
        const move = next.move({ from: fromSq, to: sq, promotion: "q" });
        if (!move) return;
        setFenHistory((prev) => [...prev, fen]);
        setFen(next.fen());
        setLastMove({ from: move.from, to: move.to });
        setStatusMsg(
          next.inCheck()
            ? `${turnLabel} played ${move.san} — Check!`
            : `${turnLabel} played ${move.san}.`
        );
        roomRef.current?.send({
          type: "state",
          senderId: user?.id || "p",
          senderName: user?.displayName || turnLabel,
          payload: { fen: next.fen(), from: move.from, to: move.to },
        });
        checkAndReportEnd(next);
      });
      return;
    }

    const piece = chess.get(sq);
    if (piece && piece.color === chess.turn()) {
      setSelectedSq(sq === selectedSq ? null : sq);
    } else {
      setSelectedSq(null);
    }
  };

  const displayRanks =
    controls.playMode === "online" && myColor === "b"
      ? [...RANKS].reverse()
      : RANKS;
  const displayFiles =
    controls.playMode === "online" && myColor === "b"
      ? [...FILES].reverse()
      : FILES;

  return (
    <div className="space-y-4">
      {controls.playMode === "online" && (
        <MultiplayerLobby
          gameName="Chess"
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

      <div className="flex flex-col items-center gap-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
        <div className="flex w-full max-w-lg flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-bold text-white">{statusMsg}</span>
          <div className="flex items-center gap-2">
            {fenHistory.length > 0 && controls.playMode !== "online" && (
              <button
                type="button"
                onClick={() => {
                  controls.requestForcedQuestion("Undo Last Chess Move", (res) => {
                    if (!res.correct) {
                      setStatusMsg("Missed question — Undo cancelled!");
                      return;
                    }
                    const prevFen = fenHistory[fenHistory.length - 1];
                    setFenHistory((h) => h.slice(0, -1));
                    setFen(prevFen);
                    setSelectedSq(null);
                    setLastMove(null);
                    setStatusMsg("↩️ Undid your last move!");
                  });
                }}
                className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25"
              >
                ↩️ Undo (1 Q)
              </button>
            )}
            <span className="rounded-lg bg-slate-950 px-3 py-1 text-xs font-bold text-indigo-300">
              Turn: {chess.turn() === "w" ? "White ♔" : "Black ♚"}
            </span>
          </div>
        </div>

        {/* 8x8 Board */}
        <div
          className="grid w-full max-w-lg grid-cols-8 overflow-hidden rounded-2xl border-4 shadow-2xl"
          style={{ borderColor: boardTheme.tokens.border }}
        >
          {displayRanks.map((rank, rIdx) =>
            displayFiles.map((file, fIdx) => {
              const sq = `${file}${rank}` as Square;
              const isLight = (rIdx + fIdx) % 2 === 0;
              const piece = chess.get(sq);
              const isSelected = selectedSq === sq;
              const isLegal = legalTargets.has(sq);
              const isLast = lastMove?.from === sq || lastMove?.to === sq;

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareClick(sq)}
                  className="relative flex aspect-square items-center justify-center text-3xl sm:text-4xl select-none transition"
                  style={{
                    backgroundColor: isSelected
                      ? boardTheme.tokens.highlight
                      : isLight
                        ? boardTheme.tokens.lightSq
                        : boardTheme.tokens.darkSq,
                    boxShadow: isLast
                      ? "inset 0 0 0 3px rgba(250, 204, 21, 0.75)"
                      : undefined,
                  }}
                >
                  {piece && (
                    <span
                      className={
                        piece.color === "w"
                          ? "text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]"
                          : "text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.45)]"
                      }
                    >
                      {PIECE_UNICODE[`${piece.color}${piece.type}`]}
                    </span>
                  )}
                  {isLegal && (
                    <span
                      className={`pointer-events-none absolute rounded-full ${
                        piece
                          ? "inset-1 border-4 border-emerald-400/80"
                          : "h-3.5 w-3.5 bg-slate-950/40"
                      }`}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
