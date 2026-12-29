import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function Events() {
  const { isAuthenticated } = useAuth();
  const events = trpc.missingAreas.events.useQuery();
  const rsvp = trpc.missingAreas.rsvp.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("RSVP saved");
      events.refetch();
    },
  });

  return (
    <div className="page-shell-safe min-h-screen overflow-x-hidden bg-[#07090d] px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl space-y-6">
        <p className="font-mono text-xs tracking-[0.25em] text-cyan-300">EVENTS · LIVE</p>
        <h1 className="text-3xl font-black">Community events and demo-chip tournaments</h1>
        <p className="text-sm text-white/60">
          Calendar items are official product sessions. RSVP counts come from stored rows. Tournament prizes are demo chips with $0 cash value. This page does not invent attendee counts.
        </p>
        {events.isLoading && <p className="text-sm text-white/50">Loading events…</p>}
        {events.isError && (
          <p className="text-sm text-amber-200">Events could not load. <button type="button" className="underline" onClick={() => events.refetch()}>Retry</button></p>
        )}
        <div className="space-y-3">
          {(events.data?.events ?? []).map((event) => (
            <article key={event.id} className="rounded-3xl border border-white/10 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border border-white/10 px-2 py-1 font-mono text-[10px] text-cyan-200">{event.status}</span>
                <span className="text-xs text-white/40">{new Date(event.startsAt).toLocaleString()}</span>
              </div>
              <h2 className="mt-3 text-xl font-semibold">{event.title}</h2>
              <p className="mt-2 text-sm text-white/60">{event.summary}</p>
              <p className="mt-2 text-xs text-amber-200">{event.prizeLabel}</p>
              <p className="mt-2 text-xs text-white/40">{event.rsvpCount} RSVP{event.rsvpCount === 1 ? "" : "s"} recorded</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={event.href} className="rounded-full bg-cyan-400/15 px-4 py-2 text-sm text-cyan-100">Open</Link>
                {isAuthenticated ? (
                  <Button size="sm" variant="outline" disabled={event.rsvped || rsvp.isPending} onClick={() => rsvp.mutate({ eventId: event.id })}>
                    {event.rsvped ? "RSVPed" : "RSVP"}
                  </Button>
                ) : (
                  <Link href="/login" className="rounded-full border border-white/10 px-4 py-2 text-sm">Sign in to RSVP</Link>
                )}
              </div>
            </article>
          ))}
        </div>
        <p className="text-xs text-white/40">{events.data?.disclaimer}</p>
      </div>
    </div>
  );
}
