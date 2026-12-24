"use client";

import React, { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

interface EduAd {
  tag: "ELA" | "Social Studies" | "D&D Club";
  icon: string;
  headline: string;
  body: string;
  tip: string;
  gradient: string;
}

const EDU_ADS: EduAd[] = [
  {
    tag: "Social Studies",
    icon: "⚖️",
    headline: "Hammurabi's Code!",
    body: "282 laws carved in stone! Need order in Babylon? Remember: written laws applied to everyone (even if penalties depended on social class!).",
    tip: "Babylon • ~1754 BCE",
    gradient: "from-amber-950/90 via-slate-900 to-slate-950 border-amber-500/40",
  },
  {
    tag: "ELA",
    icon: "✍️",
    headline: "How to Write a Killer Essay!",
    body: "Use C-E-R in every body paragraph: Claim (your point), Evidence (exact quote from the text), and Reasoning (explain HOW it proves your claim!).",
    tip: "Pro Tip: Always cite quotes!",
    gradient: "from-indigo-950/90 via-slate-900 to-slate-950 border-indigo-500/40",
  },
  {
    tag: "Social Studies",
    icon: "🏺",
    headline: "Nile River Silt — 100% Organic!",
    body: "Annual floods leave behind dark, fertile 'Black Land' soil. No wonder Ancient Egypt thrived for 3,000 years!",
    tip: "Gift of the Nile • Egypt",
    gradient: "from-emerald-950/90 via-slate-900 to-slate-950 border-emerald-500/40",
  },
  {
    tag: "ELA",
    icon: "🎭",
    headline: "Simile vs. Metaphor Sale!",
    body: "Simile uses LIKE or AS ('fast as a cheetah'). Metaphor says one thing IS another ('the classroom was a beehive').",
    tip: "Figurative Language 101",
    gradient: "from-fuchsia-950/90 via-slate-900 to-slate-950 border-fuchsia-500/40",
  },
  {
    tag: "Social Studies",
    icon: "🐪",
    headline: "Silk Road Express Delivery!",
    body: "Trading silk, paper, spices & ideas from Han China all the way to the Roman Empire! Cultural diffusion included FREE.",
    tip: "Ancient China ↔ Rome",
    gradient: "from-rose-950/90 via-slate-900 to-slate-950 border-rose-500/40",
  },
  {
    tag: "ELA",
    icon: "🏛️",
    headline: "Greek & Latin Roots Boost!",
    body: "CHRON = Time • SCRIB = Write • BENE = Good • OMNI = All. Unlock 100+ vocabulary words instantly!",
    tip: "6th Grade ELA Power-Up",
    gradient: "from-sky-950/90 via-slate-900 to-slate-950 border-sky-500/40",
  },
  {
    tag: "D&D Club",
    icon: "🎲",
    headline: "Roll for Initiative!",
    body: "Sponsored by Mr. Entous's D&D Club! Answer your ELA & Social Studies questions right for a Natural 20 streak!",
    tip: "Nat 20 = +Tryck Points!",
    gradient: "from-violet-950/90 via-slate-900 to-slate-950 border-violet-500/40",
  },
];

export function EduSideAds({ side }: { side: "left" | "right" }) {
  const [idx, setIdx] = useState(side === "left" ? 0 : 1);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 2) % EDU_ADS.length);
    }, 14000);
    return () => window.clearInterval(timer);
  }, []);

  const ad = EDU_ADS[idx % EDU_ADS.length];

  return (
    <aside
      aria-label="Educational study poster"
      className="hidden 2xl:block w-52 shrink-0"
    >
      <div
        className={`sticky top-24 space-y-2.5 rounded-2xl border bg-gradient-to-b p-4 shadow-xl transition-all ${ad.gradient}`}
      >
        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-amber-300">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            {ad.tag} Ad
          </span>
          <button
            type="button"
            onClick={() => setIdx((i) => (i + 1) % EDU_ADS.length)}
            className="text-slate-400 hover:text-white"
            title="Next study ad"
          >
            Next →
          </button>
        </div>
        <div className="text-3xl">{ad.icon}</div>
        <h3 className="text-sm font-black leading-snug text-white">
          {ad.headline}
        </h3>
        <p className="text-xs leading-relaxed text-slate-300">{ad.body}</p>
        <div className="rounded-lg bg-slate-950/70 px-2.5 py-1.5 text-[10px] font-bold text-indigo-300">
          {ad.tip}
        </div>
      </div>
    </aside>
  );
}
