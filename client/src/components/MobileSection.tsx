import type { ReactNode } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

/** Keeps secondary page sections open on desktop and collapsed on small screens. */
export function MobileSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <div className="hidden md:block">{children}</div>
      <div className="md:hidden">
        <Accordion type="single" collapsible>
          <AccordionItem value={title} className="border-white/10">
            <AccordionTrigger className="px-4 text-slate-200">{title}</AccordionTrigger>
            <AccordionContent>{children}</AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </>
  );
}
