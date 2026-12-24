"use client";

import React, { useEffect, useRef, useState } from "react";
import { GraduationCap, KeyRound, Sparkles, UserPlus, X } from "lucide-react";
import { useArcade } from "@/context/ArcadeContext";

export function AuthModal() {
  const {
    isAuthModalOpen,
    closeAuthModal,
    registerAccount,
    loginWithCodename,
  } = useArcade();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [teacherMode, setTeacherMode] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [codename, setCodename] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isAuthModalOpen) {
      setErrorMsg(null);
      setTeacherMode(false);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isAuthModalOpen]);

  // Secret Teacher Login shortcut: Cmd+H (Mac) or Ctrl+H (Windows/Chromebook) while login panel is open!
  useEffect(() => {
    if (!isAuthModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "h") {
        e.preventDefault();
        e.stopPropagation();
        setTeacherMode((prev) => !prev);
        setErrorMsg(null);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [isAuthModalOpen]);

  const resetFields = () => {
    setFirstName("");
    setLastName("");
    setCodename("");
    setPassword("");
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        const res = await loginWithCodename(codename, password);
        if (!res.ok) {
          setErrorMsg(res.message);
        } else {
          resetFields();
        }
        return;
      }

      const res = await registerAccount({
        firstName,
        lastName,
        codename,
        password,
        role: teacherMode ? "teacher" : "student",
      });
      if (!res.ok) {
        setErrorMsg(res.message);
      } else {
        resetFields();
      }
    } finally {
      setSubmitting(false);
    }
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
      <div
        className={`rounded-2xl border p-6 shadow-2xl transition ${
          teacherMode
            ? "border-amber-400/70 bg-slate-900"
            : "border-indigo-500/40 bg-slate-900"
        }`}
      >
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                teacherMode
                  ? "bg-amber-500/20 text-amber-300"
                  : "bg-indigo-500/20 text-indigo-300"
              }`}
            >
              {teacherMode ? (
                <GraduationCap className="h-5 w-5" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
            </div>
            <div>
              <h1 id="auth-dialog-title" className="text-xl font-bold text-white">
                {teacherMode
                  ? "Teacher Portal • Entous Arcade"
                  : "Entous Arcade Account"}
              </h1>
              <p className="text-xs text-slate-400">
                {teacherMode
                  ? "Teacher mode active — sign in or create your teacher account for a Classroom Code."
                  : "Log in with your Codename or create a new student account."}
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

        {teacherMode && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200">
            <span className="flex items-center gap-1.5">
              <GraduationCap className="h-4 w-4 text-amber-300" />
              Teacher Mode Unlocked (Cmd/Ctrl+H)
            </span>
            <button
              type="button"
              onClick={() => setTeacherMode(false)}
              className="text-[11px] underline hover:text-white"
            >
              Back to Student
            </button>
          </div>
        )}

        {/* Log In vs Create Account Tabs */}
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-950/70 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setErrorMsg(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
              mode === "login"
                ? teacherMode
                  ? "bg-amber-500 text-slate-950 shadow"
                  : "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setErrorMsg(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
              mode === "signup"
                ? teacherMode
                  ? "bg-amber-500 text-slate-950 shadow"
                  : "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <UserPlus className="h-4 w-4" />
            Create Account
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-bold text-rose-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "signup" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="auth-first"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-300"
                >
                  First Name *
                </label>
                <input
                  id="auth-first"
                  type="text"
                  required
                  autoFocus
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder={teacherMode ? "Mr." : "e.g. Alex"}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label
                  htmlFor="auth-last"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-300"
                >
                  Last Name *
                </label>
                <input
                  id="auth-last"
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder={teacherMode ? "Entous" : "e.g. Rivera"}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="auth-codename"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Codename * {mode === "signup" ? "(Must be unique)" : ""}
            </label>
            <input
              id="auth-codename"
              type="text"
              required
              autoFocus={mode === "login"}
              value={codename}
              onChange={(e) => setCodename(e.target.value)}
              placeholder={
                teacherMode ? "e.g. MrEntous" : "e.g. ShadowFox42"
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Password *
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={3}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full rounded-xl py-3 text-sm font-extrabold shadow-lg transition hover:brightness-110 disabled:opacity-60 ${
              teacherMode
                ? "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950"
                : "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-indigo-500/25"
            }`}
          >
            {submitting
              ? "Checking..."
              : mode === "login"
                ? teacherMode
                  ? "Log In as Teacher"
                  : "Log In with Codename"
                : teacherMode
                  ? "Create Teacher Account & Get Classroom Code"
                  : "Create Student Account (+100 Starter Tryck Points)"}
          </button>
        </form>
      </div>
    </dialog>
  );
}
