import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, BookOpen, Bot, Gamepad2, HeartHandshake, ShieldCheck, Users } from "lucide-react";

const STARTER_AREAS = [
  { icon: Bot, title: "HOPE AI", description: "Ask questions, explore ideas, and get help with projects." },
  { icon: BookOpen, title: "Sky School", description: "Browse learning topics and build practical skills." },
  { icon: Users, title: "Community", description: "Discover conversations and connect with people." },
  { icon: Gamepad2, title: "Arcade", description: "Try casual games and challenges." },
  { icon: HeartHandshake, title: "Charity", description: "Explore giving campaigns; donations depend on verified campaigns and enabled payment processing." },
];

export default function SignUp() {
  const { isAuthenticated, loading } = useAuth();
  const [signInUnavailable, setSignInUnavailable] = useState(false);

  const continueToAccount = () => {
    const loginUrl = getLoginUrl();
    if (!loginUrl.startsWith("http")) {
      setSignInUnavailable(true);
      return;
    }
    // Account creation and sign-in are handled by the configured OAuth portal.
    window.location.assign(getLoginUrl());
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-4 py-12 text-white">
      <div className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
        <section className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-sm text-cyan-200">
            <ShieldCheck className="h-4 w-4" /> Independent community platform
          </div>
          <div className="space-y-3">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Make something meaningful.</h1>
            <p className="max-w-xl text-lg text-slate-300">Create an account to explore learning, AI tools, games, and community spaces. Start with what interests you; you can explore the rest later.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={continueToAccount} disabled={loading} className="bg-cyan-500 text-slate-950 hover:bg-cyan-400">
              {loading ? "Checking account…" : isAuthenticated ? "Continue to SKYCOIN4444" : "Create account or sign in"}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => { window.location.href = "/onboarding"; }} className="border-slate-600 text-white hover:bg-slate-800">Preview the tour</Button>
            <Button size="lg" variant="outline" onClick={() => { window.location.href = "/login"; }} className="border-slate-600 text-white hover:bg-slate-800">PGP key login</Button>
          </div>
          <p className="text-sm text-slate-400">Account access is provided through the configured sign-in service or a PGP signed challenge. PGP registration stays off unless this host sets ENABLE_PGP_REGISTRATION=true. No signup bonus, earnings, premium access, or user-count claims are implied.</p>
          {signInUnavailable && (
            <p className="text-sm text-amber-200">OAuth sign-in is not configured in this environment. You can still use PGP login if you already have a registered key, or browse public pages without an account.</p>
          )}
        </section>

        <Card className="border-slate-700 bg-slate-900/80 text-white shadow-2xl">
          <CardHeader>
            <CardTitle className="text-xl">A few places to begin</CardTitle>
            <CardDescription className="text-slate-400">Explore at your own pace. Feature availability may vary.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {STARTER_AREAS.map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex gap-3">
                <div className="rounded-lg bg-slate-800 p-2 text-cyan-300"><Icon className="h-5 w-5" /></div>
                <div><h2 className="font-semibold">{title}</h2><p className="text-sm text-slate-400">{description}</p></div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
