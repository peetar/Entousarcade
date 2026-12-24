"use client";

import React, { useState } from "react";
import {
  Check,
  Coins,
  Gift,
  HeartHandshake,
  Layers,
  Lock,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { useArcade } from "@/context/ArcadeContext";
import { COSMETICS_CATALOG, EXPANSIONS_CATALOG } from "@/data/cosmetics";
import { CosmeticCategory } from "@/types";

const CATEGORIES: { id: CosmeticCategory | "all" | "expansions"; label: string }[] = [
  { id: "all", label: "All Items" },
  { id: "expansions", label: "Expansions & Extra Decks" },
  { id: "cards", label: "Card Themes" },
  { id: "backgammon", label: "Backgammon Checkers" },
  { id: "chess", label: "Chess Boards" },
];

export default function CheckoutStationPage() {
  const {
    user,
    buyCosmetic,
    equipCosmetic,
    buyExpansion,
    hasExpansion,
    myTeacher,
    myTeachers,
    donateToTeacher,
    openAuthModal,
  } = useArcade();

  const [selectedTeacherUser, setSelectedTeacherUser] = useState<string>("");
  const activeDonateTeacher =
    myTeachers.find((t) => t.username === selectedTeacherUser) ||
    myTeachers[0] ||
    myTeacher;

  const teacherDisplayName = activeDonateTeacher
    ? `${activeDonateTeacher.firstName} ${activeDonateTeacher.lastName}`.trim() ||
      activeDonateTeacher.codename
    : null;

  const [filter, setFilter] = useState<CosmeticCategory | "all" | "expansions">(
    "all"
  );
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const showToast = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 3500);
  };

  const handleCosmeticAction = (itemId: string, unlocked: boolean) => {
    if (!user) {
      openAuthModal();
      return;
    }
    if (unlocked) {
      equipCosmetic(itemId);
      showToast(true, "Cosmetic equipped! Jump into a game to see it.");
    } else {
      const res = buyCosmetic(itemId);
      showToast(res.ok, res.message);
    }
  };

  const handleBuyExpansion = (expId: string) => {
    const res = buyExpansion(expId);
    showToast(res.ok, res.message);
  };

  const showExpansions = filter === "all" || filter === "expansions";
  const cosmeticItems =
    filter === "expansions"
      ? []
      : filter === "all"
        ? COSMETICS_CATALOG
        : COSMETICS_CATALOG.filter((c) => c.category === filter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-500/30 bg-gradient-to-r from-amber-950/60 via-slate-900 to-slate-950 p-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <ShoppingBag className="h-4 w-4" />
            Entous Arcade Rewards &amp; Expansions
          </div>
          <h1 className="text-2xl font-black text-white sm:text-3xl">
            Checkout Station
          </h1>
          <p className="text-sm text-slate-300">
            Unlock UNO Flip &amp; No Mercy, buy Extra Card Decks to unlock
            Canasta &amp; Tic, grab Web-Slinger Cards or Orange &amp; Yellow
            Checkers, or donate Tryck Points to Mr. Entous!
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <div className="rounded-2xl border border-amber-500/40 bg-slate-950/90 px-5 py-3 text-right">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Your Balance • {user.cardDecksOwned} Card Deck
                {user.cardDecksOwned > 1 ? "s" : ""}
              </div>
              <div className="flex items-center justify-end gap-2 text-2xl font-black text-amber-300">
                <Coins className="h-6 w-6 text-amber-400" />
                {user.tryckPoints}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-amber-400"
            >
              Sign In to Spend Tryck Points
            </button>
          )}
        </div>
      </div>

      {/* Direct Teacher Donation Box */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/25 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-white">
              {teacherDisplayName
                ? `Donate Tryck Points to ${teacherDisplayName}`
                : "Donate Tryck Points to Your Teacher"}
            </h2>
            <p className="text-xs text-slate-300">
              {teacherDisplayName
                ? `Points go straight into ${teacherDisplayName}'s account (${activeDonateTeacher?.tryckPoints ?? 0} Tryck Pts) so they can unlock class decks & expansions!`
                : "Join your teacher's class using their Classroom Code on the Hub so donations go straight to their account."}
            </p>
          </div>
        </div>
        {user?.role !== "teacher" && (
          <div className="flex flex-wrap items-center gap-2">
            {myTeachers.length > 1 && (
              <select
                aria-label="Choose teacher to donate to"
                value={activeDonateTeacher?.username || ""}
                onChange={(e) => setSelectedTeacherUser(e.target.value)}
                className="rounded-xl border border-emerald-500/40 bg-slate-950 px-3 py-2 text-xs font-bold text-emerald-200"
              >
                {myTeachers.map((t) => (
                  <option key={t.username} value={t.username}>
                    {`${t.firstName} ${t.lastName}`.trim() || t.codename}
                  </option>
                ))}
              </select>
            )}
            {[25, 50, 100].map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={!activeDonateTeacher}
                onClick={() => {
                  const res = donateToTeacher(amt, activeDonateTeacher?.username);
                  showToast(res.ok, res.message);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-extrabold text-emerald-200 hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Gift className="h-3.5 w-3.5" />
                Donate {amt}
              </button>
            ))}
          </div>
        )}
      </div>

      {toast && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-bold ${
            toast.ok
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/15 text-rose-200"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setFilter(cat.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              filter === cat.id
                ? "bg-indigo-600 text-white shadow"
                : "border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Expansions & Extra Decks Section */}
      {showExpansions && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-white">
            <Layers className="h-5 w-5 text-indigo-400" />
            Game Expansions &amp; Extra Card Decks
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {EXPANSIONS_CATALOG.map((exp) => {
              const owned = !exp.stackable && hasExpansion(exp.id);
              const canAfford = (user?.tryckPoints ?? 0) >= exp.price;
              return (
                <div
                  key={exp.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 ${
                    owned
                      ? "border-emerald-400/60 bg-emerald-950/20"
                      : "border-indigo-500/30 bg-slate-900/80"
                  }`}
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-2xl">
                        {exp.icon}
                      </span>
                      {exp.badge && (
                        <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-bold text-indigo-300">
                          {exp.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-extrabold text-white">
                      {exp.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {exp.description}
                    </p>
                    {exp.stackable && user && (
                      <p className="mt-2 text-xs font-bold text-emerald-300">
                        Currently owned: {user.cardDecksOwned} deck
                        {user.cardDecksOwned > 1 ? "s" : ""} (Max{" "}
                        {user.cardDecksOwned * 2 + 2} players in Go Fish / Tic)
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                    <span className="inline-flex items-center gap-1 text-sm font-black text-amber-300">
                      <Coins className="h-4 w-4 text-amber-400" />
                      {exp.price}
                    </span>
                    {owned ? (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 px-3 py-1.5 text-xs font-extrabold text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        Owned
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleBuyExpansion(exp.id)}
                        className={`inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                          canAfford
                            ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                            : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        }`}
                      >
                        {!canAfford && <Lock className="h-3.5 w-3.5" />}
                        {exp.stackable ? "Buy +1 Deck" : "Unlock"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Cosmetics Grid */}
      {cosmeticItems.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-white">
            Custom Cards, Checkers &amp; Boards
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cosmeticItems.map((item) => {
              const unlocked =
                item.price === 0 ||
                Boolean(user?.unlockedCosmetics.includes(item.id));
              const equipped = user?.equipped?.[item.category] === item.id;
              const canAfford = (user?.tryckPoints ?? 0) >= item.price;

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                    equipped
                      ? "border-emerald-400/70 bg-emerald-950/20"
                      : "border-slate-800 bg-slate-900/80"
                  }`}
                >
                  <div>
                    <div className="mb-4 flex h-28 items-center justify-center gap-3 rounded-xl border border-slate-800 bg-slate-950/90 p-3">
                      {item.category === "cards" && (
                        <div
                          className="flex h-20 w-14 items-center justify-center rounded-lg border-2 text-2xl shadow-lg"
                          style={{
                            background: item.tokens.backBg,
                            borderColor: item.tokens.backBorder,
                          }}
                        >
                          {item.tokens.emblem}
                        </div>
                      )}
                      {item.category === "backgammon" && (
                        <div className="flex items-center gap-4">
                          <div
                            className="h-12 w-12 rounded-full border-4 shadow-lg"
                            style={{
                              background: item.tokens.p1Fill,
                              borderColor: item.tokens.p1Border,
                            }}
                          />
                          <div
                            className="h-12 w-12 rounded-full border-4 shadow-lg"
                            style={{
                              background: item.tokens.p2Fill,
                              borderColor: item.tokens.p2Border,
                            }}
                          />
                        </div>
                      )}
                      {item.category === "chess" && (
                        <div
                          className="grid h-16 w-16 grid-cols-2 overflow-hidden rounded-lg border-2 shadow-lg"
                          style={{ borderColor: item.tokens.border }}
                        >
                          <div style={{ background: item.tokens.lightSq }} />
                          <div style={{ background: item.tokens.darkSq }} />
                          <div style={{ background: item.tokens.darkSq }} />
                          <div style={{ background: item.tokens.lightSq }} />
                        </div>
                      )}
                    </div>

                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-300">
                        {item.category}
                      </span>
                      {item.badge && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                          <Sparkles className="h-3 w-3" />
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-white">
                      {item.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                    <div className="flex items-center gap-1 text-sm font-black text-amber-300">
                      {item.price === 0 ? (
                        <span className="text-emerald-400">FREE</span>
                      ) : (
                        <>
                          <Coins className="h-4 w-4 text-amber-400" />
                          {item.price}
                        </>
                      )}
                    </div>

                    {equipped ? (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-extrabold text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        Equipped
                      </span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => handleCosmeticAction(item.id, true)}
                        className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-indigo-500"
                      >
                        Equip
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleCosmeticAction(item.id, false)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                          canAfford
                            ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                            : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        }`}
                      >
                        {!canAfford && <Lock className="h-3.5 w-3.5" />}
                        Buy
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
