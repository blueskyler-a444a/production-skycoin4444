import { useCallback, useEffect, useState } from "react";
import {
  celebrate,
  isSoundEnabled,
  playCelebrationSound,
  prefersReducedMotion,
  setSoundEnabled,
  subscribeSoundEnabled,
  type CelebrationKind,
} from "@/lib/celebrationFx";

export function useCelebrationFx() {
  const [soundEnabled, setEnabledState] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setEnabledState(isSoundEnabled());
    setReducedMotion(prefersReducedMotion());
    const unsubscribe = subscribeSoundEnabled(() => setEnabledState(isSoundEnabled()));
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => setReducedMotion(media.matches);
    media.addEventListener("change", onMotion);
    return () => {
      unsubscribe();
      media.removeEventListener("change", onMotion);
    };
  }, []);

  const enableSound = useCallback((enabled: boolean) => {
    setSoundEnabled(enabled);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled(!isSoundEnabled());
  }, []);

  const play = useCallback((kind: CelebrationKind, root?: HTMLElement | null) => {
    celebrate(kind, root);
  }, []);

  return {
    soundEnabled,
    muted: !soundEnabled,
    reducedMotion,
    setSoundEnabled: enableSound,
    toggleSound,
    celebrate: play,
    playSound: playCelebrationSound,
  };
}
