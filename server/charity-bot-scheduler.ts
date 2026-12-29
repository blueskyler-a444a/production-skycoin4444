import { nextCharityBotDelayMs } from "@shared/charity-bot";
import { log } from "./_core/structured-log";
import { charityBotTick, getCharityBotEnabled, scheduleNextCharityBotHand } from "./charity-bot-store";

let timer: ReturnType<typeof setTimeout> | null = null;
let started = false;
let running = false;

async function tick() {
  if (running) return;
  running = true;
  try {
    if (!(await getCharityBotEnabled())) return;
    const result = await charityBotTick();
    if ("live" in result && result.live?.phase === "settled") {
      scheduleNextCharityBotHand(nextCharityBotDelayMs());
    }
  } catch (error) {
    log("error", "charitybot.tick_failed", { message: error instanceof Error ? error.message : String(error) });
  } finally {
    running = false;
  }
}

function scheduleNext() {
  if (!started) return;
  timer = setTimeout(() => {
    void tick().finally(() => scheduleNext());
  }, 8_000);
  if (typeof timer.unref === "function") timer.unref();
}

export function startCharityBotScheduler() {
  if (started) return;
  if (process.env.CHARITY_BOT_SCHEDULER === "0") return;
  started = true;
  scheduleNextCharityBotHand(12_000 + Math.floor(Math.random() * 18_000));
  log("info", "charitybot.scheduler_armed", {
    envEnabled: process.env.ENABLE_CHARITY_BOT === "true",
  });
  scheduleNext();
}

export function stopCharityBotScheduler() {
  started = false;
  if (timer) clearTimeout(timer);
  timer = null;
}

export function charityBotSchedulerState() {
  return { started, running };
}
