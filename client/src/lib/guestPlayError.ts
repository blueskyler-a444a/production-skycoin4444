const FRIENDLY_FALLBACK = "That round could not settle. Check your bet and try again.";

function rawErrorText(error: unknown): string {
  if (!error) return "";
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error && "message" in error && typeof (error as { message: unknown }).message === "string") {
    return (error as { message: string }).message;
  }
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

export function friendlyGuestPlayError(error: unknown, fallback = FRIENDLY_FALLBACK): string {
  const text = rawErrorText(error);
  if (!text) return fallback;
  if (/picks|keno|too small|array must contain at least|expected array to have >=\s*1/i.test(text)) {
    return "Pick at least 1 Keno number before playing.";
  }
  if (/wager|chips/i.test(text) && /not enough|insufficient|exceed/i.test(text)) {
    return "Not enough demo chips for that wager.";
  }
  if (/cooling down|try again in \d+ second/i.test(text)) {
    return text;
  }
  if (/daily cap|session timer/i.test(text)) {
    return "That reminder is optional. You can keep playing.";
  }
  if (/token|session expired|guest play/i.test(text) && /invalid|expired|missing/i.test(text)) {
    return "Guest play needs a refresh. Reload the page to open a new demo session.";
  }
  if (/400|bad[_ ]request|invalid input|zod|too_small|too_big|invalid_type/i.test(text)) {
    return fallback;
  }
  if (text.length > 180 || text.startsWith("[") || text.startsWith("{")) return fallback;
  return text;
}
