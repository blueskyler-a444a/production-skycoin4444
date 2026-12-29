export function sma(values: number[], period: number): Array<number | null> {
  return values.map((_, index) => {
    if (index + 1 < period) return null;
    const slice = values.slice(index + 1 - period, index + 1);
    return slice.reduce((sum, value) => sum + value, 0) / period;
  });
}

export function ema(values: number[], period: number): Array<number | null> {
  const k = 2 / (period + 1);
  const out: Array<number | null> = [];
  let prev: number | null = null;
  values.forEach((value, index) => {
    if (index + 1 < period) {
      out.push(null);
      return;
    }
    if (prev == null) {
      prev = values.slice(0, period).reduce((sum, item) => sum + item, 0) / period;
      out.push(prev);
      return;
    }
    prev = value * k + prev * (1 - k);
    out.push(prev);
  });
  return out;
}

export function rsi(values: number[], period = 14): Array<number | null> {
  const out: Array<number | null> = values.map(() => null);
  if (values.length <= period) return out;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i += 1) {
    const diff = values[i]! - values[i - 1]!;
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < values.length; i += 1) {
    const diff = values[i]! - values[i - 1]!;
    avgGain = (avgGain * (period - 1) + Math.max(diff, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-diff, 0)) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

export function macd(values: number[]) {
  const fast = ema(values, 12);
  const slow = ema(values, 26);
  const line = values.map((_, index) => (fast[index] != null && slow[index] != null ? fast[index]! - slow[index]! : null));
  const compact = line.map((value) => value ?? 0);
  const signal = ema(compact, 9);
  return { line, signal, hist: line.map((value, index) => (value != null && signal[index] != null ? value - signal[index]! : null)) };
}

export function bollinger(values: number[], period = 20) {
  const mid = sma(values, period);
  return values.map((_, index) => {
    if (mid[index] == null) return { mid: null, upper: null, lower: null };
    const slice = values.slice(index + 1 - period, index + 1);
    const mean = mid[index]!;
    const variance = slice.reduce((sum, value) => sum + (value - mean) ** 2, 0) / period;
    const sd = Math.sqrt(variance);
    return { mid: mean, upper: mean + 2 * sd, lower: mean - 2 * sd };
  });
}
