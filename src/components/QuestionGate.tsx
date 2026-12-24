"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Coins,
  HelpCircle,
  Languages,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  Volume2,
  XCircle,
  Zap,
} from "lucide-react";
import { useArcade } from "@/context/ArcadeContext";
import { speakText, stopSpeaking } from "@/lib/speech";
import {
  EducationalMode,
  Question,
  QuestionDeck,
  QuestionResult,
} from "@/types";

interface QuestionGateProps {
  open: boolean;
  deck: QuestionDeck;
  playerLabel?: string;
  educationalMode?: EducationalMode;
  streak?: number;
  onComplete: (result: QuestionResult) => void;
  onCancel?: () => void;
}

function pickRandomQuestion(deck: QuestionDeck, excludeId?: string): Question {
  const pool =
    deck.questions.length > 1 && excludeId
      ? deck.questions.filter((q) => q.id !== excludeId)
      : deck.questions;
  return pool[Math.floor(Math.random() * pool.length)] || deck.questions[0];
}

/** Fisher-Yates shuffle for multiple-choice option order (keeps True/False in standard order) */
function buildOptionOrder(q: Question): number[] {
  const len = (q.options || []).length;
  const order = Array.from({ length: len }, (_, i) => i);
  if (q.type !== "multiple_choice" || len <= 1) return order;
  for (let i = len - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function QuestionGate({
  open,
  deck,
  playerLabel = "Your Turn",
  educationalMode = "turn_gate",
  streak = 0,
  onComplete,
  onCancel,
}: QuestionGateProps) {
  const { settings } = useArcade();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [question, setQuestion] = useState<Question>(() =>
    pickRandomQuestion(deck)
  );
  const [optionOrder, setOptionOrder] = useState<number[]>(() =>
    buildOptionOrder(pickRandomQuestion(deck))
  );
  const [translatedPrompt, setTranslatedPrompt] = useState<string | null>(null);
  const [translatedOptions, setTranslatedOptions] = useState<string[] | null>(
    null
  );
  const [translatedHint, setTranslatedHint] = useState<string | null>(null);
  const [translatedExplanation, setTranslatedExplanation] = useState<
    string | null
  >(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [shortInput, setShortInput] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    message: string;
    points: number;
  } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      const nextQ = pickRandomQuestion(deck);
      setQuestion(nextQ);
      setOptionOrder(buildOptionOrder(nextQ));
      setSelectedIdx(null);
      setShortInput("");
      setShowHint(false);
      setFeedback(null);
      if (!dialog.open) dialog.showModal();
    } else {
      stopSpeaking();
      if (dialog.open) dialog.close();
    }
  }, [open, deck]);

  // Translate question text when a non-English language is chosen in Settings
  useEffect(() => {
    if (!open) return;
    if (settings.translateLanguage === "en") {
      setTranslatedPrompt(null);
      setTranslatedOptions(null);
      setTranslatedHint(null);
      setTranslatedExplanation(null);
      setIsTranslating(false);
      return;
    }

    let cancelled = false;
    setIsTranslating(true);
    const opts = question.options || [];
    const batch = [
      question.prompt,
      ...opts,
      question.hint || "",
      question.explanation || "",
    ];

    fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        texts: batch,
        targetLang: settings.translateLanguage,
      }),
    })
      .then((r) => r.json())
      .then((data: { translations?: string[] }) => {
        if (cancelled || !Array.isArray(data.translations)) return;
        const t = data.translations;
        setTranslatedPrompt(t[0] || question.prompt);
        setTranslatedOptions(
          opts.length > 0 ? t.slice(1, 1 + opts.length) : null
        );
        setTranslatedHint(
          question.hint ? t[1 + opts.length] || question.hint : null
        );
        setTranslatedExplanation(
          question.explanation
            ? t[2 + opts.length] || question.explanation
            : null
        );
      })
      .catch(() => {
        // Fallback to original English cleanly
      })
      .finally(() => {
        if (!cancelled) setIsTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, question, settings.translateLanguage]);

  const displayPrompt = translatedPrompt || question.prompt;
  const rawOptions = translatedOptions || question.options || [];
  const displayOptions =
    optionOrder.length === rawOptions.length
      ? optionOrder.map((origIdx) => rawOptions[origIdx])
      : rawOptions;
  const displayHint = translatedHint || question.hint;
  const displayExplanation = translatedExplanation || question.explanation;

  // Read Out Loud when enabled in Settings
  useEffect(() => {
    if (!open || !settings.readAloud || isTranslating) return;
    const spokenChoices =
      question.type === "short_answer"
        ? ""
        : " " +
          displayOptions
            .map((opt, i) => `${String.fromCharCode(65 + i)}: ${opt}`)
            .join(". ");
    speakText(
      `${displayPrompt}.${spokenChoices}`,
      settings.translateLanguage
    );
    return () => stopSpeaking();
  }, [
    open,
    settings.readAloud,
    settings.translateLanguage,
    isTranslating,
    displayPrompt,
    displayOptions,
    question.type,
  ]);

  const evaluateChoice = (visualIdx: number) => {
    if (feedback) return;
    setSelectedIdx(visualIdx);
    const origIdx =
      optionOrder.length > visualIdx ? optionOrder[visualIdx] : visualIdx;
    const correctIndices = question.correctIndices ?? [0];
    const isCorrect = correctIndices.includes(origIdx);
    handleOutcome(isCorrect);
  };

  // Keyboard shortcuts: A/B/C/D (or 1/2/3/4) to answer multiple-choice, Enter/Space to continue!
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
      ) {
        return;
      }

      if (feedback) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleContinue();
        }
        return;
      }

      if (question.type === "short_answer") return;

      const key = e.key.toLowerCase();
      const map: Record<string, number> = {
        a: 0,
        b: 1,
        c: 2,
        d: 3,
        "1": 0,
        "2": 1,
        "3": 2,
        "4": 3,
      };
      if (key in map) {
        const idx = map[key];
        if (idx < displayOptions.length) {
          e.preventDefault();
          evaluateChoice(idx);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, feedback, question, displayOptions, optionOrder]);

  const evaluateShortAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (feedback || !shortInput.trim()) return;
    const normalized = shortInput.trim().toLowerCase();
    const accepted = (question.acceptedAnswers || []).map((a) =>
      a.trim().toLowerCase()
    );
    const isCorrect = accepted.includes(normalized);
    handleOutcome(isCorrect);
  };

  const handleOutcome = (isCorrect: boolean) => {
    const basePoints = 10;
    const streakBonus = Math.min(streak * 2, 15);
    const points = isCorrect ? basePoints + streakBonus : 0;

    if (isCorrect) {
      setFeedback({
        correct: true,
        message:
          displayExplanation ||
          (educationalMode === "energy_loop"
            ? "Correct! Energy recharged!"
            : "Correct! Your turn is unlocked!"),
        points,
      });
    } else {
      const ruleMsg =
        deck.wrongAnswerRule === "retry"
          ? "Not quite! Try a fresh question to unlock your turn."
          : deck.wrongAnswerRule === "penalty"
            ? "Not quite! You can still act, but with a small penalty."
            : "Not quite! Your turn is skipped this round.";
      setFeedback({
        correct: false,
        message: displayExplanation
          ? `${ruleMsg} — ${displayExplanation}`
          : ruleMsg,
        points: 0,
      });
    }
  };

  const handleContinue = () => {
    if (!feedback) return;
    if (!feedback.correct && deck.wrongAnswerRule === "retry") {
      // Draw a fresh question with freshly shuffled choices
      const nextQ = pickRandomQuestion(deck, question.id);
      setQuestion(nextQ);
      setOptionOrder(buildOptionOrder(nextQ));
      setSelectedIdx(null);
      setShortInput("");
      setShowHint(false);
      setFeedback(null);
      return;
    }

    onComplete({
      question,
      correct: feedback.correct,
      ruleApplied: deck.wrongAnswerRule,
      pointsAwarded: feedback.points,
    });
  };

  const ruleLabel =
    deck.wrongAnswerRule === "retry"
      ? "Retry on Miss"
      : deck.wrongAnswerRule === "penalty"
        ? "Penalty on Miss"
        : "Skip Turn on Miss";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="qgate-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!feedback && onCancel) {
          stopSpeaking();
          onCancel();
        }
      }}
      className="w-full"
    >
      <div className="overflow-hidden rounded-2xl border border-indigo-500/40 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/80 px-5 py-3.5">
          <div className="flex items-center gap-2">
            {educationalMode === "energy_loop" ? (
              <Zap className="h-5 w-5 text-amber-400" />
            ) : (
              <HelpCircle className="h-5 w-5 text-indigo-400" />
            )}
            <h1 id="qgate-title" className="text-base font-extrabold text-white">
              {educationalMode === "energy_loop"
                ? `Recharge Energy • ${playerLabel}`
                : `Answer to Act • ${playerLabel}`}
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-semibold text-slate-300">
              {deck.title}
            </span>
            <span className="rounded-lg bg-indigo-500/20 px-2.5 py-1 font-semibold text-indigo-300">
              {ruleLabel}
            </span>
            {!feedback && onCancel && (
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  onCancel();
                }}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-bold text-slate-300 transition hover:border-amber-400 hover:text-amber-200"
              >
                ← Cancel Move
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-lg font-bold leading-snug text-white">
                {displayPrompt}
              </p>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    `${displayPrompt}. ${displayOptions.join(". ")}`,
                    settings.translateLanguage
                  )
                }
                title="Read question out loud"
                aria-label="Read question out loud"
                className="shrink-0 rounded-lg border border-slate-700 bg-slate-900 p-2 text-indigo-300 transition hover:border-indigo-400 hover:text-white"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
            {settings.translateLanguage !== "en" && (
              <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300">
                <Languages className="h-3.5 w-3.5" />
                {isTranslating
                  ? "Translating..."
                  : `Translated (${settings.translateLanguage.toUpperCase()})`}
              </div>
            )}
            {displayHint && !feedback && (
              <div className="mt-3">
                {showHint ? (
                  <p className="flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>{displayHint}</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    Need a hint?
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Options or Short Answer */}
          {question.type === "short_answer" ? (
            <form onSubmit={evaluateShortAnswer} className="flex gap-2">
              <input
                type="text"
                autoFocus
                disabled={Boolean(feedback)}
                value={shortInput}
                onChange={(e) => setShortInput(e.target.value)}
                placeholder="Type your answer..."
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={Boolean(feedback) || !shortInput.trim()}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                Submit
              </button>
            </form>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {displayOptions.map((opt, idx) => {
                const isSelected = selectedIdx === idx;
                const origIdx =
                  optionOrder.length > idx ? optionOrder[idx] : idx;
                const isRightOption = (question.correctIndices ?? [0]).includes(
                  origIdx
                );
                let btnStyle =
                  "border-slate-700/80 bg-slate-800/70 text-slate-100 hover:border-indigo-400 hover:bg-slate-800";
                if (feedback) {
                  if (isRightOption) {
                    btnStyle =
                      "border-emerald-400 bg-emerald-500/20 text-emerald-100";
                  } else if (isSelected && !feedback.correct) {
                    btnStyle = "border-rose-400 bg-rose-500/20 text-rose-100";
                  } else {
                    btnStyle = "border-slate-800 bg-slate-900/50 text-slate-500";
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    autoFocus={idx === 0}
                    disabled={Boolean(feedback)}
                    onClick={() => evaluateChoice(idx)}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-semibold transition ${btnStyle}`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-950/60 text-xs font-bold text-indigo-300">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="leading-snug">{opt}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Feedback Banner */}
          {feedback && (
            <div
              className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                feedback.correct
                  ? "border-emerald-500/40 bg-emerald-500/10"
                  : "border-rose-500/40 bg-rose-500/10"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {feedback.correct ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                ) : deck.wrongAnswerRule === "penalty" ? (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                )}
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <span>
                      {feedback.correct ? "Correct!" : "Missed Question"}
                    </span>
                    {feedback.points > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300">
                        <Coins className="h-3 w-3" />+{feedback.points} Tryck Pts
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {feedback.message}
                  </p>
                </div>
              </div>

              <button
                type="button"
                autoFocus
                onClick={handleContinue}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-slate-200"
              >
                {!feedback.correct && deck.wrongAnswerRule === "retry" ? (
                  <>
                    <RotateCcw className="h-4 w-4" />
                    Try New Question
                  </>
                ) : feedback.correct ? (
                  "Take Turn →"
                ) : deck.wrongAnswerRule === "penalty" ? (
                  "Act with Penalty →"
                ) : (
                  "Continue →"
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
