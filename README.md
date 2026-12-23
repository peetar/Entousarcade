# Entous Arcade

An educational web game platform built for **Mr. Entous's 6th Grade ELA & Social Studies classes** (Cupertino Union School District aligned).

## Features
- **Answer-to-Act Turn Gate**: Students answer custom teacher questions before taking turns (plus built-in architecture for Gimkit-style **Energy Mode** for future top-down free-roam games).
- **5 Playable Games**:
  1. **Scrollbound** — 3-card roguelike dungeon crawler inspired by *Forward: Escape the Fold* (with Monsters, Shields, Potions, Weapons, Relic Chests, Bosses, and Online Seed Races).
  2. **Go Fish** — Classic set-collecting card game (vs. AI, Pass-and-Play with privacy curtain, Online).
  3. **Chess** — Full legal rules (`chess.js`), minimax AI, Pass-and-Play, Online 1v1.
  4. **Hearts** — 4-player trick-taking with smart AI bots and Shooting the Moon.
  5. **Backgammon** — Full 24-point board, dice, hitting blots, bar re-entry, bearing off, AI, Pass-and-Play, Online 1v1.
- **Tryck Points & Checkout Station**: Earn Tryck Points for correct answers and game wins; spend them on **Web-Slinger Edition Cards**, **Orange & Yellow Backgammon Checkers**, **Pharaoh's Gold Cards**, and custom **Chess Boards**.
- **Teacher Studio (JSON-First)**: Mr. Entous can upload/paste JSON decks, download a JSON template, configure wrong-answer rules (`skip_turn`, `retry`, `penalty`), or build questions visually.
- **Starter Decks Included**:
  - `YES-000`: **Quick Test (All Yes)** — every option is `"Yes"` and always correct for fast testing.
  - `ELA-601`: 6th Grade ELA (Figurative Language, Greek/Latin Roots, Plot, Theme, POV).
  - `ANC-602`: 6th Grade Social Studies (Ancient Civilizations: Mesopotamia, Egypt, India, China, Greece, Rome).

## Run Locally
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

## Deploy to Vercel + Supabase (Free Tier)
1. Push this repository to GitHub and import it in [Vercel](https://vercel.com).
2. Create a free project at [Supabase](https://supabase.com) and run `supabase/schema.sql` in the SQL Editor.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Project Settings → Environment Variables, then redeploy!
