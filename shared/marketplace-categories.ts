/**
 * Public marketplace category taxonomy.
 * Browse categories only; no supplier inventory, verified products, pricing,
 * shipping, or checkout integration is implied.
 */
export const MARKETPLACE_CATEGORIES = [
  { id: "shoes", title: "Shoes", detail: "Footwear category; supplier stock and fulfillment are not verified.", subcategories: ["Sneakers", "Casual shoes", "Boots", "Sandals"] },
  { id: "clothing", title: "Clothing", detail: "Apparel category; product listings require supplier and quality verification.", subcategories: ["Shirts", "Pants", "Jackets", "Activewear"] },
  { id: "bags", title: "Bags", detail: "Bags and carry goods; authenticity, materials, and shipping need review.", subcategories: ["Backpacks", "Handbags", "Travel bags", "Wallets"] },
  { id: "belts", title: "Belts", detail: "Belts and apparel accessories; no live offers are published yet.", subcategories: ["Casual belts", "Dress belts", "Utility belts"] },
  { id: "eyewear", title: "Glasses", detail: "Eyewear category; safety, optical claims, and specifications require verification.", subcategories: ["Sunglasses", "Optical frames", "Accessories"] },
  { id: "accessories", title: "Accessories", detail: "Everyday accessories; listings appear only after supplier checks.", subcategories: ["Jewelry", "Hats", "Watches", "Small accessories"] },
  { id: "technology", title: "Technology", detail: "Consumer technology; compatibility, warranty, and safety details need verification.", subcategories: ["Phones", "Computers", "Audio", "Smart devices"] },
] as const;

export type MarketplaceCategoryId = (typeof MARKETPLACE_CATEGORIES)[number]["id"];
