import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  ONBOARDING_INTERESTS,
  ONBOARDING_STEPS,
  suggestOnboardingActivity,
  type OnboardingInterest,
  type OnboardingStepId,
} from "@shared/onboarding-journey";

const STORAGE_KEY = "sky4444.onboarding.v2";

type LocalState = {
  step: OnboardingStepId;
  interests: OnboardingInterest[];
  skipped: boolean;
  completed: boolean;
};

function readLocal(): LocalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { step: "signup", interests: [], skipped: false, completed: false };
    return JSON.parse(raw) as LocalState;
  } catch {
    return { step: "signup", interests: [], skipped: false, completed: false };
  }
}

export default function Onboarding() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const remote = trpc.sprint105.onboardingGet.useQuery();
  const save = trpc.sprint105.onboardingSave.useMutation();
  const [local, setLocal] = useState<LocalState>(() => (typeof window === "undefined" ? { step: "signup", interests: [], skipped: false, completed: false } : readLocal()));

  useEffect(() => {
    if (!remote.data) return;
    setLocal({
      step: remote.data.step,
      interests: remote.data.interests,
      skipped: remote.data.skipped,
      completed: remote.data.completed,
    });
  }, [remote.data]);

  const persist = (next: LocalState) => {
    setLocal(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    save.mutate(next);
  };

  const stepIndex = Math.max(0, ONBOARDING_STEPS.findIndex((step) => step.id === local.step));
  const step = ONBOARDING_STEPS[stepIndex] ?? ONBOARDING_STEPS[0];
  const activity = useMemo(() => suggestOnboardingActivity(local.interests), [local.interests]);

  const go = (id: OnboardingStepId) => persist({ ...local, step: id });

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#07090d] px-4 py-8 pb-32 text-white" data-testid="onboarding-page">
      <div className="mx-auto max-w-xl space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-[10px] tracking-[0.24em] text-cyan-300">FIRST VISIT</p>
            <h1 className="text-2xl font-black">Understand SKYCOIN4444 in two minutes</h1>
          </div>
          <Button variant="ghost" onClick={() => { persist({ ...local, skipped: true }); navigate("/dashboard"); }}>Skip</Button>
        </div>
        <p className="text-xs text-white/45">Step {stepIndex + 1} of {ONBOARDING_STEPS.length} · resumable</p>
        <div className="flex gap-1">
          {ONBOARDING_STEPS.map((item, index) => (
            <button key={item.id} type="button" onClick={() => go(item.id)} className={`h-1.5 flex-1 rounded-full ${index <= stepIndex ? "bg-cyan-300" : "bg-white/10"}`} aria-label={item.title} />
          ))}
        </div>

        <section className="rounded-2xl border border-white/10 p-5" data-testid={`onboarding-step-${step.id}`}>
          <h2 className="text-xl font-semibold">{step.title}</h2>
          <p className="mt-2 text-sm text-white/60">{step.blurb}</p>

          {step.id === "signup" && (
            <div className="mt-4 space-y-3">
              <p className="text-sm">Create an account with email or PGP. Guests can continue and save progress later.</p>
              <div className="flex flex-wrap gap-2">
                <Link href="/signup"><Button>Sign up</Button></Link>
                <Button variant="outline" onClick={() => go("hope")}>Continue as guest</Button>
              </div>
            </div>
          )}

          {step.id === "hope" && (
            <div className="mt-4 space-y-3">
              <p className="text-sm">HOPE is the hub. Ask it to search lessons, compare products, or explain a concept. Replies stay short.</p>
              <div className="flex flex-wrap gap-2">
                <Link href="/hope"><Button>Meet HOPE</Button></Link>
                <Button variant="outline" onClick={() => go("interests")}>Next</Button>
              </div>
            </div>
          )}

          {step.id === "interests" && (
            <div className="mt-4 grid gap-2">
              {ONBOARDING_INTERESTS.map((interest) => {
                const selected = local.interests.includes(interest.id);
                return (
                  <button
                    key={interest.id}
                    type="button"
                    onClick={() => persist({
                      ...local,
                      interests: selected ? local.interests.filter((id) => id !== interest.id) : [...local.interests, interest.id],
                    })}
                    className={`rounded-xl border p-3 text-left ${selected ? "border-cyan-300/50 bg-cyan-300/10" : "border-white/10"}`}
                  >
                    <p className="font-medium">{interest.label}</p>
                    <p className="text-xs text-white/50">{interest.blurb}</p>
                  </button>
                );
              })}
              <Button onClick={() => go("activity")} disabled={local.interests.length === 0}>Next</Button>
            </div>
          )}

          {step.id === "activity" && (
            <div className="mt-4 space-y-3">
              <p className="text-sm">Suggested first activity: {activity.title}</p>
              <div className="flex flex-wrap gap-2">
                <Link href={activity.href}><Button onClick={() => persist({ ...local, step: "dashboard" })}>Start activity</Button></Link>
                <Button variant="outline" onClick={() => go("dashboard")}>Skip activity</Button>
              </div>
            </div>
          )}

          {step.id === "dashboard" && (
            <div className="mt-4 space-y-3">
              <p className="text-sm">Your dashboard shows progress, notifications, streaks, and next steps.</p>
              {!isAuthenticated && <p className="text-sm text-amber-200">You are browsing as a guest. Sign up to save this progress to an account.</p>}
              <Button onClick={() => { persist({ ...local, completed: true, step: "dashboard" }); navigate("/dashboard"); }}>Open dashboard</Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
