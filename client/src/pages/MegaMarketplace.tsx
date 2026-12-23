import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShoppingCart, ShieldAlert, ArrowRight } from "lucide-react";

const CATEGORIES = [
  { title: "Physical products", detail: "Supplier listings and fulfillment require verified catalog and shipping integrations." },
  { title: "Creator goods", detail: "Digital downloads and creator products need ownership, delivery, and refund controls." },
  { title: "Learning products", detail: "Courses and learning resources should be reviewed for quality and source accuracy." },
  { title: "Community experiences", detail: "Events and experiences can be explored without payments or token incentives." },
];

export default function MegaMarketplace() {
  return (
    <div className="container max-w-5xl py-10">
      <PageHeader backHref="/" icon={ShoppingCart} title="Marketplace" subtitle="Catalog and commerce preview · purchases are disabled" />
      <Card className="p-6 mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-semibold mb-2">No verified products or checkout are available</h2>
            <p className="text-sm text-muted-foreground">Earlier sample product names, prices, ratings, sales counts, reviews, subscriptions, and digital license offers were illustrative only. They have been removed so they cannot be mistaken for verified inventory or authorized goods. Payments and marketplace orders are disabled in this preview.</p>
          </div>
        </div>
      </Card>
      <div className="grid sm:grid-cols-2 gap-4 mt-6">
        {CATEGORIES.map((category) => (
          <Card key={category.title} className="p-5">
            <h3 className="font-semibold mb-2">{category.title}</h3>
            <p className="text-sm text-muted-foreground">{category.detail}</p>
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
