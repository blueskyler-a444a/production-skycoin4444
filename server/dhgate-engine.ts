/**
 * Quarantined DHgate seed catalog.
 * Production marketplace and DHgate routes do not import this module.
 * Invented supplier products, ratings, sold counts, reviews, and affiliate
 * URLs were removed so unused seed data cannot leak into a live path.
 */

export const ADMIN_FEE_PERCENT = 44;
export const ADMIN_WALLET = "unpublished";

export type ProductCategory = "bags" | "watches" | "shoes" | "pants" | "shirts" | "electronics" | "accessories" | "jewelry" | "sunglasses" | "sneakers";

export interface DHgateProduct {
  id: string;
  dhgateId: string;
  title: string;
  brand: string;
  category: ProductCategory;
  subcategory: string;
  description: string;
  price: number;
  platformPrice: number;
  adminFee: number;
  adminFeePercent: number;
  images: string[];
  thumbnailUrl: string;
  rating: number;
  reviewCount: number;
  soldCount: number;
  inStock: boolean;
  shipsFrom: string;
  estimatedDelivery: string;
  affiliateUrl: string;
  tags: string[];
  sizes?: string[];
  colors?: string[];
  specs?: Record<string, string>;
  isFeatured: boolean;
  isHot: boolean;
  discount?: number;
}

export interface DHgateReview {
  id: string;
  productId: string;
  reviewer: string;
  rating: number;
  title: string;
  body: string;
  images: string[];
  verified: boolean;
  helpful: number;
  date: string;
  country: string;
}

export interface DHgateOrder {
  orderId: string;
  userId: string;
  product: DHgateProduct;
  quantity: number;
  size?: string;
  color?: string;
  shippingAddress: ShippingAddress;
  subtotal: number;
  adminFee: number;
  shippingCost: number;
  total: number;
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled" | "refunded";
  trackingNumber?: string;
  createdAt: number;
  estimatedDelivery: string;
  paymentMethod: string;
}

export interface ShippingAddress {
  fullName: string;
  address1: string;
  address2?: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  phone: string;
}

export const DHGATE_PRODUCTS: DHgateProduct[] = [];
export const DHGATE_REVIEWS: DHgateReview[] = [];

export function calculateOrderFees(basePrice: number, quantity: number): {
  subtotal: number;
  adminFee: number;
  shippingCost: number;
  total: number;
  adminFeePercent: number;
  adminDestination: string;
} {
  const subtotal = basePrice * quantity;
  const adminFee = Math.round(subtotal * (ADMIN_FEE_PERCENT / 100) * 100) / 100;
  const shippingCost = subtotal > 50 ? 0 : 4.99;
  const total = subtotal + adminFee + shippingCost;
  return {
    subtotal,
    adminFee,
    shippingCost,
    total,
    adminFeePercent: ADMIN_FEE_PERCENT,
    adminDestination: ADMIN_WALLET,
  };
}

export function getPlatformPrice(dhgateBasePrice: number): number {
  return Math.round(dhgateBasePrice * (1 + ADMIN_FEE_PERCENT / 100) * 100) / 100;
}

export function getProductsByCategory(category: ProductCategory): DHgateProduct[] {
  return DHGATE_PRODUCTS.filter(p => p.category === category);
}

export function getFeaturedProducts(limit = 8): DHgateProduct[] {
  return DHGATE_PRODUCTS.filter(p => p.isFeatured).slice(0, limit);
}

export function getHotProducts(limit = 6): DHgateProduct[] {
  return DHGATE_PRODUCTS.filter(p => p.isHot).slice(0, limit);
}

export function getProductById(id: string): DHgateProduct | undefined {
  return DHGATE_PRODUCTS.find(p => p.id === id);
}

export function getProductReviews(productId: string): DHgateReview[] {
  return DHGATE_REVIEWS.filter(r => r.productId === productId);
}

export function searchProducts(query: string): DHgateProduct[] {
  const q = query.toLowerCase();
  return DHGATE_PRODUCTS.filter(p =>
    p.title.toLowerCase().includes(q) ||
    p.description.toLowerCase().includes(q) ||
    p.tags.some(t => t.toLowerCase().includes(q)) ||
    p.category.toLowerCase().includes(q)
  );
}

export function getRelatedProducts(product: DHgateProduct, limit = 4): DHgateProduct[] {
  return DHGATE_PRODUCTS
    .filter(p => p.id !== product.id && (p.category === product.category || p.tags.some(t => product.tags.includes(t))))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, limit);
}

export const DHGATE_CATEGORIES: Array<{ id: ProductCategory; label: string; emoji: string; count: number }> = [
  { id: "bags",        label: "Bags & Purses",    emoji: "👜", count: 0 },
  { id: "watches",     label: "Watches",           emoji: "⌚", count: 0 },
  { id: "shoes",       label: "Shoes & Sneakers",  emoji: "👟", count: 0 },
  { id: "pants",       label: "Pants & Bottoms",   emoji: "👖", count: 0 },
  { id: "shirts",      label: "Shirts & Tops",     emoji: "👕", count: 0 },
  { id: "electronics", label: "Electronics",       emoji: "📱", count: 0 },
];

export const DHGATE_ENGINE_VERSION = "1.0.0-quarantined";
