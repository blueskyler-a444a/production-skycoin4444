import { trpc } from "@/lib/trpc";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { LanguageExchangeNav } from "@/components/LanguageExchangeNav";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export function TeachingOpportunities() {
  const teachersQuery = trpc.teaching.getTeachers.useQuery({ limit: 20 });
  const teachers = teachersQuery.data?.teachers ?? [];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Teaching opportunities" />
        <LanguageExchangeNav />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Teaching opportunities</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Stored teacher profiles only. Paid rates, earnings, and bookings stay hidden while financial features are off.
        </p>
        <div className="mt-6">
          {teachersQuery.isLoading ? (
            <PageSkeleton rows={3} />
          ) : teachersQuery.isError ? (
            <EmptyState
              title="Teacher profiles could not be loaded"
              description="Retry the stored teacher query."
              actionLabel="Retry"
              onAction={() => {
                void teachersQuery.refetch();
              }}
            />
          ) : teachers.length === 0 ? (
            <EmptyState
              title="No teacher profiles are stored yet"
              description="Teaching listings appear here after a profile is saved. Paid bookings stay disabled."
              actionLabel="Language partners"
              actionHref="/language-partners"
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {teachers.map((teacher) => (
                <div key={teacher.id} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                  <div className="font-medium">{teacher.name}</div>
                  <p className="mt-1 text-sm text-slate-400">
                    {teacher.language} · {teacher.proficiency}
                  </p>
                  {teacher.bio ? <p className="mt-2 text-sm leading-6 text-slate-300">{teacher.bio}</p> : null}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="mt-6">
          <Link href="/language-partners">
            <Button variant="outline" className="h-11 border-white/15 text-white hover:bg-white/5">
              Language partners
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default TeachingOpportunities;
