import { Link } from "wouter";
import { TRADING_FOOTER_DISCLAIMER, TRADING_LESSONS } from "@shared/trading-center";

export default function TradingLessons() {
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="mx-auto max-w-3xl space-y-4 px-3 py-6 pb-36">
        <p className="font-mono text-[10px] tracking-[0.24em] text-cyan-300">SKY TRADING CENTER · EDUCATION</p>
        <h1 className="text-3xl font-black">Short desk lessons</h1>
        {TRADING_LESSONS.map((lesson) => (
          <article key={lesson.id} className="rounded-3xl border border-white/10 p-4">
            <h2 className="text-lg font-bold">{lesson.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/70">{lesson.body}</p>
            <Link href={lesson.schoolHref} className="mt-3 inline-block text-xs text-cyan-200 underline">Continue in Sky School</Link>
          </article>
        ))}
        <p className="text-center text-[11px] text-amber-100">{TRADING_FOOTER_DISCLAIMER}</p>
      </div>
    </div>
  );
}
