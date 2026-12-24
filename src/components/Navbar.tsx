"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Coins,
  Gamepad2,
  GraduationCap,
  LogIn,
  LogOut,
  Settings,
  ShoppingBag,
} from "lucide-react";
import { useArcade } from "@/context/ArcadeContext";

export function Navbar() {
  const pathname = usePathname();
  const { user, activeDeck, openAuthModal, signOut, openSettings, settings } =
    useArcade();

  const navLinkClass = (href: string) =>
    `flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${
      pathname === href
        ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20"
        : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-5">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30 transition group-hover:scale-105">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-white">
                Entous Arcade
              </div>
              <div className="text-[11px] font-medium text-indigo-300">
                ELA &amp; Social Studies
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link href="/" className={navLinkClass("/")}>
              <Gamepad2 className="h-4 w-4" />
              Games
            </Link>
            <Link href="/shop" className={navLinkClass("/shop")}>
              <ShoppingBag className="h-4 w-4" />
              Checkout Station
            </Link>
            {user?.role === "teacher" && (
              <Link href="/teacher" className={navLinkClass("/teacher")}>
                <GraduationCap className="h-4 w-4" />
                Teacher Studio
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Active Practice Deck Indicator */}
          <Link
            href="/"
            title={`Active Practice Deck: ${activeDeck.title}`}
            className="hidden items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/60 lg:flex"
          >
            <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
            <span className="max-w-[160px] truncate">{activeDeck.title}</span>
            <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300">
              {activeDeck.code}
            </span>
          </Link>

          {user ? (
            <>
              {/* Tryck Points Pill */}
              <Link
                href="/shop"
                className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-sm font-bold text-amber-300 transition hover:bg-amber-500/20"
              >
                <Coins className="h-4 w-4 text-amber-400" />
                <span>{user.tryckPoints}</span>
                <span className="hidden text-xs font-semibold text-amber-200/80 sm:inline">
                  Tryck Pts
                </span>
              </Link>

              <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-1.5">
                <span className="text-xs font-bold text-white">
                  {user.displayName}
                </span>
                {user.role === "teacher" && (
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                    Teacher
                  </span>
                )}
                <button
                  type="button"
                  onClick={signOut}
                  title="Sign out"
                  aria-label="Sign out"
                  className="text-slate-400 transition hover:text-rose-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:bg-indigo-500"
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </button>
          )}

          {/* Always-visible Settings button in the top right */}
          <button
            type="button"
            onClick={openSettings}
            title="Settings (Music, Read Out Loud, Translate)"
            aria-label="Open Settings"
            className="relative flex items-center gap-1.5 rounded-xl border border-slate-700/90 bg-slate-900 px-3 py-2 text-sm font-bold text-slate-200 transition hover:border-indigo-400 hover:bg-slate-800 hover:text-white"
          >
            <Settings className="h-4 w-4 text-indigo-300" />
            <span className="hidden sm:inline">Settings</span>
            {(settings.readAloud || settings.translateLanguage !== "en") && (
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <nav className="flex items-center justify-around border-t border-slate-800/80 px-2 py-1.5 md:hidden">
        <Link href="/" className={navLinkClass("/")}>
          <Gamepad2 className="h-4 w-4" />
          Games
        </Link>
        <Link href="/shop" className={navLinkClass("/shop")}>
          <ShoppingBag className="h-4 w-4" />
          Shop
        </Link>
        {user?.role === "teacher" && (
          <Link href="/teacher" className={navLinkClass("/teacher")}>
            <GraduationCap className="h-4 w-4" />
            Teacher
          </Link>
        )}
      </nav>
    </header>
  );
}
