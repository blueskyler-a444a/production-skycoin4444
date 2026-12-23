import { Link } from "wouter";
import { PageHeader } from "@/components/PageHeader";
import { BarChart3 } from "lucide-react";

export default function Analytics() {
  return (
    <div className="container py-8 max-w-6xl animate-page-in">
      <PageHeader
        backHref="/dashboard"
        icon={BarChart3}
        title="Analytics Dashboard"
        subtitle="Verified platform analytics are not published in this preview."
      />
      <div className="card p-6 space-y-3">
        <p className="text-sm text-muted-foreground">
          Daily active users, revenue, conversion, and top-content rankings are unpublished.
          No live analytics warehouse is connected.
        </p>
        <Link href="/status" className="text-sm text-primary hover:underline">
          View platform status
        </Link>
      </div>
    </div>
  );
}
