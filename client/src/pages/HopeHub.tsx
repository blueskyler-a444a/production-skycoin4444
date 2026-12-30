import { useEffect, useMemo, useState } from "react";
import { useRef } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addGuestCartLine } from "@/lib/shopCart";
import { finalizeHopeFollowUps } from "@shared/hope-ai-reply";

type ChatMessage = { id: string; role: "user" | "assistant"; content: string; followUps?: string[] };

export default function HopeHub() {
  const { user } = useAuth();
  const [query, setQuery] = useState("lesson");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", role: "assistant", content: "Hey, I'm HOPE. I can search the site, compare shop picks, and explain the basics.", followUps: ["Search lessons", "Find a product", "Explain wallets"] },
  ]);
  const [pendingCart, setPendingCart] = useState<{ sku: string; title: string; quantity: number } | null>(null);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const failedTextRef = useRef("");
  const search = trpc.sprint105.hubSearch.useQuery({ query }, { enabled: query.trim().length > 0 });
  const history = trpc.sprint105.hubHistory.useQuery();
  const chat = trpc.sprint105.hubChat.useMutation();
  const confirmCart = trpc.sprint105.hubConfirmCart.useMutation();
  const setPrefs = trpc.sprint105.hubSetPrefs.useMutation({
    onSuccess: () => {
      setHistoryError("");
      void history.refetch();
    },
    onError: () => setHistoryError("History preferences could not be updated."),
  });
  const deleteHistory = trpc.sprint105.hubDeleteHistory.useMutation({
    onSuccess: () => {
      setHistoryError("");
      setMessages((current) => current.length <= 1 ? current : [current[0]]);
      void history.refetch();
    },
    onError: () => setHistoryError("Conversation history could not be deleted."),
  });

  useEffect(() => {
    const restored = history.data?.messages ?? [];
    if (restored.length > 0 && messages.length <= 1) {
      setMessages(restored.map((row, index) => ({ id: `hist-${index}`, role: row.role, content: row.content })));
    }
  }, [history.data, messages.length]);

  const chips = useMemo(() => messages.at(-1)?.followUps ?? ["Search lessons", "Find a product", "Explain wallets"], [messages]);

  const send = async (text = input) => {
    const trimmed = text.trim();
    if (!trimmed || chat.isPending) return;
    setError("");
    failedTextRef.current = trimmed;
    setInput("");
    const userId = `u-${Date.now()}`;
    setMessages((prev) => [...prev, { id: userId, role: "user", content: trimmed }]);
    try {
      const result = await chat.mutateAsync({
        messageText: trimmed,
        conversationHistory: messages.filter((row) => row.id !== "welcome").slice(-8).map((row) => ({ role: row.role, content: row.content })),
      });
      if (result.searchResults?.length) setQuery(trimmed.replace(/^(search|find)\s+/i, "") || query);
      if (result.pendingCart) setPendingCart(result.pendingCart);
      setMessages((prev) => [...prev, {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: result.message,
        followUps: finalizeHopeFollowUps(result.followUpPrompts ?? [], result.message, "companion").slice(0, 3),
      }]);
      failedTextRef.current = "";
    } catch (err) {
      setMessages((prev) => prev.filter((message) => message.id !== userId));
      setError(err instanceof Error ? err.message : "HOPE could not reply just now.");
      setInput(trimmed);
    }
  };

  const confirmAdd = async () => {
    if (!pendingCart) return;
    try {
      const result = await confirmCart.mutateAsync({ sku: pendingCart.sku, quantity: pendingCart.quantity });
      if (result.success && "guest" in result && result.guest) {
        addGuestCartLine(result.line);
      }
      setPendingCart(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The cart action could not be completed.");
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#07090d] px-4 py-6 pb-32 text-white" data-testid="hope-hub-page">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.24em] text-cyan-300">HOPE HUB</p>
            <h1 className="text-2xl font-black">Search, shop, learn, and ask</h1>
            <p className="mt-1 text-sm text-white/55">Short replies, three chips, and real site data. No personalized financial advice.</p>
          </div>
          <Link href="/hope-ai" className="text-xs text-cyan-300 underline">Classic chat</Link>
        </div>

        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" data-testid="hope-hub-search">
          <label className="text-xs text-white/50" htmlFor="hope-hub-search-input">Ecosystem search</label>
          <div className="mt-2 flex gap-2">
            <Input
              id="hope-hub-search-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void search.refetch();
                }
              }}
              className="bg-black/40"
            />
            <Button type="button" onClick={() => void search.refetch()} disabled={search.isFetching}>Search</Button>
          </div>
          <div className="mt-3 space-y-2" data-testid="hope-hub-search-results">
            {search.isFetching && <p role="status" className="text-sm text-white/45">Searching the ecosystem…</p>}
            {search.isError && (
              <p role="alert" className="text-sm text-amber-200">Search could not load. <button type="button" className="underline" onClick={() => void search.refetch()}>Retry</button></p>
            )}
            {!search.isFetching && !search.isError && (search.data?.results ?? []).length === 0 && <p className="text-sm text-white/45">No matches yet. Try “HTTP”, “shop”, or “help”.</p>}
            {(search.data?.results ?? []).map((hit) => (
              <Link key={`${hit.kind}-${hit.id}`} href={hit.href} className="block rounded-xl border border-white/10 p-3 hover:border-cyan-300/40">
                <p className="text-[10px] uppercase tracking-wider text-cyan-300">{hit.kind}</p>
                <p className="font-medium">{hit.title}</p>
                <p className="text-xs text-white/50">{hit.snippet}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#10141c] p-4">
          <div className="max-h-[42vh] space-y-3 overflow-y-auto" data-testid="hope-hub-chat">
            {messages.map((message) => (
              <div key={message.id} className={`rounded-2xl px-3 py-2 text-sm ${message.role === "user" ? "ml-8 bg-cyan-400/15" : "mr-8 bg-white/5"}`}>
                {message.content}
              </div>
            ))}
            {chat.isPending && (
              <div role="status" className="mr-8 rounded-2xl bg-white/5 px-3 py-2 text-sm text-white/45">
                HOPE is thinking…
              </div>
            )}
          </div>
          {pendingCart && (
            <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm" data-testid="hope-hub-cart-confirm">
              Add {pendingCart.quantity} × {pendingCart.title} to your cart?
              <div className="mt-2 flex gap-2">
                <Button size="sm" onClick={() => void confirmAdd()} disabled={confirmCart.isPending}>{confirmCart.isPending ? "Adding…" : "Confirm add"}</Button>
                <Button size="sm" variant="outline" onClick={() => setPendingCart(null)} disabled={confirmCart.isPending}>Cancel</Button>
              </div>
            </div>
          )}
          {error && (
            <div role="alert" className="mt-2 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">
              <p>{error}</p>
              <button type="button" className="mt-1 text-xs underline" onClick={() => void send(failedTextRef.current)}>Retry</button>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {chips.slice(0, 3).map((chip) => (
              <button key={chip} type="button" className="rounded-full border border-white/15 px-3 py-1 text-xs" onClick={() => void send(chip)}>{chip}</button>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send();
                }
              }}
              rows={2}
              className="bg-black/40"
              placeholder="Ask HOPE to search, compare, or explain"
              aria-label="Ask HOPE"
            />
            <Button onClick={() => void send()} disabled={chat.isPending || !input.trim()}>{chat.isPending ? "Sending…" : "Send"}</Button>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 p-4 text-sm" data-testid="hope-hub-history-controls">
          <p className="font-medium">Conversation history</p>
          <p className="mt-1 text-xs text-white/50">{user ? "Saved to your account unless you opt out." : "Guest history stays on this device session unless you opt out."}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={setPrefs.isPending} onClick={() => setPrefs.mutate({ historyEnabled: !(history.data?.prefs.historyEnabled ?? true) })}>
              {history.data?.prefs.historyEnabled === false ? "Turn history on" : "Turn history off"}
            </Button>
            <Button size="sm" variant="outline" disabled={setPrefs.isPending} onClick={() => setPrefs.mutate({ optedOut: true })}>Opt out</Button>
            <Button size="sm" variant="outline" disabled={deleteHistory.isPending} onClick={() => deleteHistory.mutate()}>{deleteHistory.isPending ? "Deleting…" : "Delete history"}</Button>
          </div>
          {historyError && <p role="alert" className="mt-2 text-xs text-amber-200">{historyError}</p>}
        </section>
      </div>
    </div>
  );
}
