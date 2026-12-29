import { useEffect, useRef, useState } from "react";
import { matchEasterEggTrigger, type EasterEggKey } from "@shared/sprint80";
import { voiceActionBus } from "@/lib/voiceActionBus";
import { EasterEggModal } from "@/components/EasterEggModal";
import {
  TAP_SETTLE_MS,
  eggFromKonami,
  isDarkModeActive,
  recordTap,
  resolveLogoTapEgg,
  resolveMoonTapEgg,
  resolveStarTapEgg,
} from "@/lib/easterEggTriggers";

export function EasterEggHost() {
  const [eggKey, setEggKey] = useState<EasterEggKey | null>(null);
  const logoTaps = useRef<number[]>([]);
  const starTaps = useRef<number[]>([]);
  const moonTaps = useRef<number[]>([]);
  const typed = useRef("");
  const konami = useRef<string[]>([]);
  const settleTimer = useRef<number | null>(null);

  useEffect(() => {
    const open = (key: EasterEggKey) => setEggKey(key);
    const settle = (resolve: () => EasterEggKey | null) => {
      if (settleTimer.current) window.clearTimeout(settleTimer.current);
      settleTimer.current = window.setTimeout(() => {
        const matched = resolve();
        if (matched) open(matched);
      }, TAP_SETTLE_MS);
    };
    const onLogo = () => {
      logoTaps.current = recordTap(logoTaps.current, Date.now());
      const immediate = resolveLogoTapEgg(logoTaps.current.length);
      if (immediate === "summer") {
        logoTaps.current = [];
        if (settleTimer.current) window.clearTimeout(settleTimer.current);
        open("summer");
        return;
      }
      if (logoTaps.current.length >= 4) {
        settle(() => {
          const key = resolveLogoTapEgg(logoTaps.current.length);
          logoTaps.current = [];
          return key;
        });
      }
    };
    const onStar = () => {
      starTaps.current = recordTap(starTaps.current, Date.now());
      const immediate = resolveStarTapEgg(starTaps.current.length);
      if (immediate === "alexis") {
        starTaps.current = [];
        if (settleTimer.current) window.clearTimeout(settleTimer.current);
        open("alexis");
        return;
      }
      if (starTaps.current.length >= 4) {
        settle(() => {
          const key = resolveStarTapEgg(starTaps.current.length);
          starTaps.current = [];
          return key;
        });
      }
    };
    const onMoon = () => {
      moonTaps.current = recordTap(moonTaps.current, Date.now());
      const matched = resolveMoonTapEgg(moonTaps.current.length, isDarkModeActive());
      if (matched) {
        moonTaps.current = [];
        open(matched);
      }
    };
    const onSearch = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail ?? "";
      const matched = matchEasterEggTrigger(detail);
      if (matched) open(matched);
    };
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<EasterEggKey>).detail;
      if (detail) open(detail);
    };
    const onKey = (event: KeyboardEvent) => {
      konami.current = [...konami.current, event.code].slice(-12);
      const konamiEgg = eggFromKonami(konami.current);
      if (konamiEgg) {
        konami.current = [];
        open(konamiEgg);
        return;
      }
      if (event.key.length === 1 && /[a-z0-9 ]/i.test(event.key)) {
        typed.current = `${typed.current}${event.key}`.slice(-32);
        const typedEgg = matchEasterEggTrigger(typed.current);
        if (typedEgg) {
          typed.current = "";
          open(typedEgg);
        }
      }
    };
    window.addEventListener("sky:easter-logo", onLogo);
    window.addEventListener("sky:easter-star", onStar);
    window.addEventListener("sky:easter-moon", onMoon);
    window.addEventListener("sky:easter-search", onSearch as EventListener);
    window.addEventListener("sky:easter-open", onOpen as EventListener);
    window.addEventListener("keydown", onKey);
    const offVoice = voiceActionBus.on("easter:open", ({ eggKey: key }) => open(key));
    return () => {
      window.removeEventListener("sky:easter-logo", onLogo);
      window.removeEventListener("sky:easter-star", onStar);
      window.removeEventListener("sky:easter-moon", onMoon);
      window.removeEventListener("sky:easter-search", onSearch as EventListener);
      window.removeEventListener("sky:easter-open", onOpen as EventListener);
      window.removeEventListener("keydown", onKey);
      offVoice();
      if (settleTimer.current) window.clearTimeout(settleTimer.current);
    };
  }, []);

  return <EasterEggModal eggKey={eggKey} open={Boolean(eggKey)} onClose={() => setEggKey(null)} />;
}

export function notifyEasterSearch(query: string) {
  window.dispatchEvent(new CustomEvent("sky:easter-search", { detail: query }));
}

export function notifyEasterLogoTap() {
  window.dispatchEvent(new Event("sky:easter-logo"));
}

export function notifyEasterStarTap() {
  window.dispatchEvent(new Event("sky:easter-star"));
}

export function notifyEasterMoonTap() {
  window.dispatchEvent(new Event("sky:easter-moon"));
}

export function notifyEasterOpen(eggKey: EasterEggKey) {
  window.dispatchEvent(new CustomEvent("sky:easter-open", { detail: eggKey }));
}
