import { useEffect, useRef } from "react";
import { bollinger, ema, sma } from "@/lib/tradeIndicators";

type Candle = { t: number; open: number; high: number; low: number; close: number; volume: number };

export function CandleChart({
  candles,
  showSma,
  showEma,
  showBands,
}: {
  candles: Candle[];
  showSma: boolean;
  showEma: boolean;
  showBands: boolean;
}) {
  const host = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = host.current;
    if (!el || candles.length === 0) return;
    let disposed = false;
    let chart: { remove: () => void } | null = null;
    void import("lightweight-charts").then((mod) => {
      if (disposed || !host.current) return;
      const instance = mod.createChart(host.current, {
        height: 260,
        layout: { background: { color: "transparent" }, textColor: "#cbd5e1" },
        grid: { vertLines: { color: "rgba(255,255,255,0.06)" }, horzLines: { color: "rgba(255,255,255,0.06)" } },
        rightPriceScale: { borderVisible: false },
        timeScale: { borderVisible: false },
      });
      chart = instance;
      const series = instance.addSeries(mod.CandlestickSeries, {
        upColor: "#34d399",
        downColor: "#fb7185",
        borderVisible: false,
        wickUpColor: "#34d399",
        wickDownColor: "#fb7185",
      });
      series.setData(candles.map((candle) => ({
        time: Math.floor(candle.t / 1000) as never,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      })));
      const closes = candles.map((candle) => candle.close);
      const times = candles.map((candle) => Math.floor(candle.t / 1000));
      const addLine = (values: Array<number | null>, color: string) => {
        const line = instance.addSeries(mod.LineSeries, { color, lineWidth: 1, priceLineVisible: false, lastValueVisible: false });
        line.setData(values.flatMap((value, index) => (value == null ? [] : [{ time: times[index] as never, value }])));
      };
      if (showSma) addLine(sma(closes, 10), "#fbbf24");
      if (showEma) addLine(ema(closes, 10), "#38bdf8");
      if (showBands) {
        const bands = bollinger(closes, 20);
        addLine(bands.map((band) => band.upper), "#a78bfa");
        addLine(bands.map((band) => band.lower), "#a78bfa");
      }
      instance.timeScale().fitContent();
    });
    return () => {
      disposed = true;
      chart?.remove();
    };
  }, [candles, showSma, showEma, showBands]);

  if (candles.length === 0) {
    return <div className="flex h-[260px] items-center justify-center text-xs text-white/40">Waiting for candles…</div>;
  }
  return <div ref={host} className="h-[260px] w-full" data-testid="trading-candle-chart" />;
}
