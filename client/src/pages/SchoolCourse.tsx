import { Link, useParams } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, ChevronRight, GraduationCap, ListChecks } from "lucide-react";

type CourseOutline = {
  title: string;
  level: string;
  description: string;
  topics: string[];
};

// These are curriculum outlines only. Lesson media, enrollment, and progress
// are intentionally not advertised until real delivery and persistence exist.
const COURSE_OUTLINES: Record<string, CourseOutline> = {
  "blockchain-101": {
    title: "Blockchain Fundamentals",
    level: "Beginner",
    description: "Explore distributed ledgers, cryptographic hashes, consensus, and the basic architecture of blockchains.",
    topics: ["What is a blockchain?", "Distributed ledgers", "Hash functions", "Transactions and blocks", "Consensus mechanisms", "Proof of Work and Proof of Stake", "Public and private networks", "Wallets and key management", "Smart contract concepts", "Security fundamentals", "Common use cases", "Knowledge review"],
  },
  "defi-mastery": {
    title: "DeFi Foundations",
    level: "Intermediate",
    description: "Understand decentralized finance mechanics, protocol risks, and how to evaluate DeFi systems.",
    topics: ["DeFi overview", "Automated market makers", "Liquidity pools", "Lending and borrowing", "Impermanent loss", "Oracle risks", "Smart contract risk", "Governance models", "Bridges and cross-chain risk", "Risk management", "Protocol research", "Knowledge review"],
  },
  "smart-contracts": {
    title: "Smart Contract Engineering",
    level: "Advanced",
    description: "Study smart contract design, testing, access control, and common security failure modes.",
    topics: ["Solidity foundations", "Contract structure", "State and storage", "Events and errors", "Access control", "Token standards", "Testing strategies", "Reentrancy risks", "Integer and arithmetic safety", "Upgrade patterns", "Gas considerations", "Audit methodology"],
  },
  "web3-security": {
    title: "Web3 Security & Auditing",
    level: "Advanced",
    description: "Learn defensive smart contract review and responsible vulnerability reporting.",
    topics: ["Threat modeling", "Access control flaws", "Reentrancy", "Oracle manipulation", "Signature replay", "Upgradeability risks", "Bridge security concepts", "Static analysis", "Test design", "Manual review", "Responsible disclosure", "Audit report writing"],
  },
  "python-dev": {
    title: "Python for Builders",
    level: "Beginner",
    description: "Build a foundation in Python programming, automation, APIs, and testing.",
    topics: ["Python syntax", "Data types", "Control flow", "Functions", "Collections", "Modules and packages", "Files and exceptions", "Virtual environments", "HTTP and APIs", "Testing", "Automation", "Final practice project"],
  },
  "js-ts-dev": {
    title: "JavaScript & TypeScript",
    level: "Beginner",
    description: "Learn modern JavaScript and TypeScript fundamentals for web application development.",
    topics: ["JavaScript fundamentals", "Variables and types", "Functions", "Objects and arrays", "Modules", "Promises and async", "TypeScript basics", "Interfaces and generics", "DOM and browser APIs", "React concepts", "Testing fundamentals", "Final practice project"],
  },
  "hack-recon": {
    title: "Reconnaissance & OSINT",
    level: "Beginner",
    description: "Study lawful, ethical information gathering and responsible research practices.",
    topics: ["Ethics and authorization", "Research scope", "Passive reconnaissance", "Public records", "Domain and DNS basics", "Metadata awareness", "Source verification", "Privacy considerations", "Documentation", "Risk assessment", "Responsible reporting", "Knowledge review"],
  },
  "hack-web": {
    title: "Web Application Security",
    level: "Intermediate",
    description: "Understand common web application vulnerabilities and defensive testing in authorized environments.",
    topics: ["HTTP fundamentals", "Authentication and sessions", "Access control", "Input validation", "Injection concepts", "Cross-site scripting", "CSRF defenses", "File upload risks", "API security", "Secure configuration", "Testing in a lab", "Responsible disclosure"],
  },
};

export default function SchoolCourse() {
  const params = useParams<{ id: string }>();
  const slug = params.id || "";
  const course = COURSE_OUTLINES[slug];

  return (
    <main className="min-h-screen bg-background">
      <div className="border-b border-border/50 bg-card/30">
        <div className="container py-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/"><span className="hover:text-foreground cursor-pointer">Home</span></Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/school"><span className="hover:text-foreground cursor-pointer">Sky School</span></Link>
          {course && <><ChevronRight className="h-3.5 w-3.5" /><span className="text-foreground font-medium">{course.title}</span></>}
        </div>
      </div>

      <div className="container max-w-4xl py-10">
        {!course ? (
          <section className="rounded-2xl border border-border/60 bg-card/40 p-6 md:p-8">
            <Badge variant="outline" className="mb-3">Outline unavailable</Badge>
            <h1 className="text-2xl font-bold mb-3">We couldn't find that course outline.</h1>
            <p className="text-muted-foreground mb-6">Choose a course from the Sky School catalog. This page won't substitute a different course or display made-up course details.</p>
            <Link href="/school"><Button>Back to Sky School</Button></Link>
          </section>
        ) : (
          <>
            <section className="rounded-2xl border border-border/60 bg-gradient-to-br from-primary/10 to-purple-500/5 p-6 md:p-8 mb-6">
              <Badge variant="outline" className="mb-3">{course.level} · Curriculum outline</Badge>
              <h1 className="text-3xl md:text-4xl font-bold mb-3">{course.title}</h1>
              <p className="text-muted-foreground max-w-2xl">{course.description}</p>
            </section>

            <section className="rounded-2xl border border-border/60 bg-card/30 p-6 mb-6">
              <div className="flex items-center gap-2 mb-3"><BookOpen className="h-5 w-5 text-primary" /><h2 className="text-lg font-semibold">What this outline covers</h2></div>
              <p className="text-sm text-muted-foreground">A suggested sequence of topics for independent study. The outline is not a claim that recorded lessons, instructors, assessments, certificates, or course progress tracking are currently available.</p>
            </section>

            <section className="rounded-2xl border border-border/60 bg-card/30 p-6">
              <div className="flex items-center gap-2 mb-5"><ListChecks className="h-5 w-5 text-primary" /><h2 className="text-lg font-semibold">Curriculum outline</h2><Badge variant="secondary" className="ml-auto">{course.topics.length} topics</Badge></div>
              <ol className="space-y-3">
                {course.topics.map((topic, index) => (
                  <li key={topic} className="flex items-start gap-3 rounded-lg border border-border/40 p-3">
                    <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center shrink-0">{index + 1}</span>
                    <span className="text-sm pt-1">{topic}</span>
                  </li>
                ))}
              </ol>
            </section>

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link href="/school"><Button variant="outline" className="w-full sm:w-auto">Back to course catalog</Button></Link>
              <div className="flex items-center gap-2 text-xs text-muted-foreground"><GraduationCap className="h-4 w-4" />Course delivery and progress tracking are not enabled yet.</div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
