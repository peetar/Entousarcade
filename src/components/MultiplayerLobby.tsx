"use client";

import React, { useState } from "react";
import { Copy, Check, Globe, Users, Wifi, WifiOff } from "lucide-react";
import { createRoomCode } from "@/lib/multiplayer";
import { isSupabaseConfigured } from "@/lib/supabase";

interface MultiplayerLobbyProps {
  gameName: string;
  roomCode: string | null;
  status: "idle" | "connecting" | "connected" | "error";
  peerName: string | null;
  onJoinOrCreate: (code: string, isHost: boolean) => void;
  onLeave: () => void;
}

export function MultiplayerLobby({
  gameName,
  roomCode,
  status,
  peerName,
  onJoinOrCreate,
  onLeave,
}: MultiplayerLobbyProps) {
  const [inputCode, setInputCode] = useState("");
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
        <div className="flex items-center gap-2 font-bold text-amber-300">
          <WifiOff className="h-4 w-4" />
          Online Multiplayer Needs Supabase Keys
        </div>
        <p className="mt-1 text-xs text-amber-200/80">
          Add <code className="rounded bg-slate-950 px-1 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="rounded bg-slate-950 px-1 py-0.5">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in
          Vercel (or <code className="rounded bg-slate-950 px-1 py-0.5">.env.local</code>) to enable
          live 4-letter Room Codes across devices. You can still play <strong>vs. AI</strong> and{" "}
          <strong>Pass-and-Play</strong> right now!
        </p>
      </div>
    );
  }

  if (roomCode) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm">
        <div className="flex items-center gap-3">
          <Wifi className="h-4 w-4 text-emerald-400" />
          <div>
            <div className="flex items-center gap-2 font-bold text-white">
              <span>Room Code:</span>
              <span className="rounded-lg bg-slate-950 px-2.5 py-0.5 font-mono text-base tracking-widest text-emerald-300">
                {roomCode}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:text-white"
                title="Copy Room Code"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <div className="text-xs text-emerald-200/80">
              {status === "connecting"
                ? "Connecting to room..."
                : peerName
                  ? `Connected with ${peerName}!`
                  : "Waiting for a classmate to enter this code..."}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onLeave}
          className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
        >
          Leave Room
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-indigo-500/30 bg-slate-900/80 p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
        <Globe className="h-4 w-4 text-indigo-400" />
        Online Room for {gameName}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onJoinOrCreate(createRoomCode(), true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-500"
        >
          <Users className="h-4 w-4" />
          Host New Room
        </button>
        <span className="text-xs text-slate-500">or</span>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (inputCode.trim().length >= 3) {
              onJoinOrCreate(inputCode.trim().toUpperCase(), false);
            }
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            maxLength={6}
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value.toUpperCase())}
            placeholder="ROOM CODE"
            className="w-32 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs uppercase tracking-widest text-white outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            className="rounded-xl border border-indigo-500/50 bg-indigo-500/20 px-3.5 py-2 text-xs font-bold text-indigo-200 hover:bg-indigo-500/30"
          >
            Join
          </button>
        </form>
      </div>
    </div>
  );
}
