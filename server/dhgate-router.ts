import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "./_core/trpc";
import { getDb } from "./db";
import { dhgateProducts, dhgateReviews, dhgateOrders } from "../drizzle/schema";
import { eq, like, or, and, desc, asc } from "drizzle-orm";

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
      const conditions: ReturnType<typeof eq>[] = [eq(dhgateProducts.isActive, true)];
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

  // Checkout is completed directly on DHgate; SKYCOIN4444 does not collect supplier payments.
  getSupplierSearchUrl: publicProcedure
    .input(z.object({ query: z.string().trim().min(1).max(120) }))
    .query(({ input }) => ({
      url: `https://www.dhgate.com/product/search?q=${encodeURIComponent(input.query)}`,
      checkoutProvider: "DHgate",
      platformMarkup: 0,
      platformPaymentCollection: false,
    })),

  // Historical order records only; this integration does not create new orders
  getAdminOrders: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { orders: [], summary: { totalEarnings: 0, totalOrders: 0, pendingOrders: 0 } };
    const orders = await db
      .select()
      .from(dhgateOrders)
      .orderBy(desc(dhgateOrders.createdAt))
      .limit(200);

    const totalOrders = orders.length;
    const pendingOrders = orders.filter(o => o.status === "pending").length;

    return {
      orders: orders.map(o => ({
        ...o,
        unitPrice: parseFloat(o.unitPrice as unknown as string || "0"),
        totalPrice: parseFloat(o.totalPrice as unknown as string || "0"),
        supplierPayout: parseFloat(o.supplierPayout as unknown as string || "0"),
      })),
      summary: { totalOrders, pendingOrders },
    };
  }),
});
