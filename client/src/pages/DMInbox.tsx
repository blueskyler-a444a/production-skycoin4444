import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MessageCircle, ShieldAlert } from "lucide-react";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";

export default function DMInbox() {
  return (
    <div className="container max-w-3xl py-10">
      <SimulatedPreviewBanner feature="The legacy mock inbox" />
      <Card className="p-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-1" />
          <div>
            <h1 className="text-2xl font-bold mb-2">Mock direct messages are disabled</h1>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              This route previously showed fabricated threads, staking claims, and ICO launch copy.
              Use the authenticated messages experience for real conversations. Financial features remain disabled.
            </p>
            <Link href="/messages">
              <Button>
                <MessageCircle className="w-4 h-4 mr-2" />
                Open Messages
              </Button>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
