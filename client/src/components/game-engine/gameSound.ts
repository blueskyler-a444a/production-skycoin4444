import { Howl, Howler } from "howler";
import { readMutePreference } from "@/lib/guestPlay";

const sprites = {
  click: new Howl({ src: ["/sounds/click.wav"], volume: 0.4, preload: true }),
  chip: new Howl({ src: ["/sounds/chip.wav"], volume: 0.4, preload: true }),
  spin: new Howl({ src: ["/sounds/spin.wav"], volume: 0.35, preload: true }),
  win: new Howl({ src: ["/sounds/win.wav"], volume: 0.45, preload: true }),
  lose: new Howl({ src: ["/sounds/lose.wav"], volume: 0.4, preload: true }),
  tick: new Howl({ src: ["/sounds/tick.wav"], volume: 0.25, preload: true }),
};

export type GameSound = keyof typeof sprites;

export function setGameMuted(muted: boolean) {
  Howler.mute(muted);
}

export function playGameSound(kind: GameSound, enabled = !readMutePreference()) {
  if (!enabled) return;
  Howler.mute(false);
  sprites[kind].play();
}
