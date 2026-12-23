import { useEffect, useRef, useState } from "react";
import { useVoiceAccessibility } from "@/contexts/VoiceAccessibilityContext";

const TARGET_SELECTOR = [
  "[data-hawking-target]",
  "nav a[href]",
  "nav button",
  "[data-testid='mobile-bottom-nav'] a",
  "[data-testid='dating-spoil-controls'] button",
  "[data-testid='charity-wager-controls'] button",
  "[data-testid='charity-arcade-controls'] button",
  "[data-testid='charity-arcade'] button",
  "[data-testid='viral-share-card'] button",
  "[data-testid='private-inbox'] button",
].join(",");

function collectTargets(): HTMLElement[] {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(TARGET_SELECTOR));
  return nodes.filter((node) => {
    const style = window.getComputedStyle(node);
    return style.display !== "none" && style.visibility !== "hidden" && node.offsetParent !== null;
  });
}

export function HawkingSwitchScanner() {
  const a11y = useVoiceAccessibility();
  const [index, setIndex] = useState(0);
  const targetsRef = useRef<HTMLElement[]>([]);

  useEffect(() => {
    document.querySelectorAll(".hawking-scan-active").forEach((node) => node.classList.remove("hawking-scan-active"));
    if (!a11y.switchScan) return;

    const refresh = () => {
      targetsRef.current = collectTargets();
      setIndex((current) => (targetsRef.current.length === 0 ? 0 : current % targetsRef.current.length));
    };
    refresh();
    const scan = window.setInterval(() => {
      refresh();
      setIndex((current) => {
        const next = targetsRef.current.length === 0 ? 0 : (current + 1) % targetsRef.current.length;
        return next;
      });
    }, a11y.scanIntervalMs);

    return () => window.clearInterval(scan);
  }, [a11y.switchScan, a11y.scanIntervalMs]);

  useEffect(() => {
    document.querySelectorAll(".hawking-scan-active").forEach((node) => node.classList.remove("hawking-scan-active"));
    if (!a11y.switchScan) return;
    const target = targetsRef.current[index];
    if (!target) return;
    target.classList.add("hawking-scan-active");
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [a11y.switchScan, index]);

  useEffect(() => {
    if (!a11y.switchScan) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== " " && event.key !== "Enter") return;
      const target = targetsRef.current[index];
      if (!target) return;
      event.preventDefault();
      target.click();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [a11y.switchScan, index]);

  if (!a11y.switchScan) return null;
  return (
    <div className="pointer-events-none fixed left-2 top-16 z-[48] rounded-md border border-amber-300/50 bg-black/80 px-2 py-1 font-mono text-[10px] text-amber-200" data-testid="hawking-scan-hud">
      Hawking scan · Space/Enter to select
    </div>
  );
}
