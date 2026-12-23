import { ExternalLink, Search, ShoppingBag, Shirt, Footprints, Glasses, Laptop, BriefcaseBusiness, CircleDot, Sparkles, Watch } from "lucide-react";
const CATEGORIES = [
  { label: "Shoes & Sneakers", query: "best selling shoes sneakers", icon: Footprints, description: "Everyday shoes, athletic styles, and sneakers" },
  { label: "Shirts & Tops", query: "best selling shirts tops", icon: Shirt, description: "T-shirts, polos, hoodies, and tops" },
  { label: "Pants & Bottoms", query: "best selling pants jeans", icon: BriefcaseBusiness, description: "Jeans, joggers, cargo pants, and more" },
  { label: "Bags", query: "best selling bags backpacks handbags", icon: ShoppingBag, description: "Backpacks, handbags, totes, and travel bags" },
  { label: "Belts", query: "best selling belts", icon: CircleDot, description: "Everyday, dress, and casual belts" },
  { label: "Glasses & Eyewear", query: "best selling glasses sunglasses eyewear", icon: Glasses, description: "Sunglasses, frames, and eyewear accessories" },
  { label: "Accessories", query: "best selling fashion accessories", icon: Sparkles, description: "Jewelry, hats, wallets, and everyday accessories" },
  { label: "Technology", query: "best selling electronics technology gadgets", icon: Laptop, description: "Electronics, audio, smart devices, and gadgets" },
  { label: "Watches", query: "best selling watches", icon: Watch, description: "Watches and wearable accessories" },
];
function dhgateSearchUrl(query: string) {
  return `https://www.dhgate.com/product/search?q=${encodeURIComponent(query)}`;
}
export default function DHgateShop() {
  return <main className="min-h-screen bg-background text-foreground">
    <section className="mx-auto max-w-6xl px-4 py-10 md:py-14">
      <div className="mb-8 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-primary"><ShoppingBag className="h-4 w-4" /> SKYCOIN4444 SHOP</div>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Shop DHgate finds</h1>
        <p className="max-w-2xl text-muted-foreground">Browse live DHgate search results across popular shopping categories. Product availability, seller ratings, prices, shipping, and checkout are shown and handled by DHgate.</p>
      </div>
      <div className="mb-6 rounded-xl border border-border bg-card/50 p-4 text-sm text-muted-foreground">
        <strong className="text-foreground">Shopping on DHgate:</strong> Choose a category to open current listings on DHgate. SKYCOIN4444 does not collect payment, add a markup, or route purchase funds to an admin account from this page.
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map(({ label, query, icon: Icon, description }) => <a key={label} href={dhgateSearchUrl(query)} target="_blank" rel="noopener noreferrer" className="group flex min-h-40 flex-col rounded-2xl border border-border bg-card p-5 transition hover:border-primary/60 hover:bg-accent/40">
          <div className="mb-4 flex items-center justify-between"><span className="rounded-xl bg-primary/10 p-3 text-primary"><Icon className="h-6 w-6" /></span><ExternalLink className="h-4 w-4 text-muted-foreground transition group-hover:text-primary" /></div>
          <h2 className="text-lg font-semibold">{label}</h2><p className="mt-1 text-sm text-muted-foreground">{description}</p>
          <span className="mt-auto flex items-center gap-2 pt-4 text-sm font-medium text-primary"><Search className="h-4 w-4" /> Find best sellers on DHgate</span>
        </a>)}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">Listings and “best seller” rankings are supplied by DHgate and may change. SKYCOIN4444 does not independently verify supplier inventory or product claims.</p>
    </section>
  </main>;
}
