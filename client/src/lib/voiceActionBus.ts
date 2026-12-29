/**
 * Lightweight event bus so voice / Hawking controls can drive
 * /gaming wager UI and /dating Spoil / Tip / Raffle actions.
 */

export type VoiceActionMap = {
  "gaming:bet": { amount: number };
  "gaming:play": { kind: "roll" | "spin" | "flip" | "play" | "drop" };
  "gaming:action": { action: "cash-out" | "switch-game" | "check-balance" | "claim-bonus" };
  "dating:focus": { focus?: "raffle" | "spoil" | "tip" };
  "dating:prepare": { kind: "tip" | "spoil" | "raffle"; amount: number };
  "dating:confirm": Record<string, never>;
  "a11y:announce": { text: string };
  "easter:open": { eggKey: "kids" | "kaylee" | "summer" | "alexis" | "luna" };
};

type Handler<K extends keyof VoiceActionMap> = (payload: VoiceActionMap[K]) => void;

class VoiceActionBus {
  private listeners = new Map<string, Set<(payload: unknown) => void>>();

  on<K extends keyof VoiceActionMap>(event: K, handler: Handler<K>): () => void {
    const set = this.listeners.get(event) ?? new Set();
    set.add(handler as (payload: unknown) => void);
    this.listeners.set(event, set);
    return () => {
      set.delete(handler as (payload: unknown) => void);
    };
  }

  emit<K extends keyof VoiceActionMap>(event: K, payload: VoiceActionMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const handler of set) handler(payload);
  }
}

export const voiceActionBus = new VoiceActionBus();
