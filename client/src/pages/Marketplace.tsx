import { useMemo, useState, useRef } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useFileUpload } from "@/hooks/useFileUpload";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  ShoppingBag, Plus, Tag, Star, TrendingUp, Package, Gavel, Search,
  Filter, Shield, Loader2, Sparkles, Lock, CheckCircle2,
} from "lucide-react";

function honestProductImage(url?: string | null) {
  if (!url || /unsplash\.com|picsum\.photos|\/manus-storage\//i.test(url)) return "/media/photo-placeholder.svg";
  return url;
}

const CATEGORIES = [
  { name: "All", icon: Sparkles, color: "oklch(0.7_0.2_180)", types: [] as string[] },
  { name: "NFTs", icon: Star, color: "oklch(0.7_0.2_280)", types: ["nft"] },
  { name: "Digital Assets", icon: Package, color: "oklch(0.7_0.15_200)", types: ["digital", "digital_asset"] },
  { name: "Services", icon: Tag, color: "oklch(0.72 0.28 305)", types: ["service"] },
  { name: "Gaming Items", icon: Gavel, color: "oklch(0.8_0.15_90)", types: ["gaming", "gaming_item"] },
  { name: "Subscriptions", icon: TrendingUp, color: "oklch(0.7_0.2_30)", types: ["subscription"] },
  { name: "Merch", icon: ShoppingBag, color: "oklch(0.7_0.15_330)", types: ["merch"] },
];

const LISTING_TYPES = [
  { id: "nft", label: "NFT" },
  { id: "digital_asset", label: "Digital" },
  { id: "service", label: "Service" },
  { id: "gaming_item", label: "Gaming" },
  { id: "subscription", label: "Subscription" },
  { id: "merch", label: "Merch" },
] as const;

function CreateListingDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [type, setType] = useState<(typeof LISTING_TYPES)[number]["id"]>("nft");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const { upload, uploading } = useFileUpload();
  const imgInputRef = useRef<HTMLInputElement>(null);
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await upload(file);
      if (result) setImageUrl(result.url);
    } catch { toast.error("Image upload failed"); }
  };

  const createListing = trpc.marketplace.create.useMutation({
    onSuccess: () => {
      toast.success("Listing stored. Checkout stays disabled.");
      setOpen(false);
      setTitle("");
      setPrice("");
    },
    onError: (err: { message?: string }) => toast.error(err.message || "Failed to create listing"),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
          <Plus className="w-4 h-4 mr-2" /> List Item
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border/50">
        <DialogHeader>
          <DialogTitle>Create New Listing</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-4">
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Title</label>
            <Input
              placeholder="Listing title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-background/50 border-border/30"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Category</label>
            <div className="grid grid-cols-3 gap-2">
              {LISTING_TYPES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setType(item.id)}
                  className={`p-2 rounded-lg border text-xs font-medium transition-all ${type === item.id ? "border-primary bg-primary/10 text-primary" : "border-border/30 bg-background/50 text-muted-foreground hover:border-border"}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Price (SKY444)</label>
            <Input
              type="number"
              placeholder="Enter price"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="bg-background/50 border-border/30 font-mono"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Image</label>
            <div className="flex items-center gap-3">
              <Button type="button" variant="outline" size="sm" onClick={() => imgInputRef.current?.click()} disabled={uploading}>
                {uploading ? "Uploading..." : imageUrl ? "Attached" : "Upload Image"}
              </Button>
              <input ref={imgInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              {imageUrl && <img src={honestProductImage(imageUrl)} alt="" className="w-10 h-10 rounded object-cover border border-border/30" />}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Shield className="w-3.5 h-3.5 text-primary" />
              <span>Escrow and checkout stay disabled. Listings are a preview only.</span>
            </div>
          </div>
          <Button
            className="w-full bg-primary hover:bg-primary/90 font-semibold"
            disabled={!title || !price || createListing.isPending}
            onClick={() => createListing.mutate({ title, price: parseFloat(price), type, currency: "SKY444", imageUrl: imageUrl || undefined })}
          >
            {createListing.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
            Create Listing
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ListingBuyButton() {
  return (
    <Button size="sm" variant="outline" className="text-xs h-7" disabled>
      Checkout disabled
    </Button>
  );
}

export default function Marketplace() {
  const { isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const { data: listings, isLoading, isError, refetch } = trpc.marketplace.listings.useQuery({});

  const visibleListings = useMemo(() => {
    const rows = Array.isArray(listings) ? listings : [];
    const category = CATEGORIES.find((item) => item.name === activeCategory);
    const query = searchQuery.trim().toLowerCase();
    return rows.filter((listing) => {
      const matchesCategory = !category || category.types.length === 0 || category.types.includes(String(listing.type || ""));
      const haystack = `${listing.title || ""} ${listing.description || ""} ${listing.type || ""}`.toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [listings, activeCategory, searchQuery]);

  return (
    <div className="min-h-screen">
      <div className="container pt-4"><div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-muted-foreground">Marketplace preview. Purchases, escrow, shipping, and payment processing are disabled until supplier and checkout integrations are verified.</div></div>
      <section className="relative py-16 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,oklch(0.2_0.05_280)_0%,transparent_50%)]" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-purple-500/30 bg-purple-500/5 mb-4">
                <ShoppingBag className="h-3 w-3 text-[oklch(0.7_0.2_280)]" />
                <span className="text-xs font-mono text-[oklch(0.7_0.2_280)]">MARKETPLACE PREVIEW</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-bold mb-3 text-rainbow">
                <span className="text-primary">Marketplace</span>
              </h1>
              <p className="text-muted-foreground">Browse stored listings. Checkout, escrow, shipping, and auctions stay disabled until they are verified.</p>
            </div>
            {isAuthenticated && <CreateListingDialog />}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            <div className="p-4 rounded-xl border border-border/50 bg-card/80 backdrop-blur text-center">
              <div className="text-2xl font-bold font-mono text-primary">{listings?.length ?? 0}</div>
              <div className="text-xs text-muted-foreground mt-1">Stored Listings</div>
            </div>
            <div className="p-4 rounded-xl border border-border/50 bg-card/80 backdrop-blur text-center">
              <div className="text-2xl font-bold font-mono text-purple-400">Unpublished</div>
              <div className="text-xs text-muted-foreground mt-1">Total Volume</div>
            </div>
            <div className="p-4 rounded-xl border border-border/50 bg-card/80 backdrop-blur text-center">
              <div className="text-2xl font-bold font-mono text-[oklch(0.7_0.2_280)]">Unpublished</div>
              <div className="text-xs text-muted-foreground mt-1">Unique Sellers</div>
            </div>
            <div className="p-4 rounded-xl border border-border/50 bg-card/80 backdrop-blur text-center">
              <div className="text-2xl font-bold font-mono text-[oklch(0.7_0.2_60)]">Disabled</div>
              <div className="text-xs text-muted-foreground mt-1">Escrow</div>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-4">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search stored listings..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search stored marketplace listings"
                className="pl-10 bg-card/80 border-border/50"
              />
            </div>
            <Button variant="outline" className="gap-2" disabled>
              <Filter className="w-4 h-4" /> Filters unavailable
            </Button>
          </div>

          <div className="flex flex-wrap gap-2 mt-4 pb-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat.name}
                type="button"
                onClick={() => setActiveCategory(cat.name)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all border ${
                  activeCategory === cat.name
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/30 bg-card/80 text-muted-foreground hover:border-border"
                }`}
              >
                <cat.icon className="w-3.5 h-3.5" style={{ color: cat.color }} />
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-24">
        <div className="container mx-auto px-4">
          <Tabs defaultValue="browse" className="w-full">
            <TabsList className="mb-6 flex h-auto w-full flex-wrap justify-start gap-1 bg-card/80 border border-border/50 p-1">
              <TabsTrigger value="browse">Browse</TabsTrigger>
              <TabsTrigger value="auctions">Live Auctions</TabsTrigger>
              <TabsTrigger value="featured">Featured</TabsTrigger>
              <TabsTrigger value="dhgate">Supplier catalog</TabsTrigger>
            </TabsList>

            <TabsContent value="browse">
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3, 4, 5, 6].map(i => (
                    <div key={i} className="p-4 rounded-xl border border-border/50 animate-pulse">
                      <div className="h-36 bg-muted/20 rounded-lg mb-3" />
                      <div className="h-4 bg-muted/20 rounded w-2/3 mb-2" />
                      <div className="h-3 bg-muted/20 rounded w-1/3" />
                    </div>
                  ))}
                </div>
              ) : isError ? (
                <div className="text-center py-16">
                  <ShoppingBag className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                  <h3 className="text-xl font-bold mb-2">Listings could not be loaded</h3>
                  <p className="text-muted-foreground text-sm mb-6 max-w-md mx-auto">
                    Retry the stored marketplace query. This page does not invent sample products.
                  </p>
                  <Button variant="outline" onClick={() => void refetch()}>Retry</Button>
                </div>
              ) : visibleListings.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {visibleListings.map((listing) => (
                    <div key={listing.id} className="p-5 rounded-xl border border-border/50 bg-card/80 hover:border-primary/30 transition-all group">
                      <div className="h-36 rounded-lg bg-gradient-to-br from-primary/10 to-[oklch(0.15_0.03_280)] flex items-center justify-center mb-4 overflow-hidden">
                        {listing.imageUrl ? (
                          <img src={honestProductImage(listing.imageUrl)} alt={listing.title} className="w-full h-full object-cover" />
                        ) : (
                          <Package className="w-10 h-10 text-primary/30" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className="text-[10px]">{listing.type}</Badge>
                        {listing.isAuction && (
                          <Badge className="text-[10px] bg-orange-500/10 text-orange-400 border-orange-500/30">
                            <Gavel className="w-2.5 h-2.5 mr-0.5" /> Auction
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-semibold text-sm mb-1 truncate group-hover:text-primary transition-colors">{listing.title}</h3>
                      <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{listing.description || "No description"}</p>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-bold text-primary">{Number(listing.price).toLocaleString()} {listing.currency}</span>
                        <ListingBuyButton />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <ShoppingBag className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                  <h3 className="text-xl font-bold mb-2">{listings && listings.length > 0 ? "No stored listings match this view" : "No stored listings yet"}</h3>
                  <p className="text-muted-foreground text-sm mb-6 max-w-md mx-auto">
                    This page only shows stored marketplace records. Checkout stays disabled, and sample products are not invented.
                  </p>
                  {isAuthenticated ? (
                    <CreateListingDialog />
                  ) : (
                    <p className="text-sm text-muted-foreground">Sign in to store a preview listing. Purchases remain disabled.</p>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="auctions">
              <div className="text-center py-16">
                <Gavel className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <h3 className="text-lg font-semibold mb-2">Auctions are disabled</h3>
                <p className="text-muted-foreground text-sm max-w-md mx-auto">No live auction catalog is published, and bids are not accepted in this preview.</p>
              </div>
            </TabsContent>

            <TabsContent value="featured">
              <div className="text-center py-16">
                <Star className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <h3 className="text-lg font-semibold mb-2">Featured listings are unpublished</h3>
                <p className="text-muted-foreground text-sm max-w-md mx-auto">This tab no longer shows sample NFTs, prices, or bid counts.</p>
              </div>
            </TabsContent>
            <TabsContent value="dhgate">
              <div className="text-center py-16">
                <Package className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <h3 className="text-lg font-semibold mb-2">Supplier catalog is unpublished</h3>
                <p className="text-muted-foreground text-sm max-w-md mx-auto">This tab does not list unverified supplier inventory, prices, sold counts, or checkout actions.</p>
              </div>
            </TabsContent>
          </Tabs>
          <div className="mt-16">
            <h3 className="text-xl font-bold mb-6 text-center">Secure Trading Infrastructure</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl border border-border/50 bg-card/80 text-center">
                <Shield className="w-8 h-8 text-primary mx-auto mb-3" />
                <h4 className="font-semibold mb-1">Escrow disabled</h4>
                <p className="text-xs text-muted-foreground">No funds are held, released, or disputed while checkout stays off.</p>
              </div>
              <div className="p-5 rounded-xl border border-border/50 bg-card/80 text-center">
                <CheckCircle2 className="w-8 h-8 text-purple-400 mx-auto mb-3" />
                <h4 className="font-semibold mb-1">Seller verification unpublished</h4>
                <p className="text-xs text-muted-foreground">This preview does not claim a completed seller-verification program.</p>
              </div>
              <div className="p-5 rounded-xl border border-border/50 bg-card/80 text-center">
                <Lock className="w-8 h-8 text-[oklch(0.7_0.2_280)] mx-auto mb-3" />
                <h4 className="font-semibold mb-1">Settlement unavailable</h4>
                <p className="text-xs text-muted-foreground">Smart-contract settlement is not enabled in this evaluation build.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
