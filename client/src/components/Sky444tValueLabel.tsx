import { SKY444T_NO_CASH_VALUE_LABEL } from "@shared/token-features";

export function Sky444tValueLabel({ className = "" }: { className?: string }) {
  return (
    <p
      className={`rounded-md border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-center font-mono text-[11px] leading-4 text-amber-100 ${className}`}
      data-testid="sky444t-no-cash-value"
    >
      {SKY444T_NO_CASH_VALUE_LABEL}
    </p>
  );
}
