export function computeCampaignImpact(
  amounts: Array<number | string | null | undefined>,
  goalAmount: number | string | null | undefined,
) {
  const donations = amounts.map((amount) => Number(amount));
  const totalRaised = donations.reduce((sum, amount) => sum + amount, 0);
  const goal = Number(goalAmount);
  return {
    totalDonors: donations.length,
    totalRaised,
    goal,
    percentComplete: goal > 0 ? Math.min(100, Math.round((totalRaised / goal) * 100)) : 0,
  };
}

export const EMPTY_CAMPAIGN_IMPACT = {
  totalDonors: 0,
  totalRaised: 0,
  goal: 0,
  percentComplete: 0,
} as const;
