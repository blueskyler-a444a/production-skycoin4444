export const SKY_PLUS_PRICE_USD = 9.99;
export const SKY_PLUS_PRICE_CENTS = 999;
export const SKY_PLUS_INTERVAL = "month" as const;

export const SKY_PLUS_FEATURES = [
  "Higher HOPE AI daily token budget",
  "Premium community badge",
  "Sky Plus community extras",
  "Access hooks for paid Sky School courses",
] as const;

export const SKY_PLUS_PAID_COURSE_IDS = ["sky-school-pro", "sky-school-certification"] as const;

export function courseRequiresSkyPlus(courseId: string): boolean {
  return (SKY_PLUS_PAID_COURSE_IDS as readonly string[]).includes(courseId);
}

export const SKY_PLUS_COPY = {
  title: "Sky Plus",
  priceLabel: "$9.99 / month",
  cancel: "Cancel anytime. Stripe TEST mode only in this preview.",
  freeStaysFree: "Core Sky School lessons, community reading, and guest HOPE stay free.",
};
