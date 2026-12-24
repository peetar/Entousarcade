"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Flame,
  GraduationCap,
  KeyRound,
  Lock,
  Search,
  ShoppingBag,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useArcade } from "@/context/ArcadeContext";
import { GamePickerModal } from "@/components/GamePickerModal";
import { GAME_REGISTRY } from "@/games/registry";

export default function HomePage() {
  const router = useRouter();
  const {
    user,
    decks,
    activeDeck,
    setActiveDeckId,
    selectDeckByCode,
    joinClassRoom,
    joinTeacherClass,
    leaveTeacherClass,
    myTeachers,
    assignments,
    submissions,
    openAuthModal,
  } = useArcade();

  const [codeInput, setCodeInput] = useState("");
  const [codeMsg, setCodeMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [pickerOpen, setPickerOpen] = useState(false);

  const alphabeticalGames = [...GAME_REGISTRY].sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    // 1. Check Teacher Classroom Enrollment Code (CLASS-XXXX)
    if (cleaned.startsWith("CLASS-")) {
      const res = await joinTeacherClass(cleaned);
      setCodeMsg({ ok: res.ok, text: res.message });
      if (res.ok) setCodeInput("");
      return;
    }

    // 2. Check Live Classroom Room Code (CLS-XXXX)
    const room = joinClassRoom(cleaned);
    if (room) {
      setCodeMsg({
        ok: true,
        text: `Joined ${room.hostName}'s Classroom Room! Launching game...`,
      });
      setCodeInput("");
      router.push(`/play/${room.forcedGameId}`);
      return;
    }

    // 3. Otherwise check Practice Deck Code
    const found = selectDeckByCode(cleaned);
    if (found) {
      setCodeMsg({ ok: true, text: `Loaded Practice: ${found.title}!` });
      setCodeInput("");
      setPickerOpen(true);
    } else {
      setCodeMsg({
        ok: false,
        text: "No Class, Room, or Practice found with that code. Try CLASS-XXXX, CLS-XXXX, YES-000, ELA-601, or ANC-602.",
      });
    }
  };

  const myAssignedPractices = user
    ? assignments.filter(
        (a) =>
          user.joinedClassCodes.includes(a.teacherClassCode) ||
          user.teacherClassCode === a.teacherClassCode
      )
    : [];

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/90 via-slate-900 to-slate-950 p-6 shadow-2xl sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-fuchsia-500/15 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Mr. Entous&apos;s 6th Grade ELA &amp; Social Studies Arcade
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              Answer Questions. Unlock Your Turn.{" "}
              <span className="bg-gradient-to-r from-amber-300 via-orange-300 to-rose-300 bg-clip-text text-transparent">
                Earn Tryck Points.
              </span>
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Pick a Practice deck from Mr. Entous, jump into Scrollbound, Chess,
              Go Fish, Hearts, or Backgammon, and spend your Tryck Points at the
              Checkout Station on custom cards &amp; checkers.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {!user ? (
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-5 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-indigo-500/30 transition hover:brightness-110"
                >
                  Sign In to Track Tryck Points
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm font-bold text-amber-200">
                    <Coins className="h-4 w-4 text-amber-400" />
                    {user.tryckPoints} Tryck Points
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-bold text-emerald-200">
                    <Trophy className="h-4 w-4 text-emerald-400" />
                    {user.gamesWon} Wins
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-sm font-bold text-indigo-200">
                    <Flame className="h-4 w-4 text-orange-400" />
                    {user.totalCorrect}/{user.totalAnswered} Correct
                  </div>
                </div>
              )}

              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:border-amber-400/50 hover:text-amber-200"
              >
                <ShoppingBag className="h-4 w-4 text-amber-400" />
                Checkout Station
              </Link>
              {user?.role === "teacher" && (
                <Link
                  href="/teacher"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:border-indigo-400/50 hover:text-indigo-200"
                >
                  <GraduationCap className="h-4 w-4 text-indigo-400" />
                  Teacher Studio
                </Link>
              )}
            </div>
          </div>

          {/* Class Code Quick Join */}
          <div className="w-full max-w-sm rounded-2xl border border-slate-700/80 bg-slate-950/80 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-300">
              <KeyRound className="h-3.5 w-3.5" />
              Join Teacher Class, Room, or Practice
            </div>
            <form onSubmit={handleCodeSubmit} className="flex gap-2">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="CLASS-XXXX, CLS-XXXX, ELA-601"
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm uppercase text-white placeholder-slate-500 outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
              >
                Load
              </button>
            </form>
            {codeMsg && (
              <p
                className={`mt-2 text-xs font-medium ${
                  codeMsg.ok ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {codeMsg.text}
              </p>
            )}
            {user && user.joinedClassCodes.length > 0 && (
              <div className="mt-3 border-t border-slate-800 pt-2.5">
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Joined Classes ({user.joinedClassCodes.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {user.joinedClassCodes.map((cc) => {
                    const t = myTeachers.find(
                      (x) => x.teacherClassCode?.toUpperCase() === cc.toUpperCase()
                    );
                    const label = t
                      ? `${t.firstName} ${t.lastName}`.trim() || t.codename
                      : cc;
                    return (
                      <span
                        key={cc}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/15 px-2 py-1 text-[11px] font-bold text-indigo-200"
                      >
                        <span>
                          {label} ({cc})
                        </span>
                        <button
                          type="button"
                          onClick={() => leaveTeacherClass(cc)}
                          title={`Leave ${label}'s class`}
                          className="text-slate-400 hover:text-rose-400"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Student Assigned Practices Section */}
      {myAssignedPractices.length > 0 && (
        <section className="space-y-3 rounded-3xl border border-emerald-500/35 bg-emerald-950/20 p-5">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
              Your Assigned Class Practices
            </h2>
            <p className="text-xs text-slate-300">
              Finish the required number of games using each assigned deck to
              get full credit in your teacher&apos;s Gradebook!
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {myAssignedPractices.map((asgn) => {
              const sub = submissions.find(
                (s) =>
                  s.assignmentId === asgn.id &&
                  s.studentCodename.toLowerCase() === user?.username
              );
              const done = sub?.completions || 0;
              const pct = Math.min(
                100,
                Math.round((done / asgn.requiredCompletions) * 100)
              );
              const complete = done >= asgn.requiredCompletions;
              return (
                <div
                  key={asgn.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-slate-950/80 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-emerald-300">
                        {asgn.teacherName} • {asgn.teacherClassCode}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                          complete
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {complete
                          ? "✅ Complete!"
                          : `${done} / ${asgn.requiredCompletions} Games`}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-extrabold text-white">
                      {asgn.title}
                    </h3>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDeckId(asgn.deckId);
                      setPickerOpen(true);
                    }}
                    className="self-end rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400"
                  >
                    {complete ? "Play Again" : "Start Assigned Practice →"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Step 1: Pick Active Practice Deck */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
              <BookOpen className="h-5 w-5 text-indigo-400" />
              1. Choose Your Practice Deck
            </h2>
            <p className="text-xs text-slate-400">
              Questions from your selected deck appear before each turn. Use{" "}
              <strong className="text-emerald-300">Quick Test (All Yes)</strong>{" "}
              for instant testing!
            </p>
          </div>
          <Link
            href="/teacher"
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300"
          >
            + Import Custom JSON Deck →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {decks.map((deck) => {
            const isSelected = deck.id === activeDeck.id;
            return (
              <button
                key={deck.id}
                type="button"
                onClick={() => {
                  setActiveDeckId(deck.id);
                  setPickerOpen(true);
                }}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? "border-indigo-400 bg-indigo-500/15 shadow-lg shadow-indigo-500/15"
                    : "border-slate-800 bg-slate-900/70 hover:border-slate-600 hover:bg-slate-900"
                }`}
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-slate-950/80 px-2 py-0.5 font-mono text-xs font-bold text-indigo-300">
                      {deck.code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-300">
                        {deck.subject}
                      </span>
                      {isSelected && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      )}
                    </div>
                  </div>
                  <h3 className="text-sm font-extrabold text-white">
                    {deck.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                    {deck.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-[11px] font-semibold text-slate-400">
                  <span>{deck.questions.length} questions</span>
                  <span className="capitalize text-indigo-300">
                    Miss: {deck.wrongAnswerRule.replace("_", " ")}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2: Game Library (A–Z) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              2. Pick a Game to Play (A–Z)
            </h2>
            <p className="text-xs text-slate-400">
              All {alphabeticalGames.length} games are powered by{" "}
              <strong className="text-indigo-300">{activeDeck.title}</strong>{" "}
              and award bonus Tryck Points when you win!
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-extrabold text-indigo-200 hover:bg-indigo-500/25"
          >
            <Search className="h-3.5 w-3.5" />
            Search Games List
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {alphabeticalGames.map((game) => {
            const decksOwned = user?.cardDecksOwned ?? 1;
            const isLocked =
              Boolean(game.requiresCardDecks) &&
              user?.role !== "teacher" &&
              decksOwned < (game.requiresCardDecks || 1);

            return (
              <Link
                key={game.id}
                href={isLocked ? "/shop" : `/play/${game.id}`}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 transition ${
                  isLocked
                    ? "border-slate-800/80 bg-slate-950/70 opacity-85 hover:border-amber-500/50"
                    : "border-slate-800 bg-slate-900/80 hover:-translate-y-0.5 hover:border-indigo-400/60 hover:shadow-xl hover:shadow-indigo-500/10"
                }`}
              >
                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${game.accentFrom} ${game.accentTo}`}
                />
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950/90 text-2xl shadow-inner">
                      {game.icon}
                    </div>
                    {isLocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                        <Lock className="h-3 w-3" />
                        Requires {game.requiresCardDecks} Card Decks
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300">
                        <Coins className="h-3 w-3" />+{game.winBonusPoints} Win
                        Bonus
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-extrabold text-white group-hover:text-indigo-300">
                    {game.name}
                  </h3>
                  <p className="text-xs font-semibold text-indigo-300/90">
                    {game.tagline}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {game.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {game.educationalMode === "energy_loop" && (
                      <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                        ⚡ Energy Mode
                      </span>
                    )}
                    {game.supportedModes.map((mode) => (
                      <span
                        key={mode}
                        className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-300"
                      >
                        {mode === "ai"
                          ? "Solo / AI"
                          : mode === "pass_and_play"
                            ? "Pass & Play"
                            : "Online"}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-400 transition group-hover:translate-x-0.5">
                    {isLocked ? "Unlock in Shop" : "Play"}{" "}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <GamePickerModal
        open={pickerOpen}
        deck={activeDeck}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}
