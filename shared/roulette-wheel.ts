import { EUROPEAN_WHEEL } from "./guest-roulette";

export const ROULETTE_POCKETS = EUROPEAN_WHEEL.length;

export function roulettePocketAngle(pocketIndex: number): number {
  return -((pocketIndex + 0.5) / ROULETTE_POCKETS) * Math.PI * 2;
}

export function rouletteLandingRotation(pocketIndex: number, extraTurns = 4): number {
  return extraTurns * Math.PI * 2 + roulettePocketAngle(pocketIndex);
}
