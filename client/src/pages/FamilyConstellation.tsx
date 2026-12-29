import { useEffect, useState } from "react";
import { DEFAULT_EASTER_EGGS, EASTER_EGG_KEYS, paletteLabelForEgg, type EasterEggKey } from "@shared/sprint80";
import { listFoundEasterEggs, subscribeFoundEasterEggs } from "@/lib/easterEggFound";
import { notifyEasterOpen } from "@/components/EasterEggHost";

const STAR_LAYOUT: Record<EasterEggKey, { left: string; top: string }> = {
  kids: { left: "50%", top: "18%" },
  summer: { left: "22%", top: "42%" },
  alexis: { left: "50%", top: "58%" },
  luna: { left: "78%", top: "42%" },
  kaylee: { left: "50%", top: "82%" },
};

export default function FamilyConstellation() {
  const [found, setFound] = useState<EasterEggKey[]>(() => listFoundEasterEggs());

  useEffect(() => subscribeFoundEasterEggs(() => setFound(listFoundEasterEggs())), []);

  return (
    <div className="mx-auto min-h-[80dvh] w-full max-w-lg px-4 py-8 pb-44" data-testid="family-constellation">
      <p className="font-mono text-[10px] tracking-[0.28em] text-[#00ff9d]">SECRET SKY</p>
      <h1 className="mt-2 text-3xl font-black text-white">Family Constellation</h1>
      <p className="mt-2 text-sm leading-6 text-zinc-300">
        Each keepsake you find lights a star. This page stays out of the menu and search engines.
      </p>
      <div className="relative mt-6 h-[420px] overflow-hidden rounded-3xl border border-white/10 bg-[#05070d]">
        {EASTER_EGG_KEYS.map((key) => {
          const lit = found.includes(key);
          const egg = DEFAULT_EASTER_EGGS[key];
          return (
            <button
              key={key}
              type="button"
              data-testid={`constellation-star-${key}`}
              aria-label={lit ? paletteLabelForEgg(key) : "Unlit family star"}
              onClick={() => {
                if (lit) notifyEasterOpen(key);
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-3"
              style={{ left: STAR_LAYOUT[key].left, top: STAR_LAYOUT[key].top }}
            >
              <span
                className={`block h-4 w-4 rounded-full ${lit ? "shadow-[0_0_18px_rgba(251,191,36,0.9)]" : "opacity-30"}`}
                style={{ background: lit ? egg.colorPrimary : "#334155" }}
              />
              <span className="mt-2 block text-[10px] text-zinc-400">{lit ? egg.kidsNames : "·"}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-zinc-500">{found.length} of {EASTER_EGG_KEYS.length} stars lit.</p>
    </div>
  );
}
