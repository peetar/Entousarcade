"use client";

import React, { useEffect, useRef } from "react";
import {
  Bot,
  HelpCircle,
  Languages,
  Music,
  Settings,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useArcade } from "@/context/ArcadeContext";
import { speakText } from "@/lib/speech";
import { AiDifficulty, TranslateLanguage } from "@/types";

const LANGUAGES: { code: TranslateLanguage; label: string }[] = [
  { code: "en", label: "English (Original)" },
  { code: "es", label: "Español (Spanish)" },
  { code: "zh", label: "中文 (Mandarin Chinese)" },
  { code: "ko", label: "한국어 (Korean)" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "vi", label: "Tiếng Việt (Vietnamese)" },
  { code: "fr", label: "Français (French)" },
];

export function SettingsModal() {
  const {
    isSettingsOpen,
    closeSettings,
    settings,
    updateSettings,
    isTeacherMutedMusic,
  } = useArcade();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isSettingsOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isSettingsOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        closeSettings();
      }}
      className="w-full"
    >
      <div className="max-h-[85dvh] overflow-y-auto rounded-2xl border border-indigo-500/40 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h1
                id="settings-dialog-title"
                className="text-lg font-black text-white"
              >
                Arcade Settings
              </h1>
              <p className="text-xs text-slate-400">
                Music, AI Difficulty, Question Pacing, Read Out Loud &amp; Translate
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeSettings}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Chill Background Music */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                  <Music className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">
                    Chill Lo-Fi Background Music
                  </div>
                  <div className="text-xs text-slate-400">
                    {isTeacherMutedMusic
                      ? "🔇 Muted by your teacher for this class"
                      : "Soft ambient study chords while you play"}
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                disabled={isTeacherMutedMusic}
                aria-checked={settings.musicEnabled && !isTeacherMutedMusic}
                onClick={() =>
                  updateSettings({ musicEnabled: !settings.musicEnabled })
                }
                className={`relative h-7 w-12 rounded-full transition disabled:opacity-40 ${
                  settings.musicEnabled && !isTeacherMutedMusic
                    ? "bg-indigo-500"
                    : "bg-slate-700"
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.musicEnabled && !isTeacherMutedMusic
                      ? "translate-x-6"
                      : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            {settings.musicEnabled && !isTeacherMutedMusic && (
              <div className="mt-3 flex items-center gap-3 border-t border-slate-800/80 pt-2">
                <VolumeX className="h-4 w-4 text-slate-500" />
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  aria-label="Music volume"
                  value={settings.musicVolume}
                  onChange={(e) =>
                    updateSettings({ musicVolume: Number(e.target.value) })
                  }
                  className="flex-1 accent-indigo-500"
                />
                <Volume2 className="h-4 w-4 text-indigo-300" />
                <span className="w-9 text-right text-xs font-bold text-slate-300">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </div>
            )}
          </div>

          {/* AI Difficulty */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="mb-2.5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">
                  AI Bot Difficulty
                </div>
                <div className="text-xs text-slate-400">
                  Choose how tough the AI opponents play
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["beginner", "intermediate", "hard"] as AiDifficulty[]).map(
                (diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => updateSettings({ aiDifficulty: diff })}
                    className={`rounded-xl py-2 text-xs font-extrabold capitalize transition ${
                      settings.aiDifficulty === diff
                        ? "bg-amber-500 text-slate-950"
                        : "border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
                    }`}
                  >
                    {diff}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Question Pacing (÷2 or ÷3) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="mb-2.5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                <HelpCircle className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">
                  Question Frequency
                </div>
                <div className="text-xs text-slate-400">
                  How often questions appear in turn-based games
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([
                { v: 2 as const, label: "Every 2 Turns (÷2)" },
                { v: 3 as const, label: "Every 3 Turns (÷3)" },
                { v: 1 as const, label: "Every Turn" },
              ]).map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() =>
                    updateSettings({ questionEveryNTurns: opt.v })
                  }
                  className={`rounded-xl py-2 text-xs font-extrabold transition ${
                    settings.questionEveryNTurns === opt.v
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Read Out Loud */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                  <Volume2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">
                    Read Questions Out Loud
                  </div>
                  <div className="text-xs text-slate-400">
                    Automatically speaks every question &amp; choices aloud
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.readAloud}
                onClick={() => {
                  const next = !settings.readAloud;
                  updateSettings({ readAloud: next });
                  if (next) {
                    speakText(
                      "Read out loud is now turned on!",
                      settings.translateLanguage
                    );
                  }
                }}
                className={`relative h-7 w-12 rounded-full transition ${
                  settings.readAloud ? "bg-emerald-500" : "bg-slate-700"
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.readAloud ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Translate Questions */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="mb-2.5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
                <Languages className="h-4 w-4" />
              </div>
              <div>
                <label
                  htmlFor="translate-lang-select"
                  className="block text-sm font-bold text-white"
                >
                  Translate Questions
                </label>
                <div className="text-xs text-slate-400">
                  Automatically translate prompts, choices &amp; explanations
                </div>
              </div>
            </div>
            <select
              id="translate-lang-select"
              value={settings.translateLanguage}
              onChange={(e) =>
                updateSettings({
                  translateLanguage: e.target.value as TranslateLanguage,
                })
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-indigo-500"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={closeSettings}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-indigo-500"
          >
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}
