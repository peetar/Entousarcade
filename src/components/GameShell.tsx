"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Coins,
  Crown,
  Flame,
  RotateCcw,
  StopCircle,
  Trophy,
  Users,
} from "lucide-react";
import { useArcade } from "@/context/ArcadeContext";
import { QuestionGate } from "@/components/QuestionGate";
import { AiDifficulty, GameMetadata, PlayMode, QuestionResult } from "@/types";

export interface GameShellControls {
  requestTurnGate: (
    playerLabel: string,
    onResolved: (result: QuestionResult) => void
  ) => void;
  /** Always asks a question (ignores ÷2 / ÷3 cadence) — used for Undo Move! */
  requestForcedQuestion: (
    playerLabel: string,
    onResolved: (result: QuestionResult) => void
  ) => void;
  recordGameEnd: (won: boolean, summary: string) => void;
  playMode: PlayMode;
  aiDifficulty: AiDifficulty;
  sessionPoints: number;
  streak: number;
}

interface GameShellProps {
  game: GameMetadata;
  children: (controls: GameShellControls) => React.ReactNode;
  onReset?: () => void;
}

export function GameShell({ game, children, onReset }: GameShellProps) {
  const {
    activeDeck,
    awardTryckPoints,
    recordAssignmentCompletion,
    user,
    openAuthModal,
    activeClassRoom,
    endClassRoom,
    leaveClassRoom,
    settings,
    updateSettings,
  } = useArcade();
  const [playMode, setPlayMode] = useState<PlayMode>(game.supportedModes[0]);
  const [gateOpen, setGateOpen] = useState(false);
  const [gatePlayer, setGatePlayer] = useState("Your Turn");
  const [gateCallback, setGateCallback] = useState<
    ((res: QuestionResult) => void) | null
  >(null);
  const [turnCounter, setTurnCounter] = useState(0);

  const [sessionPoints, setSessionPoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [endBanner, setEndBanner] = useState<{
    won: boolean;
    summary: string;
    bonus: number;
  } | null>(null);

  const requestTurnGate = (
    playerLabel: string,
    onResolved: (result: QuestionResult) => void
  ) => {
    // Energy-mode recharges always ask a question; turn-based games ask every N turns (÷2 or ÷3)!
    const everyN =
      game.educationalMode === "energy_loop"
        ? 1
        : settings.questionEveryNTurns || 2;
    const nextCount = turnCounter + 1;
    setTurnCounter(nextCount);

    if (everyN > 1 && nextCount % everyN !== 1) {
      onResolved({
        question: activeDeck.questions[0],
        correct: true,
        ruleApplied: activeDeck.wrongAnswerRule,
        pointsAwarded: 0,
      });
      return;
    }

    setGatePlayer(playerLabel);
    setGateCallback(() => onResolved);
    setGateOpen(true);
  };

  const requestForcedQuestion = (
    playerLabel: string,
    onResolved: (result: QuestionResult) => void
  ) => {
    setGatePlayer(playerLabel);
    setGateCallback(() => onResolved);
    setGateOpen(true);
  };

  const handleGateCancel = () => {
    setGateOpen(false);
    setGateCallback(null);
    setTurnCounter((c) => Math.max(0, c - 1));
  };

  const handleGateComplete = (result: QuestionResult) => {
    setGateOpen(false);
    setAnsweredCount((c) => c + 1);
    if (result.correct) {
      setCorrectCount((c) => c + 1);
      setStreak((s) => s + 1);
      setSessionPoints((p) => p + result.pointsAwarded);
      awardTryckPoints(result.pointsAwarded, { answered: 1, correct: 1 });
    } else {
      setStreak(0);
      awardTryckPoints(0, { answered: 1, correct: 0 });
    }

    const cb = gateCallback;
    setGateCallback(null);
    cb?.(result);
  };

  const recordGameEnd = (won: boolean, summary: string) => {
    const bonus = won ? game.winBonusPoints : 10;
    setSessionPoints((p) => p + bonus);
    awardTryckPoints(bonus, { won });
    recordAssignmentCompletion(activeDeck.id, {
      answered: answeredCount,
      correct: correctCount,
    });
    setEndBanner({ won, summary, bonus });
  };

  const handlePlayAgain = () => {
    setEndBanner(null);
    onReset?.();
  };

  return (
    <div className="space-y-4">
      {/* Top Game Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 px-4 py-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-300 hover:border-indigo-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Hub
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-2xl">{game.icon}</span>
            <div>
              <h1 className="text-base font-black text-white leading-tight">
                {game.name}
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] text-indigo-300">
                <BookOpen className="h-3 w-3" />
                <span>{activeDeck.title}</span>
                <span className="font-mono text-slate-400">
                  ({activeDeck.code})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-slate-950 p-1">
            {game.supportedModes.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setPlayMode(mode);
                  setEndBanner(null);
                  onReset?.();
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  playMode === mode
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {mode === "ai"
                  ? "Solo / AI"
                  : mode === "pass_and_play"
                    ? "Pass & Play"
                    : "Online"}
              </button>
            ))}
          </div>

          {/* AI Difficulty Selector */}
          {playMode === "ai" && (
            <select
              aria-label="AI Difficulty"
              value={settings.aiDifficulty}
              onChange={(e) =>
                updateSettings({
                  aiDifficulty: e.target.value as AiDifficulty,
                })
              }
              className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-amber-300 outline-none focus:border-indigo-500"
            >
              <option value="beginner">AI: Beginner</option>
              <option value="intermediate">AI: Intermediate</option>
              <option value="hard">AI: Hard</option>
            </select>
          )}

          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-bold">
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Coins className="h-3.5 w-3.5 text-amber-400" />+{sessionPoints}
            </span>
            <span className="text-slate-600">|</span>
            <span className="inline-flex items-center gap-1 text-orange-300">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              {streak}
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-300">
              {correctCount}/{answeredCount}
            </span>
          </div>

          {onReset && (
            <button
              type="button"
              onClick={handlePlayAgain}
              title="Restart game"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-300 hover:border-indigo-400 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              New Game
            </button>
          )}
        </div>
      </div>

      {activeClassRoom && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-bold text-amber-200">
            <Crown className="h-4 w-4 text-amber-400" />
            <span>
              Classroom Room{" "}
              <code className="rounded bg-slate-950 px-1.5 py-0.5 text-amber-300">
                {activeClassRoom.code}
              </code>{" "}
              ({activeClassRoom.hostName})
            </span>
            {activeClassRoom.status === "ended" ? (
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
                Ended • Winner: {activeClassRoom.winnerName} (+
                {activeClassRoom.winRewardPoints} Tryck Pts)
              </span>
            ) : (
              <span className="text-slate-300">
                • {activeClassRoom.participants.length} playing
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {user?.role === "teacher" &&
              activeClassRoom.status === "active" && (
                <button
                  type="button"
                  onClick={() => endClassRoom(activeClassRoom.code)}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 font-bold text-white hover:bg-rose-500"
                >
                  <StopCircle className="h-3.5 w-3.5" />
                  End Room &amp; Crown Winner
                </button>
              )}
            <button
              type="button"
              onClick={leaveClassRoom}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-bold text-slate-300 hover:text-white"
            >
              Leave Room
            </button>
          </div>
        </div>
      )}

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-xs text-indigo-200">
          <span className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            Playing as Guest — sign in so your earned Tryck Points are saved!
          </span>
          <button
            type="button"
            onClick={openAuthModal}
            className="rounded-lg bg-indigo-600 px-3 py-1 font-bold text-white hover:bg-indigo-500"
          >
            Sign In
          </button>
        </div>
      )}

      {/* End-of-Game Summary Banner */}
      {endBanner && (
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${
            endBanner.won
              ? "border-emerald-400/50 bg-emerald-500/15"
              : "border-amber-400/40 bg-amber-500/10"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950/80 text-2xl">
              {endBanner.won ? (
                <Trophy className="h-6 w-6 text-amber-400" />
              ) : (
                "🎮"
              )}
            </div>
            <div>
              <h2 className="text-lg font-black text-white">
                {endBanner.won ? "Victory!" : "Game Over!"}
              </h2>
              <p className="text-sm text-slate-200">{endBanner.summary}</p>
              <p className="mt-0.5 text-xs font-bold text-amber-300">
                +{endBanner.bonus} Tryck Points awarded • Session Accuracy:{" "}
                {answeredCount > 0
                  ? Math.round((correctCount / answeredCount) * 100)
                  : 100}
                %
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/shop"
              className="rounded-xl border border-amber-400/40 bg-amber-500/20 px-4 py-2 text-xs font-extrabold text-amber-200 hover:bg-amber-500/30"
            >
              Visit Checkout Station
            </Link>
            <button
              type="button"
              onClick={handlePlayAgain}
              className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-slate-200"
            >
              Play Again
            </button>
          </div>
        </div>
      )}

      {/* Active Game Surface */}
      <div>
        {children({
          requestTurnGate,
          requestForcedQuestion,
          recordGameEnd,
          playMode,
          aiDifficulty: settings.aiDifficulty,
          sessionPoints,
          streak,
        })}
      </div>

      {/* Turn-Gate Question Modal */}
      <QuestionGate
        open={gateOpen}
        deck={activeDeck}
        playerLabel={gatePlayer}
        educationalMode={game.educationalMode}
        streak={streak}
        onComplete={handleGateComplete}
        onCancel={handleGateCancel}
      />
    </div>
  );
}
