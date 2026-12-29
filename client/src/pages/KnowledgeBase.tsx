import { useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BookOpen, Search } from "lucide-react";
import { toast } from "sonner";
import { HELP_FAQS } from "@shared/help-faq";

export default function KnowledgeBase() {
  const [search, setSearch] = useState("");
  const help = trpc.missingAreas.help.useQuery();
  const support = trpc.missingAreas.support.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Support ticket saved. We will review the stored message.");
    },
  });
  const [form, setForm] = useState({ email: "", topic: "general", message: "" });
  const faqs = help.data?.faqs ?? HELP_FAQS;
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter((faq) => `${faq.q} ${faq.a}`.toLowerCase().includes(q));
  }, [faqs, search]);

  return (
    <div className="page-shell-safe min-h-screen overflow-x-hidden bg-[#0a0e1a] px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
            <BookOpen className="h-3 w-3" /> Help · Live
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">How can we help?</h1>
          <p className="mt-2 text-sm text-slate-400">FAQ answers describe the current product. Send the form for a stored support ticket. Do not paste secrets.</p>
          <p className="mt-2 text-xs text-slate-500">No ICO, presale, whitelist, or public token offering is open.</p>
        </div>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search help answers"
            aria-label="Search help answers"
            className="border-white/10 bg-white/5 pl-9 text-white"
          />
        </div>
        <div className="space-y-3">
          {filtered.map((faq) => (
            <Card key={faq.q} className="border-white/10 bg-[#111827]">
              <CardContent className="p-4">
                <h2 className="text-sm font-semibold">{faq.q}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{faq.a}</p>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-400">No help answers match that search.</p>
          )}
        </div>
        <form
          className="mt-8 space-y-3 rounded-3xl border border-white/10 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            support.mutate(form);
          }}
        >
          <h2 className="text-lg font-semibold">Support contact</h2>
          <Input value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} placeholder="Email" type="email" required className="border-white/10 bg-white/5 text-white" />
          <Input value={form.topic} onChange={(event) => setForm((current) => ({ ...current, topic: event.target.value }))} placeholder="Topic" className="border-white/10 bg-white/5 text-white" />
          <Textarea value={form.message} onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))} placeholder="How can we help?" required className="border-white/10 bg-white/5 text-white" />
          <Button type="submit" disabled={support.isPending}>Send ticket</Button>
        </form>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/ai"><Button className="bg-cyan-500 text-slate-950 hover:bg-cyan-400">Open HOPE AI</Button></Link>
          <Link href="/status"><Button variant="outline" className="border-white/15 text-white hover:bg-white/5">System status</Button></Link>
          <Link href="/changelog"><Button variant="outline" className="border-white/15 text-white hover:bg-white/5">Changelog</Button></Link>
        </div>
      </div>
    </div>
  );
}
