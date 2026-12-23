import { Link } from "wouter";
import { ArrowLeft, Zap } from "lucide-react";

export function AuthFocusBar() {
  return (
    <header
      className="sticky top-0 z-[100] border-b border-[#00ff9d]/20 bg-[#07090d]/96 backdrop-blur-xl"
      data-testid="auth-focus-bar"
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" aria-label="SKYCOIN4444 home">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center border border-[#00ff9d]/40 bg-[#00ff9d]/10">
              <Zap className="h-4 w-4 text-[#00ff9d]" />
            </div>
            <span className="font-mono text-sm font-semibold tracking-tight text-[#e8fff4]">SKYCOIN4444</span>
          </div>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-mono text-xs tracking-[0.16em] text-[#00ff9d]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </Link>
      </div>
    </header>
  );
}
