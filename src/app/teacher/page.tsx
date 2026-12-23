"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  Crown,
  Download,
  FileJson,
  GraduationCap,
  Play,
  Plus,
  StopCircle,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { useArcade } from "@/context/ArcadeContext";
import { GAME_REGISTRY } from "@/games/registry";
import { generateShortCode } from "@/lib/seededRandom";
import { Question, QuestionDeck, WrongAnswerRule } from "@/types";

const SAMPLE_JSON_TEMPLATE = {
  title: "6th Grade Social Studies: Ancient Greece",
  description: "Practice deck on Athens, Sparta, and Greek Mythology.",
  subject: "Social Studies",
  wrongAnswerRule: "skip_turn",
  isPractice: true,
  questions: [
    {
      prompt: "Which Greek city-state was famous for its military training?",
      type: "multiple_choice",
      options: ["Athens", "Sparta", "Corinth", "Delphi"],
      correctIndices: [1],
      hint: "Boys began military training at age 7.",
      explanation: "Sparta focused heavily on discipline and military strength.",
    },
    {
      prompt: "True or False: Mount Olympus was considered the home of the Greek gods.",
      type: "true_false",
      options: ["True", "False"],
      correctIndices: [0],
      explanation: "The Twelve Olympians were believed to live atop Mount Olympus.",
    },
  ],
};

export default function TeacherStudioPage() {
  const router = useRouter();
  const {
    decks,
    saveDeck,
    deleteDeck,
    setActiveDeckId,
    user,
    classRooms,
    createClassRoom,
    endClassRoom,
  } = useArcade();
  const [tab, setTab] = useState<"room" | "json" | "builder">("room");

  // Classroom Room Creator state
  const [roomDeckId, setRoomDeckId] = useState(decks[0]?.id || "deck-quick-test");
  const [roomGameId, setRoomGameId] = useState(GAME_REGISTRY[0]?.id || "scrollbound");
  const [teacherPlaying, setTeacherPlaying] = useState(true);
  const [roomReward, setRoomReward] = useState(75);

  // JSON Import state
  const [jsonText, setJsonText] = useState(
    JSON.stringify(SAMPLE_JSON_TEMPLATE, null, 2)
  );
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Quick Visual Builder state
  const [bTitle, setBTitle] = useState("");
  const [bSubject, setBSubject] = useState<QuestionDeck["subject"]>("ELA");
  const [bRule, setBRule] = useState<WrongAnswerRule>("skip_turn");
  const [bQuestions, setBQuestions] = useState<Question[]>([
    {
      id: "q-1",
      prompt: "",
      type: "multiple_choice",
      options: ["", "", "", ""],
      correctIndices: [0],
      explanation: "",
    },
  ]);

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed.title || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        setStatusMsg({
          ok: false,
          text: 'JSON must include a "title" and a non-empty "questions" array.',
        });
        return;
      }

      const normalizedQuestions: Question[] = parsed.questions.map(
        (q: Partial<Question>, idx: number) => ({
          id: q.id || `q-${Date.now()}-${idx}`,
          prompt: q.prompt || `Question ${idx + 1}`,
          type: q.type || "multiple_choice",
          options: q.options || ["Yes", "No"],
          correctIndices: Array.isArray(q.correctIndices)
            ? q.correctIndices
            : [0],
          acceptedAnswers: q.acceptedAnswers,
          hint: q.hint,
          explanation: q.explanation,
          subject: q.subject,
        })
      );

      const newDeck: QuestionDeck = {
        id: parsed.id || `deck-${Date.now()}`,
        code: parsed.code || generateShortCode("ENT"),
        title: parsed.title,
        description: parsed.description || "Custom deck imported by Mr. Entous.",
        subject: parsed.subject || "Mixed",
        wrongAnswerRule: parsed.wrongAnswerRule || "skip_turn",
        isPractice: parsed.isPractice ?? true,
        createdBy: user?.displayName || "Mr. Entous",
        createdAt: new Date().toISOString(),
        questions: normalizedQuestions,
      };

      saveDeck(newDeck);
      setActiveDeckId(newDeck.id);
      setStatusMsg({
        ok: true,
        text: `Imported "${newDeck.title}" (${normalizedQuestions.length} questions) • Practice Code: ${newDeck.code}`,
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: `Invalid JSON: ${err instanceof Error ? err.message : "Syntax error"}`,
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setJsonText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([JSON.stringify(SAMPLE_JSON_TEMPLATE, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "entous-arcade-deck-template.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveBuilderDeck = (e: React.FormEvent) => {
    e.preventDefault();
    const validQuestions = bQuestions.filter((q) => q.prompt.trim().length > 0);
    if (!bTitle.trim() || validQuestions.length === 0) {
      setStatusMsg({
        ok: false,
        text: "Please enter a deck title and at least one question.",
      });
      return;
    }
    const newDeck: QuestionDeck = {
      id: `deck-${Date.now()}`,
      code: generateShortCode(bSubject === "ELA" ? "ELA" : "SOC"),
      title: bTitle.trim(),
      description: `Created in Teacher Studio (${validQuestions.length} questions).`,
      subject: bSubject,
      wrongAnswerRule: bRule,
      isPractice: true,
      createdBy: user?.displayName || "Mr. Entous",
      createdAt: new Date().toISOString(),
      questions: validQuestions,
    };
    saveDeck(newDeck);
    setActiveDeckId(newDeck.id);
    setBTitle("");
    setStatusMsg({
      ok: true,
      text: `Published "${newDeck.title}" • Practice Code: ${newDeck.code}`,
    });
  };

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/80 via-slate-900 to-slate-950 p-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-300">
            <GraduationCap className="h-4 w-4" />
            Mr. Entous&apos;s Dashboard
          </div>
          <h1 className="text-2xl font-black text-white sm:text-3xl">
            Teacher Studio
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Import JSON question decks in seconds, set wrong-answer rules, or
            build new Practices right in the app.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/15 px-4 py-2.5 text-xs font-bold text-indigo-200 hover:bg-indigo-500/25"
        >
          <Download className="h-4 w-4" />
          Download JSON Template
        </button>
      </div>

      {statusMsg && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold ${
            statusMsg.ok
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/15 text-rose-200"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {statusMsg.text}
        </div>
      )}

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("room")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            tab === "room"
              ? "bg-amber-500 text-slate-950"
              : "border border-slate-800 bg-slate-900 text-slate-300 hover:text-white"
          }`}
        >
          <Users className="h-4 w-4" />
          Host Classroom Room
        </button>
        <button
          type="button"
          onClick={() => setTab("json")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            tab === "json"
              ? "bg-indigo-600 text-white"
              : "border border-slate-800 bg-slate-900 text-slate-300 hover:text-white"
          }`}
        >
          <FileJson className="h-4 w-4" />
          Import JSON Deck (Fastest)
        </button>
        <button
          type="button"
          onClick={() => setTab("builder")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            tab === "builder"
              ? "bg-indigo-600 text-white"
              : "border border-slate-800 bg-slate-900 text-slate-300 hover:text-white"
          }`}
        >
          <Plus className="h-4 w-4" />
          Visual Question Builder
        </button>
      </div>

      {tab === "room" ? (
        <div className="space-y-5">
          <div className="space-y-4 rounded-2xl border border-amber-500/30 bg-slate-900/85 p-5">
            <div>
              <h2 className="text-base font-extrabold text-white">
                Create a Live Classroom Room (Force Deck + Game)
              </h2>
              <p className="text-xs text-slate-400">
                Students enter the generated Room Code to jump straight into
                your chosen Practice deck and game. As Teacher, you have access
                to every game and can end the room at any time to crown the
                current winner!
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  1. Practice Deck
                </label>
                <select
                  value={roomDeckId}
                  onChange={(e) => setRoomDeckId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-white"
                >
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  2. Forced Game (All Games Unlocked)
                </label>
                <select
                  value={roomGameId}
                  onChange={(e) => setRoomGameId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-white"
                >
                  {GAME_REGISTRY.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.icon} {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  3. Winner Prize (Tryck Pts)
                </label>
                <input
                  type="number"
                  min={10}
                  max={500}
                  step={5}
                  value={roomReward}
                  onChange={(e) => setRoomReward(Number(e.target.value) || 75)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-bold text-amber-300"
                />
              </div>
              <div className="flex flex-col justify-end">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-bold text-slate-200">
                  <input
                    type="checkbox"
                    checked={teacherPlaying}
                    onChange={(e) => setTeacherPlaying(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  Teacher joins &amp; plays too!
                </label>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const created = createClassRoom({
                    deckId: roomDeckId,
                    forcedGameId: roomGameId,
                    teacherPlaying,
                    winRewardPoints: roomReward,
                  });
                  setStatusMsg({
                    ok: true,
                    text: `Classroom Room ${created.code} is LIVE! Share this code with students.`,
                  });
                  if (teacherPlaying) {
                    router.push(`/play/${created.forcedGameId}`);
                  }
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3 text-sm font-black text-slate-950 shadow-lg hover:brightness-110"
              >
                <Play className="h-4 w-4" />
                Launch Classroom Room
              </button>
            </div>
          </div>

          {/* Active & Past Classroom Rooms */}
          {classRooms.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-300">
                Your Classroom Rooms
              </h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {classRooms.map((room) => {
                  const g = GAME_REGISTRY.find((x) => x.id === room.forcedGameId);
                  const d = decks.find((x) => x.id === room.deckId);
                  const sorted = [...room.participants].sort(
                    (a, b) => b.score - a.score
                  );
                  return (
                    <div
                      key={room.code}
                      className={`rounded-2xl border p-4 ${
                        room.status === "active"
                          ? "border-emerald-500/40 bg-emerald-950/15"
                          : "border-slate-800 bg-slate-900/60 opacity-80"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => copyCode(room.code)}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1 font-mono text-sm font-black text-amber-300"
                          >
                            {room.code}
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-xs font-bold text-white">
                            {g?.icon} {g?.name}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            room.status === "active"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {room.status}
                        </span>
                      </div>

                      <div className="mt-1.5 text-xs text-slate-400">
                        Deck: <strong className="text-slate-200">{d?.title}</strong> •
                        Prize: <strong className="text-amber-300">+{room.winRewardPoints} Tryck Pts</strong>
                      </div>

                      {sorted.length > 0 && (
                        <div className="mt-3 space-y-1 rounded-xl bg-slate-950/70 p-2.5 text-xs">
                          {sorted.slice(0, 4).map((p, i) => (
                            <div
                              key={p.username}
                              className="flex items-center justify-between"
                            >
                              <span className="font-semibold text-slate-200">
                                {i === 0 ? "👑 " : `${i + 1}. `}
                                {p.displayName}
                              </span>
                              <span className="font-mono font-bold text-amber-300">
                                {p.score} pts
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {room.status === "active" ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => router.push(`/play/${room.forcedGameId}`)}
                            className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
                          >
                            Jump Into Game
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = endClassRoom(room.code);
                              if (res.ok) {
                                setStatusMsg({
                                  ok: true,
                                  text: `Ended Room ${room.code}! Winner: ${
                                    res.winnerName || "None"
                                  } (+${room.winRewardPoints} Tryck Points)!`,
                                });
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                          >
                            <StopCircle className="h-3.5 w-3.5" />
                            End Room &amp; Crown Winner
                          </button>
                        </div>
                      ) : (
                        <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-amber-300">
                          <Crown className="h-3.5 w-3.5" />
                          Winner: {room.winnerName || "No players"}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : tab === "json" ? (
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-white">
                Paste or Upload a JSON Practice Deck
              </h2>
              <p className="text-xs text-slate-400">
                Supports <code className="text-indigo-300">multiple_choice</code>,{" "}
                <code className="text-indigo-300">true_false</code>,{" "}
                <code className="text-indigo-300">short_answer</code>, and{" "}
                <code className="text-indigo-300">wrongAnswerRule</code> (
                <code>skip_turn</code> | <code>retry</code> | <code>penalty</code>).
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-indigo-400">
              <Upload className="h-3.5 w-3.5 text-indigo-400" />
              Load .json File
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <textarea
            rows={14}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            spellCheck={false}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-200 outline-none focus:border-indigo-500"
          />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleImportJson}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110"
            >
              <Upload className="h-4 w-4" />
              Import &amp; Publish Practice Deck
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSaveBuilderDeck}
          className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label className="mb-1 block text-xs font-bold text-slate-300">
                Deck Title
              </label>
              <input
                type="text"
                required
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
                placeholder="e.g. Unit 4: Ancient Rome"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">
                Subject
              </label>
              <select
                value={bSubject}
                onChange={(e) =>
                  setBSubject(e.target.value as QuestionDeck["subject"])
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="ELA">ELA</option>
                <option value="Social Studies">Social Studies</option>
                <option value="Mixed">Mixed</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">
                Wrong Answer Rule
              </label>
              <select
                value={bRule}
                onChange={(e) => setBRule(e.target.value as WrongAnswerRule)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="skip_turn">Skip Turn</option>
                <option value="retry">Retry New Question</option>
                <option value="penalty">Lose Bonus / Small Penalty</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {bQuestions.map((q, qIdx) => (
              <div
                key={q.id}
                className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-300">
                    Question #{qIdx + 1}
                  </span>
                  {bQuestions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setBQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                      }
                      className="text-xs text-rose-400 hover:text-rose-300"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={q.prompt}
                  onChange={(e) =>
                    setBQuestions((prev) =>
                      prev.map((item, i) =>
                        i === qIdx ? { ...item, prompt: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Enter question prompt..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(q.options || []).map((opt, oIdx) => {
                    const isRight = (q.correctIndices || [0]).includes(oIdx);
                    return (
                      <div key={oIdx} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isRight}
                          title="Mark as correct answer"
                          onChange={() =>
                            setBQuestions((prev) =>
                              prev.map((item, i) => {
                                if (i !== qIdx) return item;
                                const cur = item.correctIndices || [];
                                const next = cur.includes(oIdx)
                                  ? cur.filter((x) => x !== oIdx)
                                  : [...cur, oIdx];
                                return {
                                  ...item,
                                  correctIndices: next.length ? next : [oIdx],
                                };
                              })
                            )
                          }
                          className="h-4 w-4 accent-emerald-500"
                        />
                        <input
                          type="text"
                          required
                          value={opt}
                          onChange={(e) =>
                            setBQuestions((prev) =>
                              prev.map((item, i) => {
                                if (i !== qIdx) return item;
                                const opts = [...(item.options || [])];
                                opts[oIdx] = e.target.value;
                                return { ...item, options: opts };
                              })
                            )
                          }
                          placeholder={`Choice ${String.fromCharCode(65 + oIdx)}`}
                          className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                setBQuestions((prev) => [
                  ...prev,
                  {
                    id: `q-${Date.now()}`,
                    prompt: "",
                    type: "multiple_choice",
                    options: ["", "", "", ""],
                    correctIndices: [0],
                  },
                ])
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2 text-xs font-bold text-slate-200 hover:border-indigo-400"
            >
              <Plus className="h-4 w-4" />
              Add Question
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-500"
            >
              Publish Practice Deck
            </button>
          </div>
        </form>
      )}

      {/* Existing Decks Library */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-white">
          Published Practice Decks ({decks.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {decks.map((deck) => (
            <div
              key={deck.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyCode(deck.code)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/20 px-2 py-0.5 font-mono text-xs font-bold text-indigo-300 hover:bg-indigo-500/30"
                  >
                    {deck.code}
                    <Copy className="h-3 w-3" />
                  </button>
                  {copiedCode === deck.code && (
                    <span className="text-[11px] font-bold text-emerald-400">
                      Copied!
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">
                    {deck.questions.length} Qs • Miss:{" "}
                    {deck.wrongAnswerRule.replace("_", " ")}
                  </span>
                </div>
                <div className="mt-1 truncate text-sm font-extrabold text-white">
                  {deck.title}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDeckId(deck.id)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-indigo-400"
                >
                  Use Now
                </button>
                {!deck.isBuiltIn && (
                  <button
                    type="button"
                    onClick={() => deleteDeck(deck.id)}
                    aria-label={`Delete ${deck.title}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
