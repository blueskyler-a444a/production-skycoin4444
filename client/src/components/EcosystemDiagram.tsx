import { Link } from "wouter";
import { ECOSYSTEM_HUBS } from "@shared/ecosystem-hubs";

const OUTER = ECOSYSTEM_HUBS.filter((hub) => hub.id !== "hope-ai");

export function EcosystemDiagram() {
  const cx = 200;
  const cy = 200;
  const radius = 132;
  return (
    <figure className="mx-auto w-full max-w-md" data-testid="ecosystem-diagram">
      <svg viewBox="0 0 400 400" role="img" aria-labelledby="ecosystem-diagram-title" className="h-auto w-full">
        <title id="ecosystem-diagram-title">Skycoin4444 ecosystem: seven hubs connected around HOPE AI and SKY444T</title>
        <circle cx={cx} cy={cy} r="168" fill="none" stroke="rgba(0,255,157,0.18)" />
        {OUTER.map((hub, index) => {
          const angle = (Math.PI * 2 * index) / OUTER.length - Math.PI / 2;
          const x = cx + Math.cos(angle) * radius;
          const y = cy + Math.sin(angle) * radius;
          return (
            <g key={hub.id}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(0,255,157,0.35)" />
              <a href={hub.path}>
                <circle cx={x} cy={y} r="34" fill="#0b1220" stroke="#00ff9d" />
                <text x={x} y={y + 4} textAnchor="middle" fill="#e8fff4" fontSize="11" fontFamily="ui-sans-serif, system-ui">
                  {hub.shortLabel}
                </text>
              </a>
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r="52" fill="#07140f" stroke="#f59e0b" strokeWidth="2" />
        <text x={cx} y={cy - 6} textAnchor="middle" fill="#00ff9d" fontSize="13" fontWeight="700">
          HOPE AI
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" fill="#f59e0b" fontSize="11">
          SKY444T
        </text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-slate-400">
        Seven hubs connect around HOPE AI and SKY444T.{" "}
        <Link href="/ai" className="text-cyan-300 underline">
          Open HOPE AI
        </Link>
      </figcaption>
    </figure>
  );
}
