import { z } from "zod";
import { randomUUID } from "node:crypto";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "./_core/trpc";
import { getDb } from "./db";
import { dhgateProducts, dhgateReviews, dhgateOrders, marketplaceSuppliers, marketplaceSupplierAuditEvents } from "../drizzle/schema";
import { supplierApplicationSchema } from "../shared/supplier-catalog-policy";
import { eq, like, or, and, desc, asc } from "drizzle-orm";

// Admin fee: 44% of every order goes to platform treasury
const ADMIN_FEE_PERCENT = 44; // Proposed split only; no settlement is performed.

const LOCAL_PRODUCT_IMAGE = "/media/photo-placeholder.svg";

function honestMediaUrl(url: unknown) {
  if (typeof url !== "string" || !url.trim()) return LOCAL_PRODUCT_IMAGE;
  if (/unsplash\.com|picsum\.photos|\/manus-storage\//i.test(url)) return LOCAL_PRODUCT_IMAGE;
  return url;
}

const parseProduct = (p: typeof dhgateProducts.$inferSelect) => {
  const images = (Array.isArray(p.images) ? p.images : (p.imageUrl ? [p.imageUrl] : [])).map(honestMediaUrl);
  return {
    ...p,
    price: parseFloat(p.price as unknown as string || "0"),
    originalPrice: p.originalPrice ? parseFloat(p.originalPrice as unknown as string) : null,
    rating: parseFloat(p.rating as unknown as string || "0"),
    adminFeePercent: parseFloat(p.adminFeePercent as unknown as string || "44"),
    shippingCost: parseFloat(p.shippingCost as unknown as string || "0"),
    supplierRating: parseFloat(p.supplierRating as unknown as string || "0"),
    tags: Array.isArray(p.tags) ? p.tags : [],
    images,
    imageUrl: honestMediaUrl(p.imageUrl || images[0]),
  };
};

// ─── DHgate Marketplace Router ────────────────────────────────────────────────
export const dhgateRouter = router({
  // List products with optional category/search filter
  getProducts: publicProcedure
    .input(z.object({
      category: z.string().default("all"),
      search: z.string().optional(),
      sort: z.enum(["featured", "price_asc", "price_desc", "rating", "sold"]).default("featured"),
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions: ReturnType<typeof eq>[] = [eq(dhgateProducts.isActive, true), eq(dhgateProducts.reviewStatus, "approved")];
      if (input.category && input.category !== "all") {
        conditions.push(eq(dhgateProducts.category, input.category));
      }
      if (input.search) {
        conditions.push(
          or(
            like(dhgateProducts.title, `%${input.search}%`),
            like(dhgateProducts.supplier, `%${input.search}%`),
            like(dhgateProducts.description, `%${input.search}%`)
          ) as ReturnType<typeof eq>
        );
      }
      let orderBy;
      switch (input.sort) {
        case "price_asc": orderBy = asc(dhgateProducts.price); break;
        case "price_desc": orderBy = desc(dhgateProducts.price); break;
        case "rating": orderBy = desc(dhgateProducts.rating); break;
        case "sold": orderBy = desc(dhgateProducts.soldCount); break;
        default: orderBy = desc(dhgateProducts.soldCount);
      }
      const products = await db
        .select()
        .from(dhgateProducts)
        .where(and(...conditions))
        .orderBy(orderBy)
        .limit(input.limit)
        .offset(input.offset);
      return products.map(parseProduct);
    }),

  // Get single product with reviews
  getProduct: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      const [product] = await db
        .select()
        .from(dhgateProducts)
        .where(and(eq(dhgateProducts.id, input.id), eq(dhgateProducts.isActive, true)));
      if (!product) throw new Error("Product not found");
      const reviews = await db
        .select()
        .from(dhgateReviews)
        .where(eq(dhgateReviews.productId, input.id))
        .orderBy(desc(dhgateReviews.helpful))
        .limit(20);
      return {
        ...parseProduct(product),
        reviews: reviews.map(r => ({
          ...r,
          images: Array.isArray(r.images) ? r.images : [],
        })),
      };
    }),

  // Get reviews for a product
  getReviews: publicProcedure
    .input(z.object({ productId: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const reviews = await db
        .select()
        .from(dhgateReviews)
        .where(eq(dhgateReviews.productId, input.productId))
        .orderBy(desc(dhgateReviews.helpful));
      return reviews.map(r => ({
        ...r,
        images: Array.isArray(r.images) ? r.images : [],
      }));
    }),

  // Get featured products (highest sold)
  getFeatured: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const products = await db
      .select()
      .from(dhgateProducts)
      .where(eq(dhgateProducts.isActive, true))
      .orderBy(desc(dhgateProducts.soldCount))
      .limit(8);
    return products.map(parseProduct);
  }),

  // Get hot/trending products (highest rating)
  getHot: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const products = await db
      .select()
      .from(dhgateProducts)
      .where(eq(dhgateProducts.isActive, true))
      .orderBy(desc(dhgateProducts.rating))
      .limit(6);
    return products.map(parseProduct);
  }),

  // Get product categories
  getCategories: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db
      .selectDistinct({ category: dhgateProducts.category })
      .from(dhgateProducts)
      .where(eq(dhgateProducts.isActive, true));
    return rows.map(r => r.category).filter(Boolean) as string[];
  }),

  // Orders remain disabled until a real supplier and payment integration is verified.
  // Never create a local "order" and redirect to a supplier search page as if it were checkout.
  placeOrder: protectedProcedure
    .input(z.object({
      productId: z.string().trim().min(1).max(128),
      quantity: z.number().int().min(1).max(99).default(1),
      selectedColor: z.string().max(80).optional(),
      selectedSize: z.string().max(80).optional(),
    }))
    .mutation(async () => {
      throw new Error("Checkout is unavailable: supplier ordering, payment authorization, and fulfillment are not connected and verified.");
    }),




  submitSupplierProduct: protectedProcedure
    .input(z.object({
      sku: z.string().trim().min(1).max(100),
      title: z.string().trim().min(1).max(180),
      description: z.string().trim().min(1).max(5000),
      categoryId: z.enum(["shoes", "clothing", "bags", "belts", "eyewear", "accessories", "technology"]),
      subcategory: z.string().trim().min(1).max(100),
      unitPriceCents: z.number().int().positive().max(100000000),
      stockQuantity: z.number().int().nonnegative().max(10000000),
      imageUrls: z.array(z.string().url()).min(1).max(12),
      shipsFromCountry: z.string().trim().min(1).max(80),
      estimatedHandlingDays: z.number().int().min(0).max(90),
      estimatedTransitDaysMin: z.number().int().min(1).max(180),
      estimatedTransitDaysMax: z.number().int().min(1).max(180),
      returnPolicy: z.string().trim().min(1).max(2000),
    }).strict().refine(v => v.estimatedTransitDaysMax >= v.estimatedTransitDaysMin, {
      message: "Maximum transit days must be at least minimum transit days",
      path: ["estimatedTransitDaysMax"],
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable; product submission was not saved.");
      const [supplier] = await db.select().from(marketplaceSuppliers)
        .where(eq(marketplaceSuppliers.userId, ctx.user.id)).limit(1);
      if (!supplier || supplier.status !== "verified") {
        throw new Error("Only verified suppliers can submit product listings.");
      }
      const [existing] = await db.select({ id: dhgateProducts.id }).from(dhgateProducts)
        .where(and(eq(dhgateProducts.supplierId, supplier.id), eq(dhgateProducts.sku, input.sku))).limit(1);
      if (existing) throw new Error("This SKU is already used by your supplier account.");
      const productId = randomUUID();
      await db.insert(dhgateProducts).values({
        id: productId,
        title: input.title,
        description: input.description,
        price: (input.unitPriceCents / 100).toFixed(2),
        currency: "USD",
        category: input.categoryId,
        subCategory: input.subcategory,
        imageUrl: input.imageUrls[0],
        images: input.imageUrls,
        stock: input.stockQuantity,
        supplier: supplier.businessName,
        shippingFrom: input.shipsFromCountry,
        shippingDays: input.estimatedHandlingDays + input.estimatedTransitDaysMax,
        tags: [input.shipsFromCountry, input.subcategory],
        isActive: false,
        supplierId: supplier.id,
        sku: input.sku,
        reviewStatus: "submitted",
        adminFeePercent: "44.00",
        createdAt: Date.now(),
      });
      await db.insert(marketplaceSupplierAuditEvents).values({
        supplierId: supplier.id,
        actorUserId: ctx.user.id,
        action: "product_submitted",
        nextStatus: "submitted",
        metadata: { productId, sku: input.sku, returnPolicy: input.returnPolicy,
          estimatedHandlingDays: input.estimatedHandlingDays,
          estimatedTransitDaysMin: input.estimatedTransitDaysMin,
          estimatedTransitDaysMax: input.estimatedTransitDaysMax },
      });
      return { status: "submitted_for_review" as const, productId };
    }),

  getMySupplierProducts: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable; supplier products cannot be loaded.");
    const [supplier] = await db.select().from(marketplaceSuppliers)
      .where(eq(marketplaceSuppliers.userId, ctx.user.id)).limit(1);
    if (!supplier) return [];
    const products = await db.select().from(dhgateProducts)
      .where(eq(dhgateProducts.supplierId, supplier.id))
      .orderBy(desc(dhgateProducts.createdAt)).limit(200);
    return products.map(parseProduct);
  }),

  applyAsSupplier: protectedProcedure
    .input(supplierApplicationSchema)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable; supplier application was not saved.");
      const [existing] = await db.select().from(marketplaceSuppliers).where(eq(marketplaceSuppliers.userId, ctx.user.id)).limit(1);
      if (existing) throw new Error("A supplier application already exists for this account.");
      const [created] = await db.insert(marketplaceSuppliers).values({
        userId: ctx.user.id, businessName: input.businessName, contactName: input.contactName,
        contactEmail: input.contactEmail, website: input.website, country: input.country,
        businessRegistrationReference: input.businessRegistrationReference,
        fulfillmentRegions: input.fulfillmentRegions, status: "pending",
      }).$returningId();
      await db.insert(marketplaceSupplierAuditEvents).values({
        supplierId: created.id, actorUserId: ctx.user.id, action: "application_submitted",
        previousStatus: null, nextStatus: "pending", metadata: { source: "supplier_portal" },
      });
      return { status: "pending" as const, supplierId: created.id };
    }),

  getMySupplierApplication: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable; supplier application status cannot be loaded.");
    const [application] = await db.select().from(marketplaceSuppliers)
      .where(eq(marketplaceSuppliers.userId, ctx.user.id)).limit(1);
    return application ?? null;
  }),

  getSupplierApplicationsForReview: adminProcedure
    .input(z.object({ status: z.enum(["pending", "verified", "rejected", "suspended"]).optional(), limit: z.number().int().min(1).max(200).default(100) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable; supplier review queue cannot be loaded.");
      const base = db.select().from(marketplaceSuppliers);
      return input.status
        ? base.where(eq(marketplaceSuppliers.status, input.status)).orderBy(desc(marketplaceSuppliers.createdAt)).limit(input.limit)
        : base.orderBy(desc(marketplaceSuppliers.createdAt)).limit(input.limit);
    }),

  reviewSupplierApplication: adminProcedure
    .input(z.object({ supplierId: z.number().int().positive(), status: z.enum(["verified", "rejected", "suspended"]), reason: z.string().trim().min(3).max(2000) }).strict())
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable; supplier review was not saved.");
      const [supplier] = await db.select().from(marketplaceSuppliers).where(eq(marketplaceSuppliers.id, input.supplierId)).limit(1);
      if (!supplier) throw new Error("Supplier application not found.");
      if (supplier.status === "suspended" && input.status === "verified") throw new Error("A suspended supplier cannot be re-verified through this action.");
      await db.update(marketplaceSuppliers).set({
        status: input.status, reviewReason: input.reason, reviewedBy: ctx.user.id, reviewedAt: new Date(),
      }).where(eq(marketplaceSuppliers.id, input.supplierId));
      await db.insert(marketplaceSupplierAuditEvents).values({
        supplierId: input.supplierId, actorUserId: ctx.user.id, action: "application_reviewed",
        previousStatus: supplier.status, nextStatus: input.status, reason: input.reason,
      });
      return { status: input.status, supplierId: input.supplierId };
    }),

  getSupplierAuditHistory: adminProcedure
    .input(z.object({ supplierId: z.number().int().positive(), limit: z.number().int().min(1).max(200).default(100) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable; supplier audit history cannot be loaded.");
      return db.select().from(marketplaceSupplierAuditEvents)
        .where(eq(marketplaceSupplierAuditEvents.supplierId, input.supplierId))
        .orderBy(desc(marketplaceSupplierAuditEvents.createdAt)).limit(input.limit);
    }),

  // Admin review queue for existing catalog records. The current schema has
  // only isActive, not supplier verification or a moderation audit table.
  // This endpoint must not be described as full supplier onboarding.
  getAdminProductReviewQueue: adminProcedure
    .input(z.object({ limit: z.number().int().min(1).max(200).default(100) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable; product review queue cannot be loaded.");
      const products = await db
        .select()
        .from(dhgateProducts)
        .where(eq(dhgateProducts.reviewStatus, "submitted"))
        .orderBy(desc(dhgateProducts.createdAt))
        .limit(input.limit);
      return products.map(parseProduct);
    }),

  reviewSupplierProduct: adminProcedure
    .input(z.object({
      productId: z.string().trim().min(1).max(128),
      status: z.enum(["approved", "rejected"]),
      reason: z.string().trim().min(3).max(2000),
    }).strict())
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable; product review was not saved.");
      const [product] = await db.select().from(dhgateProducts).where(eq(dhgateProducts.id, input.productId)).limit(1);
      if (!product || !product.supplierId) throw new Error("Supplier product not found.");
      if (product.reviewStatus !== "submitted") throw new Error("Only submitted products can be reviewed.");
      await db.update(dhgateProducts).set({
        reviewStatus: input.status,
        isActive: false,
        reviewedBy: ctx.user.id,
        reviewedAt: new Date(),
        reviewReason: input.reason,
      }).where(eq(dhgateProducts.id, input.productId));
      await db.insert(marketplaceSupplierAuditEvents).values({
        supplierId: product.supplierId,
        actorUserId: ctx.user.id,
        action: input.status === "approved" ? "product_approved" : "product_rejected",
        previousStatus: product.reviewStatus,
        nextStatus: input.status,
        reason: input.reason,
        metadata: { productId: input.productId },
      });
      return { status: input.status, productId: input.productId, published: false };
    }),

  // Admin can publish or unpublish an approved catalog item.
  setProductPublication: adminProcedure
    .input(z.object({
      productId: z.string().trim().min(1).max(128),
      isActive: z.boolean(),
    }).strict())
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable; publication state was not changed.");
      const [product] = await db.select().from(dhgateProducts)
        .where(eq(dhgateProducts.id, input.productId)).limit(1);
      if (!product) throw new Error("Product not found.");
      if (input.isActive && product.reviewStatus !== "approved") {
        throw new Error("Only approved products can be published.");
      }
      await db.update(dhgateProducts)
        .set({ isActive: input.isActive })
        .where(eq(dhgateProducts.id, input.productId));
      if (product.supplierId) {
        await db.insert(marketplaceSupplierAuditEvents).values({
          supplierId: product.supplierId, actorUserId: 0,
          action: input.isActive ? "product_published" : "product_unpublished",
          previousStatus: product.reviewStatus, nextStatus: product.reviewStatus,
          metadata: { productId: input.productId },
        });
      }
      return { status: "updated" as const, productId: input.productId, isActive: input.isActive };
    }),

  // Admin: get all orders with earnings summary
  getAdminOrders: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { orders: [], summary: { totalEarnings: 0, totalOrders: 0, pendingOrders: 0 } };
    const orders = await db
      .select()
      .from(dhgateOrders)
      .orderBy(desc(dhgateOrders.createdAt))
      .limit(200);

    const totalEarnings = orders.reduce((sum, o) => sum + parseFloat(o.adminFee as unknown as string || "0"), 0);
    const totalOrders = orders.length;
    const pendingOrders = orders.filter(o => o.status === "pending").length;

    return {
      orders: orders.map(o => ({
        ...o,
        unitPrice: parseFloat(o.unitPrice as unknown as string || "0"),
        totalPrice: parseFloat(o.totalPrice as unknown as string || "0"),
        adminFee: parseFloat(o.adminFee as unknown as string || "0"),
        supplierPayout: parseFloat(o.supplierPayout as unknown as string || "0"),
      })),
      summary: { totalEarnings, totalOrders, pendingOrders },
    };
  }),
});
