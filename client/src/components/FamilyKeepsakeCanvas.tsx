import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/celebrationFx";
import type { EasterEggKey } from "@shared/sprint80";

type Palette = { primary: string; secondary: string; accent: string };

function drawSky(ctx: CanvasRenderingContext2D, w: number, h: number, top: string, bottom: string) {
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

function drawStars(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, color: string, count = 42) {
  for (let i = 0; i < count; i += 1) {
    const x = ((i * 97) % w);
    const y = ((i * 53) % (h * 0.62));
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t / 700 + i));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, i % 5 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.beginPath();
  ctx.ellipse(x, y, 34 * scale, 16 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 22 * scale, y + 2 * scale, 24 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 20 * scale, y + 4 * scale, 20 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, bloom: number, petal: string, center: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(bloom, bloom);
  for (let i = 0; i < 6; i += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.fillStyle = petal;
    ctx.beginPath();
    ctx.ellipse(0, -10, 5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrescent(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, glow: string) {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 28;
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(x + r * 0.38, y - r * 0.08, r * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGirl(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, label: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - 18, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 7, y - 10, 14, 22);
  ctx.font = "11px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.86)";
  ctx.fillText(label, x, y + 28);
}

export function paintFamilyKeepsake(
  canvas: HTMLCanvasElement,
  eggKey: EasterEggKey,
  palette: Palette,
  time: number,
  displayName: string,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const t = prefersReducedMotion() ? 0 : time;

  if (eggKey === "summer") {
    const rise = prefersReducedMotion() ? 1 : Math.min(1, (t % 9000) / 5000);
    drawSky(ctx, w, h, rise < 0.55 ? "#fb7185" : "#38bdf8", rise < 0.55 ? "#fdba74" : "#7dd3fc");
    const sunY = h * (0.72 - rise * 0.42);
    ctx.fillStyle = palette.primary;
    ctx.beginPath();
    ctx.arc(w * 0.5, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
    drawCloud(ctx, ((t / 40) % (w + 80)) - 40, h * 0.28, 1);
    drawCloud(ctx, ((t / 55) % (w + 120)) - 60, h * 0.4, 0.8);
    return;
  }

  if (eggKey === "alexis") {
    drawSky(ctx, w, h, "#1e1b4b", "#312e81");
    drawStars(ctx, w, h, t, palette.accent, 50);
    const bloom = prefersReducedMotion() ? 1 : 0.35 + 0.65 * Math.min(1, (t % 8000) / 2400);
    drawFlower(ctx, w * 0.22, h * 0.78, bloom, palette.primary, palette.accent);
    drawFlower(ctx, w * 0.5, h * 0.82, bloom, palette.secondary, palette.accent);
    drawFlower(ctx, w * 0.78, h * 0.78, bloom, palette.primary, palette.accent);
    ctx.fillStyle = palette.accent;
    ctx.font = "bold 16px ui-sans-serif, system-ui";
    ctx.textAlign = "center";
    ctx.fillText(displayName || "Alexis Isabella-Jane", w * 0.5, h * 0.22);
    return;
  }

  if (eggKey === "luna") {
    drawSky(ctx, w, h, "#020617", "#1e1b4b");
    drawStars(ctx, w, h, t, "#e0e7ff", 56);
    drawCrescent(ctx, w * 0.72, h * 0.24, 36, palette.secondary);
    for (let i = 0; i < 14; i += 1) {
      const fx = (w * 0.12) + ((i * 47 + t / 18) % (w * 0.76));
      const fy = h * 0.45 + Math.sin(t / 500 + i) * 28 + (i % 4) * 16;
      ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t / 280 + i));
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return;
  }

  if (eggKey === "kaylee") {
    drawSky(ctx, w, h, "#042f2e", "#0f172a");
    drawStars(ctx, w, h, t, palette.accent, 36);
    const aurora = ctx.createLinearGradient(0, h * 0.2, w, h * 0.55);
    aurora.addColorStop(0, "rgba(103,232,249,0.0)");
    aurora.addColorStop(0.5, "rgba(196,181,253,0.45)");
    aurora.addColorStop(1, "rgba(103,232,249,0.0)");
    ctx.fillStyle = aurora;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.42);
    for (let x = 0; x <= w; x += 12) {
      ctx.lineTo(x, h * 0.38 + Math.sin(x / 40 + t / 700) * 16);
    }
    ctx.lineTo(w, h * 0.62);
    ctx.lineTo(0, h * 0.62);
    ctx.closePath();
    ctx.fill();
    return;
  }

  drawSky(ctx, w, h, "#020617", "#0b1220");
  drawStars(ctx, w, h, t, palette.accent, 64);
  ctx.fillStyle = palette.primary;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.2, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#07090d";
  ctx.font = "bold 10px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  ctx.fillText("4444", w * 0.5, h * 0.23);
  drawGirl(ctx, w * 0.28, h * 0.7, palette.primary, "Summer");
  drawGirl(ctx, w * 0.5, h * 0.68, palette.secondary, "Alexis");
  drawGirl(ctx, w * 0.72, h * 0.7, "#c4b5fd", "Luna");
}

export function FamilyKeepsakeCanvas({
  eggKey,
  palette,
  displayName,
}: {
  eggKey: EasterEggKey;
  palette: Palette;
  displayName: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let frame = 0;
    const resize = () => {
      const width = Math.max(320, Math.floor(canvas.clientWidth * (window.devicePixelRatio || 1)));
      const height = Math.max(180, Math.floor(canvas.clientHeight * (window.devicePixelRatio || 1)));
      canvas.width = width;
      canvas.height = height;
    };
    resize();
    const tick = (time: number) => {
      paintFamilyKeepsake(canvas, eggKey, palette, time, displayName);
      if (!prefersReducedMotion()) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [eggKey, palette, displayName]);

  return (
    <canvas
      ref={ref}
      data-testid={`keepsake-canvas-${eggKey}`}
      className="h-44 w-full rounded-2xl border border-white/10 sm:h-56"
      aria-hidden="true"
    />
  );
}

export function downloadKeepsakeImage(eggKey: EasterEggKey, palette: Palette, displayName: string, title: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 780;
  canvas.height = 980;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  paintFamilyKeepsake(canvas, eggKey, palette, 2400, displayName);
  ctx.fillStyle = "rgba(7,9,13,0.55)";
  ctx.fillRect(0, 620, 780, 360);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 32px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  ctx.fillText(title.slice(0, 42), 390, 690);
  ctx.font = "20px ui-sans-serif, system-ui";
  ctx.fillStyle = "#e4e4e7";
  ctx.fillText(displayName.slice(0, 48), 390, 730);
  ctx.font = "16px ui-sans-serif, system-ui";
  ctx.fillStyle = "#a1a1aa";
  ctx.fillText("A keepsake from Dad · SKYCOIN4444", 390, 770);
  const link = document.createElement("a");
  link.download = `${eggKey}-keepsake.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
