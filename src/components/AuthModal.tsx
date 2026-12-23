"use client";

import React, { useEffect, useRef, useState } from "react";
import { GraduationCap, Sparkles, User, X } from "lucide-react";
import { useArcade } from "@/context/ArcadeContext";
import { UserRole } from "@/types";

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, signIn } = useArcade();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [role, setRole] = useState<UserRole>("student");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isAuthModalOpen) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [isAuthModalOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim() || (role === "teacher" ? "mrentous" : "");
    if (!cleanUser) return;
    const cleanDisplay =
      displayName.trim() ||
      (role === "teacher" ? "Mr. Entous" : cleanUser);
    signIn(cleanUser, cleanDisplay, role);
    setUsername("");
    setDisplayName("");
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="auth-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        closeAuthModal();
      }}
      className="w-full"
    >
      <div className="rounded-2xl border border-indigo-500/40 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 id="auth-dialog-title" className="text-xl font-bold text-white">
                Sign In to Entous Arcade
              </h1>
              <p className="text-xs text-slate-400">
                Save your Tryck Points, Practices, and Checkout Station unlocks.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in dialog"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-950/70 p-1">
          <button
            type="button"
            onClick={() => setRole("student")}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
              role === "student"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <User className="h-4 w-4" />
            Student
          </button>
          <button
            type="button"
            onClick={() => {
              setRole("teacher");
              if (!username) setUsername("mrentous");
              if (!displayName) setDisplayName("Mr. Entous");
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
              role === "teacher"
                ? "bg-amber-500 text-slate-950 shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <GraduationCap className="h-4 w-4" />
            Teacher
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="auth-username"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Username / School Handle
            </label>
            <input
              id="auth-username"
              type="text"
              required
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={role === "teacher" ? "mrentous" : "e.g. alex_6b"}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label
              htmlFor="auth-display"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Display Name
            </label>
            <input
              id="auth-display"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={role === "teacher" ? "Mr. Entous" : "e.g. Alex"}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110"
          >
            {role === "teacher"
              ? "Enter Teacher Studio & Arcade"
              : "Start Playing (+100 Starter Tryck Points)"}
          </button>
        </form>
      </div>
    </dialog>
  );
}
