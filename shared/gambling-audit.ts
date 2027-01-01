/** Legacy gambling audit: canonical inventory of disabled wagering surfaces. */
export const DISABLED_WAGERING_ROUTES = [
  "/casino", "/arcade", "/fair", "/live/charity-bot",
  "/game/crash", "/game/slots", "/game/blackjack", "/game/video-poker",
  "/game/dice", "/game/roulette", "/game/plinko", "/game/coinflip",
  "/game/doge-moon", "/game/doge-flip", "/game/doge-plinko",
  "/game/trump-flip", "/game/trump-plinko", "/game/mines", "/game/limbo",
  "/game/hilo", "/game/keno", "/game/towers", "/game/wheel", "/game/diamonds",
] as const;

export const WAGERING_REDIRECT = "/play";
export const GAMBLING_AUDIT = {
  wageringEnabled: false,
  cashOutEnabled: false,
  chipPurchasesEnabled: false,
  redirect: WAGERING_REDIRECT,
  preserved: ["/play", "/games", "/gaming", "/trade-room", "/living"],
  api: "guestPlay mutations fail closed FORBIDDEN; read-only state/history/verify kept for audit",
} as const;

export function isDisabledWageringRoute(path: string): boolean {
  return (DISABLED_WAGERING_ROUTES as readonly string[]).includes(path);
}
export function gamblingAuditIssues(): string[] {
  const issues: string[] = [];
  if (GAMBLING_AUDIT.wageringEnabled) issues.push("wagering enabled");
  if (GAMBLING_AUDIT.cashOutEnabled) issues.push("cash-out enabled");
  if (DISABLED_WAGERING_ROUTES.length < 20) issues.push("inventory incomplete");
  return issues;
}
