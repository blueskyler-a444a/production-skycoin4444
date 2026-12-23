import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Brain, Users, GraduationCap, Gamepad2, Globe, ShieldCheck, ChevronRight, ChevronLeft } from "lucide-react";

const SLIDES = [
  { id: 1, title: "The opportunity", icon: Users, content: "People move between separate apps for learning, social discovery, language practice, casual games, creator tools, and AI assistance. SKYCOIN4444 is testing whether these experiences can feel more coherent in one welcoming product.", points: ["A single place to discover useful activities", "A community that works without a wallet", "A product hypothesis to validate with users"] },
  { id: 2, title: "The product", icon: Brain, content: "SKYCOIN4444 combines HOPE AI, bite-sized learning, language exchange, casual games, creator communities, and live experiences. Features are being developed and verified in stages.", points: ["HOPE AI: tutor and creative partner", "Learning and language practice", "Social, games, creators, and live"] },
  { id: 3, title: "Why it can be different", icon: ShieldCheck, content: "The product is designed around user control, transparent feature status, healthy engagement, and privacy. Financial activity is optional and disabled until independently reviewed.", points: ["Useful without buying a token", "No fabricated market data or promised returns", "Human approval for consequential AI actions"] },
  { id: 4, title: "Who it serves", icon: Globe, content: "The intended audience includes learners, creators, language partners, community organizers, and people who want an approachable place to explore and build skills. Demand must be validated through research and pilots.", points: ["Learners and curious people", "Creators and community builders", "People practicing languages together"] },
  { id: 5, title: "Build and validate", icon: GraduationCap, content: "The next milestone is a small number of excellent end-to-end experiences rather than a large list of unverified features. Quality will be demonstrated with reproducible tests, real user feedback, and measured operating costs.", points: ["CI: install, typecheck, tests, production build", "Mobile and accessibility testing", "Pilot activation, retention, moderation, and cost"] },
  { id: 6, title: "The conversation", icon: Gamepad2, content: "At this stage, the right next step is product feedback, pilot participation, technical diligence, and collaboration. No investment valuation, token sale, endorsement, or financing terms are being requested by this deck.", points: ["See the product honestly", "Review what is working and what remains", "Help define the next measurable milestone"] },
];

export default function InvestorPitch() {
  const [slide, setSlide] = useState(0);
  const current = SLIDES[slide];
  const Icon = current.icon;
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100">
      <div className="border-b border-slate-800/60 bg-[#0d0d14]/90">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <div>
            <h1 className="font-bold text-white text-lg">SKYCOIN4444 · Product Briefing</h1>
            <p className="text-xs text-slate-500 mt-1">Independent project · development / early access</p>
          </div>
          <Badge variant="outline">Slide {slide + 1} / {SLIDES.length}</Badge>
        </div>
      </div>
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-3xl border border-slate-800/60 p-8 md:p-10 min-h-[390px]">
          <div className="flex items-start gap-5 mb-8">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-600 flex items-center justify-center shrink-0"><Icon className="h-7 w-7 text-white" /></div>
            <div><div className="text-xs text-slate-500 font-mono mb-1">PRODUCT BRIEF · {String(current.id).padStart(2, "0")}</div><h2 className="text-3xl font-black text-white">{current.title}</h2></div>
          </div>
          <p className="text-lg text-slate-300 leading-relaxed mb-8 max-w-3xl">{current.content}</p>
          <ul className="grid sm:grid-cols-2 gap-3">
            {current.points.map((point) => <li key={point} className="rounded-xl bg-slate-950/60 border border-slate-800/50 p-4 text-sm text-slate-300">{point}</li>)}
          </ul>
        </div>
        <div className="flex items-center justify-between mt-6">
          <Button onClick={() => setSlide((v) => Math.max(0, v - 1))} disabled={slide === 0} variant="outline"><ChevronLeft className="h-4 w-4 mr-1" />Previous</Button>
          <div className="flex gap-2">{SLIDES.map((item, i) => <button aria-label={`Go to slide ${i + 1}`} key={item.id} onClick={() => setSlide(i)} className={`h-2 rounded-full transition-all ${i === slide ? "w-8 bg-indigo-500" : "w-2 bg-slate-700"}`} />)}</div>
          <Button onClick={() => setSlide((v) => Math.min(SLIDES.length - 1, v + 1))} disabled={slide === SLIDES.length - 1}>Next<ChevronRight className="h-4 w-4 ml-1" /></Button>
        </div>
      </div>
    </div>
  );
}
