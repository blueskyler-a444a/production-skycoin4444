import { COMMUNITY_CAUSES, type CommunityCauseId } from "./good-karma";
import { SKY444T_TOKEN } from "./sky444t-treasury";

export const CHARITY_PLEDGE_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Calculator results are modeled illustrations from published per-credit rates. They are not verified meals, mentorship hours, shelter days, or clean-water deliveries, and they are not cash donations.`;

export const CHARITY_PLEDGE_MIN = 1;
export const CHARITY_PLEDGE_MAX = 10_000;
export const CHARITY_PLEDGE_DEFAULT_AMOUNT = 25;

export type CharityPledgeCause = (typeof COMMUNITY_CAUSES)[number];

export function clampPledgeAmount(value: number) {
  if (!Number.isFinite(value)) return CHARITY_PLEDGE_DEFAULT_AMOUNT;
  return Math.min(CHARITY_PLEDGE_MAX, Math.max(CHARITY_PLEDGE_MIN, Math.round(value)));
}

export function resolvePledgeCause(causeId: string | null | undefined): CharityPledgeCause {
  return COMMUNITY_CAUSES.find((cause) => cause.id === causeId) ?? COMMUNITY_CAUSES[1];
}

export function computeCharityPledgeImpact(amountSky444t: number, causeId: string | null | undefined) {
  const amount = clampPledgeAmount(amountSky444t);
  const cause = resolvePledgeCause(causeId);
  const modeledUnits = Math.round(amount * cause.perSky444t * 100) / 100;
  const modeledUsd = Math.round(amount * SKY444T_TOKEN.utilityCreditUsd * 100) / 100;
  return {
    amountSky444t: amount,
    causeId: cause.id as CommunityCauseId,
    causeName: cause.name,
    unit: cause.unit,
    perSky444t: cause.perSky444t,
    modeledUnits,
    modeledUsd,
    tokenLabel: "SKY444T testnet utility credit",
    disclaimer: CHARITY_PLEDGE_DISCLAIMER,
  };
}

export function parsePledgeSearch(search: string) {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const amount = clampPledgeAmount(Number(params.get("amount") ?? CHARITY_PLEDGE_DEFAULT_AMOUNT));
  const cause = resolvePledgeCause(params.get("cause"));
  return computeCharityPledgeImpact(amount, cause.id);
}

export function buildPledgeSharePath(amountSky444t: number, causeId: string) {
  const impact = computeCharityPledgeImpact(amountSky444t, causeId);
  const params = new URLSearchParams({
    amount: String(impact.amountSky444t),
    cause: impact.causeId,
  });
  return `/karma?${params.toString()}`;
}

export function buildPledgeShareText(amountSky444t: number, causeId: string, origin = "") {
  const impact = computeCharityPledgeImpact(amountSky444t, causeId);
  const path = buildPledgeSharePath(impact.amountSky444t, impact.causeId);
  const url = origin ? `${origin.replace(/\/$/, "")}${path}` : path;
  return [
    `I pledged ${impact.amountSky444t} SKY444T testnet utility credits toward ${impact.causeName}.`,
    `Modeled illustration: ${impact.modeledUnits} ${impact.unit} · ${impact.modeledUsd} modeled USD at $0.44 per credit.`,
    "These figures are not verified real-world disbursements. SKY444T is a $0 Sepolia testnet utility credit.",
    url,
  ].join(" ");
}
