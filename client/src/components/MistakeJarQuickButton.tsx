import { Link } from "wouter";

export function MistakeJarQuickButton({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/charity#mistake-jar"
      data-testid="mistake-jar-quick"
      className={`inline-flex items-center justify-center rounded-full border border-amber-300/40 bg-amber-300/10 font-mono text-amber-100 hover:bg-amber-300/20 ${compact ? "px-2 py-1 text-[10px]" : "px-4 py-2 text-xs"}`}
    >
      Mistake Jar
    </Link>
  );
}
