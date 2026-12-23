import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, ArrowRight, Zap, BookOpen, Gamepad2, Heart, Users } from "lucide-react";

const ONBOARDING_STEPS = [
  {
    id: 1,
    title: "Welcome to SKYCOIN4444",
    description: "An independent community for learning, creativity, games, and connection",
    icon: Zap,
    color: "from-cyan-500 to-blue-600",
    details: "Explore learning, games, language practice, creator tools, and community spaces. Features are released in stages.",
  },
  {
    id: 2,
    title: "HOPE AI - Your Assistant",
    description: "Explore an AI assistant for questions and ideas",
    icon: Zap,
    color: "from-purple-500 to-pink-600",
    details: "Ask for explanations, brainstorming, or help with a project. AI responses can be inaccurate; check important information.",
    action: "/hope-ai",
  },
  {
    id: 3,
    title: "Sky School - Learning",
    description: "Browse courses and learning topics",
    icon: BookOpen,
    color: "from-green-500 to-emerald-600",
    details: "Explore available courses and lessons. Progress tracking depends on sign-in and the relevant course features.",
    action: "/school",
  },
  {
    id: 4,
    title: "Arcade - Gaming",
    description: "Play casual games and practice problem-solving",
    icon: Gamepad2,
    color: "from-yellow-500 to-orange-600",
    details: "Explore casual games and skill-based challenges where available.",
    action: "/arcade",
  },
  {
    id: 5,
    title: "Community - Connect",
    description: "Find conversations and community spaces",
    icon: Users,
    color: "from-indigo-500 to-blue-600",
    details: "Explore community spaces and social features. Be respectful and avoid sharing sensitive personal information.",
    action: "/community",
  },
  {
    id: 6,
    title: "Charity - Explore Impact",
    description: "Discover reviewed giving campaigns",
    icon: Heart,
    color: "from-pink-500 to-rose-600",
    details: "Campaigns should be reviewed before publication. Donations are only available where a verified recipient and working payment flow are enabled.",
    action: "/charity",
  },
];

export default function Onboarding() {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [phrase, setPhrase] = useState("");
  const [, navigate] = useLocation();
  const { isAuthenticated } = useAuth();
  const setPhraseMutation = trpc.trust.setPhrase.useMutation();

  const step = ONBOARDING_STEPS[currentStep];
  const Icon = step.icon;
  const progress = ((currentStep + 1) / ONBOARDING_STEPS.length) * 100;

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleNavigate = () => {
    setCompleted(prev => prev.includes(currentStep) ? prev : [...prev, currentStep]);
    if (currentStep < ONBOARDING_STEPS.length - 1) setCurrentStep(currentStep + 1);
    else navigate("/dashboard");
  };

  const handleExplore = () => {
    setCompleted(prev => prev.includes(currentStep) ? prev : [...prev, currentStep]);
    if (step.action) navigate(step.action);
  };

  const handleSkip = () => {
    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold text-white">Getting Started</h1>
            <Button variant="ghost" onClick={handleSkip} className="text-slate-400 hover:text-slate-200">
              Skip Tour
            </Button>
          </div>
          <Progress value={progress} className="h-2" />
          <p className="text-sm text-slate-400 mt-2">
            Step {currentStep + 1} of {ONBOARDING_STEPS.length}
          </p>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 gap-6 mb-8 md:grid-cols-3">
          {/* Sidebar - Steps */}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
            {ONBOARDING_STEPS.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setCurrentStep(idx)}
                className={`w-full text-left p-3 rounded-lg transition-all ${
                  idx === currentStep
                    ? "bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/50"
                    : completed.includes(idx)
                    ? "bg-purple-600/10 border border-purple-500/30"
                    : "bg-slate-800/50 border border-slate-700/50 hover:border-slate-600/50"
                }`}
              >
                <div className="flex items-center gap-2">
                  {completed.includes(idx) ? (
                    <CheckCircle className="w-4 h-4 text-purple-400" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-slate-500" />
                  )}
                  <span className="text-sm font-medium text-slate-300">{s.title}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Main - Current Step */}
          <div className="md:col-span-2">
            <Card className={`bg-gradient-to-br ${step.color} bg-opacity-10 border-opacity-30 border p-8 mb-6`}>
              <div className="flex items-start gap-6">
                <div className={`p-4 bg-gradient-to-br ${step.color} rounded-lg`}>
                  <Icon className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-white mb-2">{step.title}</h2>
                  <p className="text-slate-300 mb-4">{step.description}</p>
                  <p className="text-sm text-slate-400">{step.details}</p>

                </div>
              </div>
            </Card>

            {/* Features Grid */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              {[
                { icon: Zap, label: "HOPE AI", desc: "Ask and explore" },
                { icon: Users, label: "Community", desc: "Find conversations" },
                { icon: BookOpen, label: "Learning", desc: "Browse courses" },
                { icon: Heart, label: "Giving", desc: "Review campaigns" },
              ].map((feature, idx) => (
                <Card key={idx} className="bg-slate-800/50 border-slate-700/50 p-4">
                  <div className="flex items-center gap-3">
                    <feature.icon className="w-5 h-5 text-cyan-400" />
                    <div>
                      <p className="text-sm font-semibold text-white">{feature.label}</p>
                      <p className="text-xs text-slate-400">{feature.desc}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 sm:flex-row">
              {step.action && <Button onClick={handleExplore} variant="outline" className="border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/10">Explore this area</Button>}
              <Button
                onClick={handlePrevious}
                disabled={currentStep === 0}
                variant="outline"
                className="border-slate-700 hover:bg-slate-800"
              >
                Previous
              </Button>
              <Button
                onClick={handleNavigate}
                className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
              >
                {currentStep === ONBOARDING_STEPS.length - 1 ? "Finish tour" : "Next"}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>

        {isAuthenticated && (
          <Card className="border-slate-700 bg-slate-900/60 p-6">
            <h3 className="font-semibold text-white">Personal anti-phishing phrase</h3>
            <p className="mt-1 text-sm text-slate-300">Set a phrase now. It will appear on the login challenge card so you can recognize the authentic site.</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Input value={phrase} onChange={event => setPhrase(event.target.value)} placeholder="amber circuit lantern" />
              <Button type="button" onClick={() => setPhraseMutation.mutate({ phrase })} disabled={phrase.trim().length < 3}>Save phrase</Button>
            </div>
          </Card>
        )}

        {/* Completion Message */}
        {currentStep === ONBOARDING_STEPS.length - 1 && (
          <Card className="bg-gradient-to-r from-green-900/20 to-emerald-900/20 border-purple-500/30 p-6">
            <div className="flex items-center gap-4">
              <CheckCircle className="w-8 h-8 text-purple-400" />
              <div>
                <h3 className="font-semibold text-white">Tour Complete!</h3>
                <p className="text-sm text-slate-300">You're ready to explore. Choose an area to start, and come back to the tour any time.</p>
              </div>
              <Button onClick={handleSkip} className="ml-auto bg-purple-600 hover:bg-purple-600">
                Go to Dashboard
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
