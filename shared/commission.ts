/** 44% admin commission / 56% supplier allocation. Calculation only. */

export const ADMIN_COMMISSION_BPS = 4400;
export const SUPPLIER_ALLOCATION_BPS = 5600;
export const COMMISSION_DISCLAIMER = "Calculation only. Payouts not yet automated.";

export type CommissionSplit = {
  saleCents: number;
  adminCents: number;
  supplierCents: number;
  adminPercent: 44;
  supplierPercent: 56;
  disclaimer: typeof COMMISSION_DISCLAIMER;
};

export function splitSaleCents(saleCents: number): CommissionSplit {
  const safe = Number.isFinite(saleCents) ? Math.max(0, Math.round(saleCents)) : 0;
  const adminCents = Math.round((safe * ADMIN_COMMISSION_BPS) / 10_000);
  const supplierCents = safe - adminCents;
  return {
    saleCents: safe,
    adminCents,
    supplierCents,
    adminPercent: 44,
    supplierPercent: 56,
    disclaimer: COMMISSION_DISCLAIMER,
  };
}

export function formatUsdFromCents(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}$${(Math.abs(safe) / 100).toFixed(2)}`;
}

export const EXAMPLE_HUNDRED_DOLLAR_SALE = splitSaleCents(10_000);
