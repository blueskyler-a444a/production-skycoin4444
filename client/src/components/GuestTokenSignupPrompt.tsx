import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export function GuestTokenSignupPrompt({
  actionLabel,
  open,
  onOpenChange,
}: {
  actionLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-4 sm:items-center" data-testid="guest-token-signup-prompt">
      <div className="w-full max-w-sm rounded-2xl border border-cyan-400/30 bg-[#07090d] p-5 text-white shadow-xl">
        <h2 className="font-mono text-lg text-cyan-200">Sign up to {actionLabel}</h2>
        <p className="mt-2 text-sm text-zinc-300">
          Email or PGP both work. SKY444T is a testnet utility credit with no cash value.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <Link href="/signup">
            <Button className="w-full">Create an account</Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" className="w-full">Sign in</Button>
          </Link>
          <Button variant="ghost" className="w-full" onClick={() => onOpenChange(false)}>
            Keep browsing
          </Button>
        </div>
      </div>
    </div>
  );
}
