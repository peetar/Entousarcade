"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Coins, Lock, Search, X } from "lucide-react";
import { useArcade } from "@/context/ArcadeContext";
import { GAME_REGISTRY } from "@/games/registry";
import { QuestionDeck } from "@/types";

interface GamePickerModalProps {
  open: boolean;
  deck: QuestionDeck;
  onClose: () => void;
}

export function GamePickerModal({ open, deck, onClose }: GamePickerModalProps) {
  const { user } = useArcade();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setQuery("");
      if (!dialog.open) dialog.showModal();
      setTimeout(() => inputRef.current?.focus(), 40);
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const sortedAndFiltered = useMemo(() => {
    const alphabetical = [...GAME_REGISTRY].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    const q = query.trim().toLowerCase();
    if (!q) return alphabetical;
    return alphabetical.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q)
    );
  }, [query]);

  const decksOwned = user?.cardDecksOwned ?? 1;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="game-picker-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="w-full"
    >
      <div className="flex max-h-[85dvh] flex-col overflow-hidden rounded-2xl border border-indigo-500/40 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/90 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                Deck Selected: {deck.title} ({deck.code})
              </span>
            </div>
            <h1
              id="game-picker-title"
              className="mt-0.5 text-lg font-black text-white"
            >
              Choose a Game (A–Z)
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close game picker"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search Box */}
        <div className="border-b border-slate-800 bg-slate-900/95 px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to search games (e.g. Chess, Landlord, Set, Snake, UNO)..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Scrollable Alphabetical List */}
        <div className="flex-1 overflow-y-auto p-3">
          {sortedAndFiltered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No games match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul className="space-y-1.5">
              {sortedAndFiltered.map((game) => {
                const isLocked =
                  Boolean(game.requiresCardDecks) &&
                  user?.role !== "teacher" &&
                  decksOwned < (game.requiresCardDecks || 1);

                return (
                  <li key={game.id}>
                    <Link
                      href={isLocked ? "/shop" : `/play/${game.id}`}
                      onClick={onClose}
                      className={`group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition ${
                        isLocked
                          ? "border-slate-800 bg-slate-950/60 opacity-80 hover:border-amber-500/40"
                          : "border-slate-800 bg-slate-950/80 hover:border-indigo-400/70 hover:bg-slate-800/80"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xl">
                          {game.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-white group-hover:text-indigo-300">
                              {game.name}
                            </span>
                            {game.educationalMode === "energy_loop" && (
                              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                ⚡ Energy
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-slate-400">
                            {game.tagline}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {isLocked ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                            <Lock className="h-3 w-3" />
                            {game.requiresCardDecks} Decks
                          </span>
                        ) : (
                          <span className="hidden items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] font-bold text-amber-300 sm:inline-flex">
                            <Coins className="h-3 w-3" />+{game.winBonusPoints}
                          </span>
                        )}
                        <ArrowRight className="h-4 w-4 text-indigo-400 transition group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  );
}
