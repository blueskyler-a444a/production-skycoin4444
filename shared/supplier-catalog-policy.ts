import { z } from "zod";

export const SUPPLIER_REVIEW_STATUSES = ["pending", "verified", "rejected", "suspended"] as const;
export const PRODUCT_REVIEW_STATUSES = ["draft", "submitted", "approved", "rejected", "archived"] as const;

const safeText = (max: number) => z.string().trim().min(1).max(max);

export const supplierApplicationSchema = z.object({
  businessName: safeText(160),
  contactName: safeText(120),
  contactEmail: z.email(),
  website: z.url().optional(),
  country: safeText(80),
  businessRegistrationReference: safeText(120).optional(),
  fulfillmentRegions: z.array(safeText(80)).min(1).max(30),
  agreesToSupplierTerms: z.literal(true),
}).strict();

export const supplierProductSubmissionSchema = z.object({
  supplierId: safeText(128),
  sku: safeText(100),
  title: safeText(180),
  description: safeText(5000),
  categoryId: z.enum(["shoes", "clothing", "bags", "belts", "eyewear", "accessories", "technology"]),
  subcategory: safeText(100),
  currency: z.literal("USD"),
  unitPriceCents: z.number().int().positive().max(100_000_000),
  stockQuantity: z.number().int().nonnegative().max(10_000_000),
  imageUrls: z.array(z.url()).min(1).max(12),
  shipsFromCountry: safeText(80),
  estimatedHandlingDays: z.number().int().min(0).max(90),
  estimatedTransitDaysMin: z.number().int().min(1).max(180),
  estimatedTransitDaysMax: z.number().int().min(1).max(180),
  returnPolicy: safeText(2000),
}).strict().refine(
  (item) => item.estimatedTransitDaysMax >= item.estimatedTransitDaysMin,
  { message: "Maximum transit days must be at least minimum transit days", path: ["estimatedTransitDaysMax"] },
);

export type SupplierApplicationInput = z.infer<typeof supplierApplicationSchema>;
export type SupplierProductSubmissionInput = z.infer<typeof supplierProductSubmissionSchema>;

/**
 * Proposed marketplace accounting split only. This is not a payment,
 * tax, payout, escrow, or settlement operation. Calculate on item subtotal
 * in integer cents; shipping and taxes are excluded.
 */
export function calculateProposedMarketplaceSplit(itemSubtotalCents: number) {
  if (!Number.isSafeInteger(itemSubtotalCents) || itemSubtotalCents < 0) {
    throw new Error("Item subtotal must be a non-negative safe integer in cents");
  }
  const platformCommissionCents = Math.round(itemSubtotalCents * 44 / 100);
  return {
    itemSubtotalCents,
    platformCommissionCents,
    supplierShareCents: itemSubtotalCents - platformCommissionCents,
    commissionPercent: 44 as const,
    supplierPercent: 56 as const,
    status: "proposed_not_settled" as const,
  };
}
