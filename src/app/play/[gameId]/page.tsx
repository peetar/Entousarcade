"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { useArcade } from "@/context/ArcadeContext";
import { getGameById } from "@/games/registry";
import { ScrollboundGame } from "@/games/scrollbound/ScrollboundGame";
import { GoFishGame } from "@/games/gofish/GoFishGame";
import { ChessGame } from "@/games/chess/ChessGame";
import { HeartsGame } from "@/games/hearts/HeartsGame";
import { BackgammonGame } from "@/games/backgammon/BackgammonGame";
import { MinesweeperGame } from "@/games/minesweeper/MinesweeperGame";
import { SnakeGame } from "@/games/snake/SnakeGame";
import { TopDownArenaGame } from "@/games/arena/TopDownArenaGame";
import { Connect4Game } from "@/games/connect4/Connect4Game";
import { BattleshipGame } from "@/games/battleship/BattleshipGame";
import { Game2048 } from "@/games/game2048/Game2048";
import { UnoGame } from "@/games/uno/UnoGame";
import { SetGame } from "@/games/setgame/SetGame";
import { ExplodingKittensGame } from "@/games/explodingkittens/ExplodingKittensGame";
import { CanastaGame } from "@/games/canasta/CanastaGame";
import { TicGame } from "@/games/tic/TicGame";
import { LandlordGame } from "@/games/landlord/LandlordGame";

export default function PlayGamePage() {
  const params = useParams<{ gameId: string }>();
  const gameId = params?.gameId || "";
  const game = getGameById(gameId);
  const { user, activeClassRoom } = useArcade();
  const [resetSignal, setResetSignal] = useState(0);

  if (!game) {
    return (
      <div className="rounded-3xl border border-slate-800 bg-slate-900 p-10 text-center">
        <h1 className="text-2xl font-black text-white">Game Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          That game isn&apos;t in the Entous Arcade registry yet.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
        >
          Back to Entous Arcade
        </Link>
      </div>
    );
  }

  // Unlock check for multi-deck games (Canasta / Tic): Teacher or active Teacher Classroom Room always has access!
  const decksOwned = user?.cardDecksOwned ?? 1;
  const inForcedRoom = activeClassRoom?.forcedGameId === game.id;
  const isLocked =
    Boolean(game.requiresCardDecks) &&
    user?.role !== "teacher" &&
    !inForcedRoom &&
    decksOwned < (game.requiresCardDecks || 1);

  if (isLocked) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-amber-500/40 bg-slate-900 p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-2xl font-black text-white">
          {game.name} Requires {game.requiresCardDecks} Decks of Cards!
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Visit the Checkout Station to buy an{" "}
          <strong>Extra Deck of Cards (+1 Deck)</strong> with your Tryck Points
          to unlock Canasta &amp; Tic (or join a Teacher Classroom Room!).
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            href="/shop"
            className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400"
          >
            Go to Checkout Station
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-slate-700 bg-slate-950 px-5 py-2.5 text-sm font-bold text-slate-300"
          >
            Back to Hub
          </Link>
        </div>
      </div>
    );
  }

  return (
    <GameShell game={game} onReset={() => setResetSignal((n) => n + 1)}>
      {(controls) => {
        switch (game.id) {
          case "scrollbound":
            return (
              <ScrollboundGame controls={controls} resetSignal={resetSignal} />
            );
          case "gofish":
            return <GoFishGame controls={controls} resetSignal={resetSignal} />;
          case "chess":
            return <ChessGame controls={controls} resetSignal={resetSignal} />;
          case "hearts":
            return <HeartsGame controls={controls} resetSignal={resetSignal} />;
          case "backgammon":
            return (
              <BackgammonGame controls={controls} resetSignal={resetSignal} />
            );
          case "minesweeper":
            return (
              <MinesweeperGame controls={controls} resetSignal={resetSignal} />
            );
          case "snake":
            return <SnakeGame controls={controls} resetSignal={resetSignal} />;
          case "arena":
            return (
              <TopDownArenaGame controls={controls} resetSignal={resetSignal} />
            );
          case "connect4":
            return (
              <Connect4Game controls={controls} resetSignal={resetSignal} />
            );
          case "battleship":
            return (
              <BattleshipGame controls={controls} resetSignal={resetSignal} />
            );
          case "2048":
            return <Game2048 controls={controls} resetSignal={resetSignal} />;
          case "uno":
            return <UnoGame controls={controls} resetSignal={resetSignal} />;
          case "set":
            return <SetGame controls={controls} resetSignal={resetSignal} />;
          case "exploding-kittens":
            return (
              <ExplodingKittensGame
                controls={controls}
                resetSignal={resetSignal}
              />
            );
          case "canasta":
            return (
              <CanastaGame controls={controls} resetSignal={resetSignal} />
            );
          case "tic":
            return <TicGame controls={controls} resetSignal={resetSignal} />;
          case "landlord":
            return (
              <LandlordGame controls={controls} resetSignal={resetSignal} />
            );
          default:
            return null;
        }
      }}
    </GameShell>
  );
}
