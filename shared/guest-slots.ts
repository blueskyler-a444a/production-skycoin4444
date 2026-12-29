/** 3-reel and 5-reel demo slots with a modeled charity share. */

export const SLOT_SKINS = [
  { id: "sky-neon", title: "Sky Neon", symbols: ["7", "BAR", "SKY", "♥", "★"] },
  { id: "charity-gold", title: "Charity Gold", symbols: ["7", "POT", "HOPE", "◆", "★"] },
  { id: "midnight-felt", title: "Midnight Felt", symbols: ["7", "BAR", "ACE", "♣", "♠"] },
] as const;

export type SlotSkinId = (typeof SLOT_SKINS)[number]["id"];
export type SlotReelCount = 3 | 5;

export const SLOT_CHARITY_SHARE_BPS = 1000;
export const SLOT_JACKPOT_CONTRIBUTION = 1;
export const SLOT_FIVE_REEL_JACKPOT_SHARE = 0.25;

export function isSlotSkinId(value: string): value is SlotSkinId {
  return SLOT_SKINS.some((skin) => skin.id === value);
}

export function slotSkin(id?: string) {
  return SLOT_SKINS.find((skin) => skin.id === id) ?? SLOT_SKINS[0]!;
}

function symbolAt(digest: string, index: number, symbols: readonly string[]) {
  const slice = digest.slice((index * 8) % Math.max(8, digest.length - 7), ((index * 8) % Math.max(8, digest.length - 7)) + 8) || digest.slice(0, 8);
  const roll = Number.parseInt(slice, 16) >>> 0;
  return symbols[roll % symbols.length]!;
}

export function modeledCharityShare(wager: number) {
  return Math.max(0, Math.floor((wager * SLOT_CHARITY_SHARE_BPS) / 10_000));
}

export function resolveCasinoSlots(digest: string, reels: SlotReelCount, skinId?: string) {
  const skin = slotSkin(skinId);
  const symbols = Array.from({ length: reels }, (_, index) => symbolAt(digest, index, skin.symbols));
  const jackpotSymbol = skin.symbols[2]!;
  const seven = skin.symbols[0]!;
  const allMatch = symbols.every((symbol) => symbol === symbols[0]);
  const leftThree = symbols[0] === symbols[1] && symbols[1] === symbols[2];
  const fourMatch = reels === 5 && symbols.slice(0, 4).every((symbol) => symbol === symbols[0]);
  const near = !allMatch && (leftThree || symbols.filter((symbol) => symbol === symbols[0]).length >= 2);
  let payoutMultiplier = 0;
  let jackpotHit = false;
  if (reels === 3) {
    if (allMatch) payoutMultiplier = symbols[0] === seven ? 8 : symbols[0] === jackpotSymbol ? 6 : 4;
  } else if (allMatch && symbols[0] === jackpotSymbol) {
    jackpotHit = true;
    payoutMultiplier = 20;
  } else if (allMatch) {
    payoutMultiplier = symbols[0] === seven ? 16 : 10;
  } else if (fourMatch) {
    payoutMultiplier = 6;
  } else if (leftThree) {
    payoutMultiplier = 3;
  }
  return {
    outcome: `slots${reels}:${skin.id}:${symbols.join("-")}${near ? ":near" : ""}${jackpotHit ? ":jackpot" : ""}`,
    won: payoutMultiplier > 0 || jackpotHit,
    payoutMultiplier,
    reels: symbols,
    reelCount: reels,
    skin: skin.id,
    near,
    jackpotHit,
    charityShareBps: SLOT_CHARITY_SHARE_BPS,
  };
}

export function slotsJackpotAward(meter: number) {
  return Math.max(0, Math.floor(meter * SLOT_FIVE_REEL_JACKPOT_SHARE));
}
