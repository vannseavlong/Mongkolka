import Link from "next/link";
import { Button } from "@mongkolka/ui/button";
import { COUPLE_URL } from "@/lib/app-urls";
import { Reveal } from "@/components/landing/reveal";
import { SectionHeading } from "@/components/landing/section-heading";

export function RequestCta() {
  return (
    <section className="bg-brand-wash px-5 py-20 sm:px-12 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Ask for a quote"
          title="Want something custom?"
          description="Asking is free. If you have a couple account, send your request there so we can see your website. No account yet? Use the contact form."
        />
        <Reveal className="flex flex-col justify-center gap-3 sm:flex-row">
          <Button size="lg" asChild className="h-12 px-7 text-base">
            <a href={`${COUPLE_URL}/services`}>Request in the couple portal</a>
          </Button>
          <Button size="lg" variant="outline" asChild className="h-12 bg-card/60 px-7 text-base">
            <Link href="/contact">Use the contact form</Link>
          </Button>
        </Reveal>
      </div>
    </section>
  );
}
