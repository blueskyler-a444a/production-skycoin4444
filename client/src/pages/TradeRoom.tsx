import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  SIMULATED_BADGE,
  TRADE_ROOM_DISCLAIMER,
  TRADE_ROOM_HOST_NAME,
  TRADE_ROOM_INTERVALS,
  TRADE_ROOM_REACTIONS,
  TRADING_FOOTER_DISCLAIMER,
  formatPct,
  formatUsd,
  paperPerformanceReport,
  paperPerformanceInsights,
  type TradeInterval,
} from "@shared/trade-room";
import { macd, rsi } from "@/lib/tradeIndicators";
import { ensureVisitorId, readTradeRoomCache, writeTradeRoomCache } from "@/lib/tradeRoomLocal";

const CandleChart = lazy(() => import("@/components/trading/CandleChart").then((mod) => ({ default: mod.CandleChart })));

type SpeechRec = {
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  lang: string;
  interimResults: boolean;
};

function speakLine(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.02;
  window.speechSynthesis.speak(utterance);
}

const PANELS = ["chart", "ticket", "book", "watch", "news", "room", "ranks"] as const;
type PanelId = (typeof PANELS)[number];

export default function TradeRoom() {
  const { user } = useAuth();
  const search = useSearch();
  const cached = typeof window !== "undefined" ? readTradeRoomCache() : null;
  const initialSymbol = new URLSearchParams(search).get("symbol")?.toUpperCase() || "BTC";
  const [token, setToken] = useState<string | null>(cached?.token ?? null);
  const [handle, setHandle] = useState(cached?.handle ?? "guest");
  const [visitorId] = useState(() => cached?.visitorId ?? ensureVisitorId());
  const [symbol, setSymbol] = useState(initialSymbol);
  const [interval, setInterval] = useState<TradeInterval>("5m");
  const [tab, setTab] = useState<PanelId>("chart");
  const [panelOrder, setPanelOrder] = useState<PanelId[]>([...PANELS]);
  const [muted, setMuted] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [caption, setCaption] = useState("Sky Trader is warming up. Captions stay on even while muted.");
  const [qty, setQty] = useState("0.01");
  const [side, setSide] = useState<"long" | "short">("long");
  const [orderType, setOrderType] = useState<"market" | "limit" | "stop">("market");
  const [limitPrice, setLimitPrice] = useState("");
  const [stopPrice, setStopPrice] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [chatBody, setChatBody] = useState("");
  const [question, setQuestion] = useState("");
  const [custom, setCustom] = useState("");
  const [alertPrice, setAlertPrice] = useState("");
  const [showSma, setShowSma] = useState(true);
  const [showEma, setShowEma] = useState(false);
  const [showBands, setShowBands] = useState(false);
  const [listening, setListening] = useState(false);
  const [liveAccount, setLiveAccount] = useState<NonNullable<typeof snapshot.data>["account"]>(null);
  const lastHostId = useRef<string | null>(null);

  const start = trpc.tradeRoom.start.useMutation();
  const snapshot = trpc.tradeRoom.snapshot.useQuery({ token: token ?? undefined }, { refetchInterval: 5000, enabled: Boolean(token) });
  const candles = trpc.tradeRoom.candles.useQuery({ symbol, interval }, { refetchInterval: 15000 });
  const book = trpc.tradeRoom.book.useQuery({ symbol }, { refetchInterval: 8000 });
  const applyAccount = (result: { success: boolean; account?: NonNullable<typeof snapshot.data>["account"] }) => {
    if (result.success && result.account) setLiveAccount(result.account);
    void snapshot.refetch();
  };
  const order = trpc.tradeRoom.order.useMutation({ onSuccess: applyAccount });
  const close = trpc.tradeRoom.close.useMutation({ onSuccess: applyAccount });
  const cancel = trpc.tradeRoom.cancel.useMutation({ onSuccess: applyAccount });
  const reset = trpc.tradeRoom.reset.useMutation({ onSuccess: applyAccount });
  const heartbeat = trpc.tradeRoom.heartbeat.useMutation();
  const chat = trpc.tradeRoom.chat.useMutation({ onSuccess: () => { setChatBody(""); void snapshot.refetch(); } });
  const react = trpc.tradeRoom.react.useMutation({ onSuccess: () => snapshot.refetch() });
  const copy = trpc.tradeRoom.copy.useMutation({ onSuccess: () => snapshot.refetch() });
  const watchlist = trpc.tradeRoom.watchlist.useMutation({ onSuccess: () => snapshot.refetch() });
  const customSymbol = trpc.tradeRoom.customSymbol.useMutation({ onSuccess: () => { setCustom(""); void snapshot.refetch(); } });
  const alert = trpc.tradeRoom.alert.useMutation({ onSuccess: () => snapshot.refetch() });
  const ask = trpc.tradeRoom.ask.useMutation({
    onSuccess: (line) => {
      setCaption(line.caption);
      if (!muted) speakLine(line.text);
    },
  });
  const explain = trpc.tradeRoom.explain.useMutation({
    onSuccess: (line) => {
      setCaption(line.caption);
      if (!muted) speakLine(line.text);
    },
  });
  const charityPick = trpc.tradeRoom.charityPick.useMutation({ onSuccess: () => snapshot.refetch() });

  useEffect(() => {
    start.mutate(
      { token: cached?.token, handle: user?.name ?? cached?.handle },
      {
        onSuccess: (result) => {
          setToken(result.token);
          setHandle(result.account.handle);
          setLiveAccount(result.account);
          writeTradeRoomCache({ token: result.token, handle: result.account.handle, visitorId });
        },
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (!token) return;
    heartbeat.mutate({ visitorId, handle });
    const timer = window.setInterval(() => heartbeat.mutate({ visitorId, handle }), 12000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, handle, visitorId]);

  useEffect(() => {
    if (snapshot.data?.account) setLiveAccount(snapshot.data.account);
  }, [snapshot.data?.account]);
  const host = snapshot.data?.host;
  useEffect(() => {
    if (!host) return;
    setCaption(host.caption);
    if (host.id === lastHostId.current) return;
    lastHostId.current = host.id;
    if (!muted) {
      setSpeaking(true);
      speakLine(host.text);
      window.setTimeout(() => setSpeaking(false), 4200);
    }
  }, [host, muted]);

  const quote = snapshot.data?.board.quotes.find((row) => row.symbol === symbol);
  const quoteReady = quote?.price != null && !quote.stale && !quote.modeled;
  const orderBlockReason = !token
    ? "Starting your paper-trading session…"
    : snapshot.isError
      ? "Market snapshot failed to load. Refresh the board before placing a paper order."
      : quote?.modeled
        ? "This symbol uses modeled data. Paper orders are paused until a provider quote is available."
        : quote?.stale || quote?.price == null
          ? "A fresh provider quote is not available. Paper orders are paused."
          : null;
  const previewQty = Number(qty);
  const previewNotional = quote?.price != null && Number.isFinite(previewQty) && previewQty > 0
    ? previewQty * quote.price
    : null;
  const boardCheckedAt = snapshot.data?.board.fetchedAt
    ? new Date(snapshot.data.board.fetchedAt).toLocaleString()
    : "Not available";
  const marketHealth = snapshot.isError
    ? { label: "Feed unavailable", detail: "Latest market snapshot could not be loaded.", tone: "border-rose-300/40 bg-rose-300/10 text-rose-100" }
    : quote?.modeled
      ? { label: "Modeled data", detail: "This symbol is using modeled data; paper orders are paused.", tone: "border-amber-300/40 bg-amber-300/10 text-amber-100" }
      : quote?.stale || quote?.price == null
        ? { label: "Quote unavailable", detail: "Waiting for a fresh provider quote; paper orders are paused.", tone: "border-amber-300/40 bg-amber-300/10 text-amber-100" }
        : { label: "Quote available", detail: "Fresh provider quote received. Paper trading only.", tone: "border-emerald-300/40 bg-emerald-300/10 text-emerald-100" };
  const account = liveAccount ?? snapshot.data?.account ?? null;
  const closes = (candles.data?.candles ?? []).map((candle) => candle.close);
  const rsiNow = rsi(closes).at(-1);
  const macdNow = macd(closes);
  const speechSupported = typeof window !== "undefined" && Boolean((window as Window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition || (window as Window & { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition);
  const report = account?.report ?? (account ? paperPerformanceReport(account) : null);
  const performanceInsights = account ? paperPerformanceInsights(account) : null;
  const desktop = typeof window !== "undefined" && window.innerWidth >= 900;

  const watchQuotes = useMemo(() => {
    const list = account?.watchlist ?? ["BTC", "ETH", "SOL"];
    return (snapshot.data?.board.quotes ?? []).filter((row) => list.includes(row.symbol));
  }, [account?.watchlist, snapshot.data?.board.quotes]);

  const positionExposure = useMemo(() => {
    const positions = account?.positions ?? [];
    const quoteBySymbol = new Map((snapshot.data?.board.quotes ?? []).map((row) => [row.symbol, row]));
    const rows = positions.map((position) => {
      const price = quoteBySymbol.get(position.symbol)?.price;
      return {
        symbol: position.symbol,
        side: position.side,
        qty: position.qty,
        value: price == null ? null : Math.abs(position.qty * price),
      };
    });
    const knownTotal = rows.reduce((sum, row) => sum + (row.value ?? 0), 0);
    const missingCount = rows.filter((row) => row.value == null).length;
    return { rows, knownTotal, missingCount };
  }, [account?.positions, snapshot.data?.board.quotes]);

  function submitOrder() {
    if (!token) return;
    order.mutate({
      token,
      symbol,
      side,
      type: orderType,
      qty: Number(qty),
      limitPrice: orderType === "limit" ? Number(limitPrice) : undefined,
      stopPrice: orderType === "stop" ? Number(stopPrice) : undefined,
      stopLoss: stopLoss ? Number(stopLoss) : undefined,
      takeProfit: takeProfit ? Number(takeProfit) : undefined,
    });
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    if (!next && caption) {
      setSpeaking(true);
      speakLine(caption);
      window.setTimeout(() => setSpeaking(false), 4200);
    } else {
      window.speechSynthesis?.cancel();
      setSpeaking(false);
    }
  }

  function pushToTalk() {
    const Ctor = (window as Window & { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }).SpeechRecognition
      || (window as Window & { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (event) => {
      const said = event.results[0]?.[0]?.transcript?.trim();
      if (said) {
        setQuestion(said);
        ask.mutate({ visitorId, question: said });
      }
    };
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  }

  function movePanel(from: PanelId, to: PanelId) {
    setPanelOrder((current) => {
      const next = current.filter((id) => id !== from);
      const index = next.indexOf(to);
      next.splice(index, 0, from);
      return next;
    });
  }

  const chartPanel = (
    <section className="rounded-3xl border border-white/10 p-3" data-testid="trade-room-board">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-xs text-white/45">{quote?.name} · {quote?.quoteLabel} · {quote?.delayLabel}</p>
          <p className="text-3xl font-black">{formatUsd(quote?.price)}</p>
        </div>
        <p className={`text-sm font-bold ${(quote?.change24h ?? 0) >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{formatPct(quote?.change24h)}</p>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {TRADE_ROOM_INTERVALS.map((item) => (
          <button key={item} type="button" onClick={() => setInterval(item)} className={`h-9 rounded-lg px-3 text-xs ${interval === item ? "bg-white text-black" : "border border-white/10"}`}>{item}</button>
        ))}
        <button type="button" onClick={() => setShowSma((v) => !v)} className={`h-9 rounded-lg px-3 text-xs ${showSma ? "bg-amber-300 text-black" : "border border-white/10"}`}>SMA</button>
        <button type="button" onClick={() => setShowEma((v) => !v)} className={`h-9 rounded-lg px-3 text-xs ${showEma ? "bg-sky-300 text-black" : "border border-white/10"}`}>EMA</button>
        <button type="button" onClick={() => setShowBands((v) => !v)} className={`h-9 rounded-lg px-3 text-xs ${showBands ? "bg-violet-300 text-black" : "border border-white/10"}`}>BB</button>
      </div>
      <Suspense fallback={<div className="flex h-[260px] items-center text-xs text-white/40">Loading chart…</div>}>
        <CandleChart candles={candles.data?.candles ?? []} showSma={showSma} showEma={showEma} showBands={showBands} />
      </Suspense>
      <p className="mt-2 text-[11px] text-white/45">RSI {rsiNow == null ? "—" : rsiNow.toFixed(1)} · MACD {macdNow.line.at(-1) == null ? "—" : macdNow.line.at(-1)!.toFixed(4)} · Vol {quote?.volume ? Math.round(quote.volume).toLocaleString() : "—"}</p>
      <button type="button" className="mt-2 text-xs text-cyan-200 underline" onClick={() => explain.mutate({ visitorId, topic: `Explain RSI and MACD for ${symbol} using the current paper chart.` })}>Ask HOPE to explain these indicators</button>
    </section>
  );

  const ticketPanel = (
    <section className="rounded-3xl border border-white/10 p-3" data-testid="trade-room-ticket">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Paper ticket</p>
        <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-black text-black">{SIMULATED_BADGE}</span>
      </div>
      <p className="mt-1 text-xs text-white/45">{SIMULATED_BADGE} cash {formatUsd(account?.cash)} · equity {formatUsd(account?.equity)}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setSide("long")} className={`h-11 rounded-xl font-bold ${side === "long" ? "bg-emerald-300 text-black" : "border border-white/10"}`}>Long</button>
        <button type="button" onClick={() => setSide("short")} className={`h-11 rounded-xl font-bold ${side === "short" ? "bg-rose-300 text-black" : "border border-white/10"}`}>Short</button>
        {(["market", "limit", "stop"] as const).map((item) => (
          <button key={item} type="button" onClick={() => setOrderType(item)} className={`h-11 rounded-xl capitalize ${orderType === item ? "bg-white text-black" : "border border-white/10"}`}>{item}</button>
        ))}
      </div>
      <label className="mt-3 block text-xs text-white/50">Quantity
        <input value={qty} onChange={(e) => setQty(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-black/40 px-3" inputMode="decimal" />
      </label>
      {orderType === "limit" ? <input value={limitPrice} onChange={(e) => setLimitPrice(e.target.value)} placeholder="Limit price" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/40 px-3" /> : null}
      {orderType === "stop" ? <input value={stopPrice} onChange={(e) => setStopPrice(e.target.value)} placeholder="Stop price" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/40 px-3" /> : null}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <input value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} placeholder="Stop-loss" className="h-11 rounded-xl border border-white/10 bg-black/40 px-3" />
        <input value={takeProfit} onChange={(e) => setTakeProfit(e.target.value)} placeholder="Take-profit" className="h-11 rounded-xl border border-white/10 bg-black/40 px-3" />
      </div>
      <div className="mt-3 rounded-2xl border border-white/10 bg-black/30 p-3 text-xs" data-testid="trade-room-order-preview">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold">Order preview · {SIMULATED_BADGE}</span>
          <span className="text-white/50">{side.toUpperCase()} · {orderType.toUpperCase()}</span>
        </div>
        <p className="mt-2">Reference quote: <strong>{formatUsd(quote?.price)}</strong> · {quote?.source ? `Source: ${quote.source}` : "Source: not reported"}</p>
        <p className="mt-1 text-white/55">Board checked: {boardCheckedAt}</p>
        <p className="mt-1">Estimated notional: <strong>{previewNotional == null ? "Unavailable" : formatUsd(previewNotional)}</strong></p>
        {orderBlockReason ? <p className="mt-2 rounded-lg border border-amber-300/30 bg-amber-300/10 p-2 text-amber-100" role="status" data-testid="trade-room-order-block-reason">{orderBlockReason}</p> : <p className="mt-2 text-emerald-200" role="status">Fresh provider quote available. This preview is simulated and is not an execution price.</p>}
      </div>
      <button type="button" onClick={submitOrder} disabled={!token || !quoteReady || order.isPending || !Number.isFinite(previewQty) || previewQty <= 0} className="mt-3 h-12 w-full rounded-xl bg-amber-300 font-black text-black disabled:cursor-not-allowed disabled:opacity-40" data-testid="trade-room-submit">Place {SIMULATED_BADGE} {side} on {symbol}</button>
      {order.data && !order.data.success ? <p className="mt-2 text-sm text-amber-200">{order.data.message}</p> : null}
      <button type="button" onClick={() => token && reset.mutate({ token })} className="mt-2 h-11 w-full rounded-xl border border-white/10 text-sm">Daily reset paper book</button>
      <section className="mt-3 rounded-2xl border border-white/10 bg-black/30 p-3" data-testid="trade-room-exposure">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold">Open exposure monitor</p>
          <span className="text-[10px] text-white/45">SIMULATED</span>
        </div>
        <p className="mt-2 text-lg font-black">{formatUsd(positionExposure.knownTotal)}</p>
        <p className="text-[10px] text-white/45">Known market value of open paper positions</p>
        {positionExposure.missingCount > 0 ? <p className="mt-2 text-xs text-amber-200" role="status">{positionExposure.missingCount} position quote(s) unavailable; total exposure is incomplete.</p> : null}
        {positionExposure.rows.length === 0 ? <p className="mt-2 text-xs text-white/45">No open paper positions.</p> : (
          <div className="mt-2 space-y-2">
            {positionExposure.rows.map((row, index) => {
              const share = row.value != null && positionExposure.knownTotal > 0 ? row.value / positionExposure.knownTotal : 0;
              return (
                <div key={`${row.symbol}-${row.side}-${index}`} className="text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span>{row.symbol} · {row.side} · {row.qty}</span>
                    <span>{row.value == null ? "Quote unavailable" : formatUsd(row.value)}</span>
                  </div>
                  {row.value != null ? <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-300" style={{ width: `${Math.min(100, share * 100)}%` }} /></div> : null}
                  {share >= 0.5 ? <p className="mt-1 text-[10px] text-amber-200">Concentrated: at least half of known exposure is in this position.</p> : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
      <div className="mt-3 space-y-1">
        {(account?.positions ?? []).map((position) => (
          <div key={position.id} className="flex items-center justify-between text-xs">
            <span>{SIMULATED_BADGE} {position.side} {position.qty} {position.symbol}</span>
            <button type="button" className="rounded-lg border border-white/10 px-2 py-1" onClick={() => token && close.mutate({ token, positionId: position.id })}>Close</button>
          </div>
        ))}
        {(account?.orders ?? []).filter((row) => row.status === "open").map((row) => (
          <div key={row.id} className="flex items-center justify-between text-xs">
            <span>{row.type} {row.side} {row.qty} {row.symbol}</span>
            <button type="button" className="rounded-lg border border-white/10 px-2 py-1" onClick={() => token && cancel.mutate({ token, orderId: row.id })}>Cancel</button>
          </div>
        ))}
      </div>
    </section>
  );

  const bookPanel = (
    <section className="rounded-3xl border border-white/10 p-3">
      <p className="text-sm font-semibold">Order book</p>
      {book.data ? (
        <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
          <div>{book.data.bids.map((row) => <p key={`b-${row.price}`} className="text-emerald-300">{row.price} · {row.size}</p>)}</div>
          <div>{book.data.asks.map((row) => <p key={`a-${row.price}`} className="text-rose-300">{row.price} · {row.size}</p>)}</div>
          <p className="col-span-2 text-[10px] text-white/35">{book.data.source}</p>
        </div>
      ) : <p className="mt-2 text-xs text-white/40">No free real order book for this symbol. Depth is omitted rather than simulated.</p>}
    </section>
  );

  const watchPanel = (
    <section className="rounded-3xl border border-white/10 p-3">
      <p className="text-sm font-semibold">Watchlist</p>
      <div className="mt-2 flex gap-2">
        <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Add ticker" className="h-10 flex-1 rounded-xl border border-white/10 bg-black/40 px-3 text-sm" />
        <button type="button" className="h-10 rounded-xl border border-white/10 px-3 text-xs" onClick={() => token && custom && customSymbol.mutate({ token, symbol: custom })}>Add</button>
      </div>
      {watchQuotes.map((row) => (
        <button key={row.symbol} type="button" onClick={() => setSymbol(row.symbol)} className="mt-2 flex w-full justify-between text-xs">
          <span>{row.symbol}</span><span>{formatUsd(row.price)}</span>
        </button>
      ))}
      <div className="mt-3 flex gap-2">
        <input value={alertPrice} onChange={(e) => setAlertPrice(e.target.value)} placeholder="Alert price" className="h-10 flex-1 rounded-xl border border-white/10 bg-black/40 px-3 text-sm" />
        <button type="button" className="h-10 rounded-xl border border-white/10 px-3 text-xs" onClick={() => token && alertPrice && alert.mutate({ token, symbol, direction: "above", price: Number(alertPrice) })}>Alert</button>
      </div>
    </section>
  );

  const newsPanel = (
    <section className="rounded-3xl border border-white/10 p-3">
      <p className="text-sm font-semibold">Market news</p>
      {(snapshot.data?.news.items ?? []).slice(0, 6).map((item) => (
        <a key={item.id} href={item.url} target="_blank" rel="noreferrer" className="mt-2 block text-xs text-cyan-100 underline">{item.title}</a>
      ))}
      <p className="mt-2 text-[10px] text-white/35">{snapshot.data?.news.attribution}</p>
      {(snapshot.data?.flags ?? []).map((flag) => <p key={flag.note} className="mt-1 text-[11px] text-amber-200">{flag.note}</p>)}
      <button type="button" className="mt-2 text-xs text-cyan-200 underline" onClick={() => explain.mutate({ visitorId, topic: "Summarize the latest market news headlines for education only." })}>Ask HOPE to summarize news</button>
    </section>
  );

  const roomPanel = (
    <section className="space-y-3" data-testid="trade-room-chat">
      <div className="max-h-72 space-y-2 overflow-y-auto rounded-3xl border border-white/10 p-3">
        {(snapshot.data?.chat ?? []).map((message) => (
          <div key={message.id} className="rounded-2xl bg-white/5 p-2">
            <p className="text-[11px] text-white/40">{message.handle}</p>
            <p className="text-sm">{message.body}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {TRADE_ROOM_REACTIONS.map((emoji) => (
                <button key={emoji} type="button" className="rounded-full border border-white/10 px-2 py-0.5 text-xs" onClick={() => react.mutate({ messageId: message.id, emoji })}>{emoji}</button>
              ))}
              {message.tradeId && token ? <button type="button" className="rounded-full bg-emerald-300/20 px-2 py-0.5 text-xs" onClick={() => copy.mutate({ token, tradeId: message.tradeId! })}>Copy this trade</button> : null}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={chatBody} onChange={(e) => setChatBody(e.target.value)} className="h-11 flex-1 rounded-xl border border-white/10 bg-black/40 px-3 text-sm" placeholder="Talk paper, not real orders" />
        <button type="button" className="h-11 rounded-xl bg-white px-4 text-sm font-bold text-black" onClick={() => token && chatBody.trim() && chat.mutate({ token, body: chatBody })}>Send</button>
      </div>
    </section>
  );

  const ranksPanel = (
    <section className="space-y-3" data-testid="trade-room-leaderboard">
      <div className="rounded-3xl border border-white/10 p-3">
        <p className="text-sm font-semibold">Performance · {SIMULATED_BADGE}</p>
        <p className="mt-1 text-xs text-white/55">Win rate {report?.winRate ?? 0}% · P&L {formatUsd(report?.realizedPnl)} · Drawdown {formatUsd(report?.maxDrawdown)}</p>
        <button type="button" className="mt-2 text-xs text-cyan-200 underline" onClick={() => explain.mutate({ visitorId, topic: "Write a short educational performance report for this paper book. Do not promise profits." })}>Ask HOPE for an educational report</button>
      </div>
      <div className="rounded-3xl border border-white/10 p-3" data-testid="trade-room-performance-insights">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold">Performance breakdown</p>
          <span className="text-[10px] text-white/45">{SIMULATED_BADGE}</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
          <div><p className="text-white/45">Closed fills</p><p className="mt-1 text-base font-bold">{performanceInsights?.sampleSize ?? 0}</p></div>
          <div><p className="text-white/45">Gross profit</p><p className="mt-1 text-base font-bold text-emerald-200">{formatUsd(performanceInsights?.grossProfit)}</p></div>
          <div><p className="text-white/45">Gross loss</p><p className="mt-1 text-base font-bold text-rose-200">{formatUsd(performanceInsights?.grossLoss)}</p></div>
          <div><p className="text-white/45">Profit factor</p><p className="mt-1 text-base font-bold">{performanceInsights?.profitFactor == null ? "N/A" : performanceInsights.profitFactor.toFixed(2)}</p></div>
          <div><p className="text-white/45">Average win / loss</p><p className="mt-1 font-bold">{formatUsd(performanceInsights?.averageWin)} / {formatUsd(performanceInsights?.averageLoss)}</p></div>
          <div><p className="text-white/45">Best / worst fill</p><p className="mt-1 font-bold">{formatUsd(performanceInsights?.bestTrade)} / {formatUsd(performanceInsights?.worstTrade)}</p></div>
        </div>
        <p className="mt-3 text-xs text-white/55">Current streak: {performanceInsights?.currentStreak.count ?? 0} {performanceInsights?.currentStreak.kind ?? "none"}{(performanceInsights?.currentStreak.count ?? 0) === 1 ? "" : "s"}. Based on up to the 80 most recent recorded fills; historical sample limits apply.</p>
      </div>
      <div className="rounded-3xl border border-white/10 p-3">
        <p className="text-sm font-semibold">Daily paper P&L</p>
        {(snapshot.data?.dayBoard.rows ?? []).map((row) => (
          <p key={`d-${row.handle}`} className="mt-1 flex justify-between text-xs"><span>{row.rank}. {row.handle}</span><span>{formatUsd(row.pnl)}</span></p>
        ))}
      </div>
      <div className="rounded-3xl border border-white/10 p-3">
        <p className="text-sm font-semibold">Weekly paper P&L</p>
        {(snapshot.data?.weekBoard.rows ?? []).map((row) => (
          <p key={`w-${row.handle}`} className="mt-1 flex justify-between text-xs"><span>{row.rank}. {row.handle}</span><span>{formatUsd(row.pnl)}</span></p>
        ))}
      </div>
      <div className="rounded-3xl border border-rose-300/20 p-3" data-testid="trade-room-charity">
        <p className="text-sm font-semibold">Charity pot spotlight</p>
        {"causeName" in (snapshot.data?.charity ?? {}) && snapshot.data?.charity && "causeName" in snapshot.data.charity && snapshot.data.charity.causeName ? (
          <p className="mt-2 text-sm text-rose-100">{snapshot.data.charity.handle} picked {snapshot.data.charity.causeName}</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {(snapshot.data?.charity && "causes" in snapshot.data.charity ? snapshot.data.charity.causes : []).map((cause) => (
              <button key={cause.id} type="button" className="rounded-full border border-white/10 px-3 py-1 text-xs" onClick={() => token && charityPick.mutate({ token, causeId: cause.id })}>{cause.name}</button>
            ))}
          </div>
        )}
      </div>
    </section>
  );

  const panelMap: Record<PanelId, ReactNode> = {
    chart: chartPanel,
    ticket: ticketPanel,
    book: bookPanel,
    watch: watchPanel,
    news: newsPanel,
    room: roomPanel,
    ranks: ranksPanel,
  };

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white" data-testid="trade-room">
      <div className="sticky top-0 z-30 border-b border-amber-300/30 bg-amber-400/15 px-3 py-2 text-center text-[11px] font-semibold text-amber-100" data-testid="trade-room-banner">
        {TRADE_ROOM_DISCLAIMER}
      </div>
      <div className="mx-auto max-w-6xl px-3 pt-3">
        <div role="status" aria-live="polite" className={`rounded-2xl border px-3 py-3 ${marketHealth.tone}`} data-testid="trade-room-data-health">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-current" />
              <p className="text-xs font-bold">{symbol} · {marketHealth.label}</p>
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wide">Paper trading only</span>
          </div>
          <p className="mt-1 text-[11px] opacity-80">{marketHealth.detail}</p>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] opacity-70">
            <span>{quote?.source ? `Source: ${quote.source}` : "Source: not reported"}</span>
            <span>{snapshot.data?.board.fetchedAt ? `Last board check: ${new Date(snapshot.data.board.fetchedAt).toLocaleTimeString()}` : "Last board check: waiting"}</span>
            <span>{snapshot.data?.board.stale ? "Provider warning reported" : "Provider check status shown above"}</span>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl space-y-4 px-3 py-4 pb-36">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.24em] text-emerald-300">SKY TRADING CENTER · TRADE ROOM</p>
            <h1 className="mt-1 text-2xl font-black sm:text-4xl">Paper terminal with Sky Trader.</h1>
            <p className="mt-1 text-xs text-white/50"><Link href="/crypto" className="underline">Back to Crypto hub</Link> · every balance is {SIMULATED_BADGE}</p>
          </div>
          <div className="rounded-2xl border border-white/10 px-3 py-2 text-right" data-testid="trade-room-presence">
            <p className="text-[10px] uppercase tracking-wide text-white/40">In room</p>
            <p className="text-lg font-black">{snapshot.data?.presence ?? 1}</p>
          </div>
        </div>

        <section className="rounded-3xl border border-emerald-300/20 bg-black/30 p-3" data-testid="sky-trader-host">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold">{TRADE_ROOM_HOST_NAME} · HOPE desk</p>
              <p className="text-[11px] text-white/45">{muted ? "Muted · tap to hear the desk" : speaking ? "Speaking" : "Voice on"}</p>
            </div>
            <button type="button" onClick={toggleMute} className="h-11 rounded-xl bg-emerald-300 px-4 text-sm font-black text-black" data-testid="trade-room-unmute" aria-pressed={!muted}>
              {muted ? "Tap to unmute" : "Mute host"}
            </button>
          </div>
          <p className="mt-3 rounded-2xl bg-white/5 p-3 text-sm leading-relaxed text-emerald-50" data-testid="trade-room-captions" aria-live="polite">{caption}</p>
          <div className="mt-3 flex gap-2">
            <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask Sky Trader about the paper board" className="h-11 flex-1 rounded-xl border border-white/10 bg-black/40 px-3 text-sm" aria-label="Ask Sky Trader" />
            <button type="button" className="h-11 rounded-xl border border-white/15 px-3 text-sm" onClick={() => question.trim() && ask.mutate({ visitorId, question })}>Ask</button>
            <button type="button" className="h-11 rounded-xl border border-white/15 px-3 text-sm disabled:opacity-40" onClick={pushToTalk} disabled={!speechSupported} data-testid="trade-room-ptt">{listening ? "Listening" : "Talk"}</button>
          </div>
        </section>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {(snapshot.data?.board.quotes ?? []).slice(0, 24).map((row) => (
            <button key={row.symbol} type="button" onClick={() => setSymbol(row.symbol)} className={`h-10 shrink-0 rounded-full px-3 text-xs font-bold ${symbol === row.symbol ? "bg-emerald-300 text-black" : "border border-white/10"}`}>{row.symbol}</button>
          ))}
        </div>

        <nav aria-label="Trading panels" className="sticky top-10 z-20 -mx-3 flex gap-1 overflow-x-auto border-y border-white/10 bg-slate-950/95 px-3 py-2 text-xs font-semibold backdrop-blur lg:hidden" data-testid="trade-room-mobile-tabs">
          {PANELS.map((id) => (
            <button key={id} type="button" onClick={() => setTab(id)} aria-pressed={tab === id} className={`min-h-11 shrink-0 rounded-xl px-4 capitalize focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${tab === id ? "bg-white text-black" : "border border-white/10 text-white/75"}`}>{id}</button>
          ))}
        </nav>

        <div className="lg:hidden">{panelMap[tab]}</div>
        <div className="hidden gap-3 lg:grid lg:grid-cols-2">
          {panelOrder.map((id) => (
            <div
              key={id}
              draggable={desktop}
              onDragStart={(event) => event.dataTransfer.setData("text/plain", id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => movePanel(event.dataTransfer.getData("text/plain") as PanelId, id)}
              className="min-w-0"
            >
              <p className="mb-1 cursor-grab text-[10px] uppercase tracking-wide text-white/30">Drag {id}</p>
              {panelMap[id]}
            </div>
          ))}
        </div>

        <p className="text-center text-[11px] text-white/35">{snapshot.data?.board.attribution}</p>
        <p className="text-center text-[11px] text-amber-100" data-testid="trading-footer-disclaimer">{TRADING_FOOTER_DISCLAIMER}</p>
      </div>
    </div>
  );
}
