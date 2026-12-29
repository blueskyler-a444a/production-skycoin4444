import { EUROPEAN_WHEEL, rouletteColor } from "@shared/guest-roulette";
import { rouletteLandingRotation } from "@shared/roulette-wheel";

function pocketFill(number: number) {
  const color = rouletteColor(number);
  if (color === "green") return "#047857";
  if (color === "red") return "#be123c";
  return "#111827";
}

export function RouletteWheelFallback({
  pocketIndex,
  spinning,
}: {
  pocketIndex: number | null;
  spinning: boolean;
}) {
  const rotation = pocketIndex == null ? 0 : (rouletteLandingRotation(pocketIndex, spinning ? 4 : 0) * 180) / Math.PI;
  const slices = EUROPEAN_WHEEL.map((number, index) => {
    const start = (index / 37) * 360 - 90;
    const end = ((index + 1) / 37) * 360 - 90;
    const large = end - start > 180 ? 1 : 0;
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const x1 = 100 + Math.cos(rad(start)) * 88;
    const y1 = 100 + Math.sin(rad(start)) * 88;
    const x2 = 100 + Math.cos(rad(end)) * 88;
    const y2 = 100 + Math.sin(rad(end)) * 88;
    const lx = 100 + Math.cos(rad((start + end) / 2)) * 68;
    const ly = 100 + Math.sin(rad((start + end) / 2)) * 68;
    return (
      <g key={number}>
        <path d={`M100 100 L${x1} ${y1} A88 88 0 ${large} 1 ${x2} ${y2} Z`} fill={pocketFill(number)} />
        <text x={lx} y={ly} fill="#fff" fontSize="7" fontWeight="700" textAnchor="middle" dominantBaseline="middle">
          {number}
        </text>
      </g>
    );
  });

  return (
    <div className="mx-auto aspect-square w-full max-w-[280px]" data-testid="roulette-wheel-fallback">
      <svg viewBox="0 0 200 200" className="h-full w-full" role="img" aria-label="Roulette wheel">
        <circle cx="100" cy="100" r="96" fill="#1c0b10" stroke="#fbbf24" strokeWidth="4" />
        <g
          style={{
            transformOrigin: "100px 100px",
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? "transform 1.6s cubic-bezier(0.12, 0.7, 0.2, 1)" : "none",
          }}
        >
          {slices}
          <circle cx="100" cy="100" r="24" fill="#fbbf24" />
        </g>
        <circle cx="100" cy="18" r="5" fill="#f8fafc" />
      </svg>
    </div>
  );
}
