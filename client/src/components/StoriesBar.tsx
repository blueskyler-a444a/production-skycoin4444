import { Link } from "wouter";
import { Plus } from "lucide-react";

export function StoriesBar() {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
      <Link href="/social">
        <div className="flex flex-col items-center gap-1 cursor-pointer flex-shrink-0">
          <div className="w-14 h-14 rounded-full border-2 border-dashed border-border flex items-center justify-center bg-muted/30 hover:bg-muted/60 transition-colors">
            <Plus className="w-5 h-5 text-muted-foreground" />
          </div>
          <span className="text-xs text-muted-foreground whitespace-nowrap">Your Story</span>
        </div>
      </Link>
      <p className="self-center text-xs text-muted-foreground">
        No stored stories are published in this bar.
      </p>
    </div>
  );
}
