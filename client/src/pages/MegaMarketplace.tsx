import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShoppingCart, ShieldAlert, ArrowRight } from "lucide-react";
import { MARKETPLACE_CATEGORIES } from "@shared/marketplace-categories";

export default function MegaMarketplace() {
  return (
    <div className="container max-w-5xl py-10">
      <PageHeader backHref="/" icon={ShoppingCart} title="Marketplace" subtitle="Product categories · supplier listings and purchases are not yet available" />
      <Card className="p-6 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">Catalog categories are ready; supplier verification is the next step</h2>
            <p className="text-sm text-muted-foreground">These categories organize the future catalog. Supplier applications and product submissions must pass identity, business, product-quality, stock, shipping, and returns review before listings can be approved. These categories are not supplier offers, verified inventory, best-seller rankings, prices, or available checkout items.</p>
          </div>
        </div>
      </Card>
      <div className="grid sm:grid-cols-2 gap-4 mt-6">
        {MARKETPLACE_CATEGORIES.map((category) => (
          <Card key={category.id} className="p-5">
            <h3 className="font-semibold mb-2">{category.title}</h3>
            <p className="text-sm text-muted-foreground mb-3">{category.detail}</p>
            <div className="flex flex-wrap gap-2">
              {category.subcategories.map((subcategory) => (
                <span key={subcategory} className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground">{subcategory}</span>
              ))}
            </div>
            <p className="mt-4 text-xs font-medium text-amber-500">No verified listings published</p>
          </Card>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 mt-8">
        <Link href="/community"><Button>Explore communities <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
        <Link href="/investor-portal"><Button variant="outline">Project status</Button></Link>
      </div>
    </div>
  );
}
