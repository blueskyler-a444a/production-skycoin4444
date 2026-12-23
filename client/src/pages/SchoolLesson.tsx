import { Link, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, BookOpen, ChevronLeft } from "lucide-react";

export default function SchoolLesson() {
  const params = useParams<{ id: string }>();
  const lessonId = params.id || "";

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border/50 bg-card/40 px-4 py-3">
        <div className="container">
          <Link href="/school"><Button variant="ghost" size="sm" className="gap-2"><ChevronLeft className="h-4 w-4" />Back to Sky School</Button></Link>
        </div>
      </header>
      <div className="container max-w-3xl py-12">
        <section className="rounded-2xl border border-border/60 bg-card/40 p-6 md:p-8">
          <Badge variant="outline" className="mb-4">Lesson delivery not enabled</Badge>
          <div className="flex items-start gap-3 mb-4">
            <AlertCircle className="h-6 w-6 text-amber-500 shrink-0 mt-1" />
            <div>
              <h1 className="text-2xl font-bold mb-2">This lesson isn't available yet.</h1>
              <p className="text-muted-foreground">Sky School currently provides curriculum outlines. This lesson route does not yet have published lesson content, saved notes, discussion, or progress tracking.</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mb-6">Requested lesson reference: {lessonId || "not specified"}</p>
          <Link href="/school"><Button className="gap-2"><BookOpen className="h-4 w-4" />Explore course outlines</Button></Link>
        </section>
      </div>
    </main>
  );
}
