import { useEffect, useRef, useState } from "react";
import { matchEasterEggTrigger, type EasterEggKey } from "@shared/sprint80";
import { voiceActionBus } from "@/lib/voiceActionBus";
import { EasterEggModal } from "@/components/EasterEggModal";

const LOGO_WINDOW_MS = 3000;
const STAR_WINDOW_MS = 3000;

export function EasterEggHost() {
  const [eggKey, setEggKey] = useState<EasterEggKey | null>(null);
  const logoTaps = useRef<number[]>([]);
  const starTaps = useRef<number[]>([]);

  useEffect(() => {
    const open = (key: EasterEggKey) => setEggKey(key);
    const onLogo = () => {
      const now = Date.now();
      logoTaps.current = [...logoTaps.current.filter((stamp) => now - stamp < LOGO_WINDOW_MS), now];
      if (logoTaps.current.length >= 4) {
        logoTaps.current = [];
        open("kids");
      }
    };
    const onStar = () => {
      const now = Date.now();
      starTaps.current = [...starTaps.current.filter((stamp) => now - stamp < STAR_WINDOW_MS), now];
      if (starTaps.current.length >= 4) {
        starTaps.current = [];
        open("kaylee");
      }
    };
    const onSearch = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail ?? "";
      const matched = matchEasterEggTrigger(detail);
      if (matched) open(matched);
    };
    window.addEventListener("sky:easter-logo", onLogo);
    window.addEventListener("sky:easter-star", onStar);
    window.addEventListener("sky:easter-search", onSearch as EventListener);
    const offVoice = voiceActionBus.on("easter:open", ({ eggKey: key }) => open(key));
    return () => {
      window.removeEventListener("sky:easter-logo", onLogo);
      window.removeEventListener("sky:easter-star", onStar);
      window.removeEventListener("sky:easter-search", onSearch as EventListener);
      offVoice();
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
