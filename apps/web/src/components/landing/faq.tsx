import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@mongkolka/ui/accordion";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";
import { FAQS, type FaqItem } from "./content";

export function Faq({ items = FAQS }: { items?: FaqItem[] }) {
  return (
    <section className="px-5 py-20 sm:px-12 sm:py-28">
      <div className="mx-auto max-w-3xl">
        <SectionHeading eyebrow="Questions" title="Good to know" />
        <Reveal>
          <Accordion type="single" collapsible className="rounded-3xl border bg-card px-6">
            {items.map((item, index) => (
              <AccordionItem key={item.q} value={`faq-${index}`}>
                <AccordionTrigger className="text-left text-base">{item.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {item.a}
                  {item.link && (
                    <Link
                      href={item.link.href}
                      className="flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
                    >
                      {item.link.label}
                    </Link>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}
