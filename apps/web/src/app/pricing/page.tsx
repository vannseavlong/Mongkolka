import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Faq } from "@/components/landing/faq";
import { NumberedSteps } from "@/components/landing/numbered-steps";
import { Plans } from "@/components/pricing/plans";
import { RequestCta } from "@/components/pricing/request-cta";
import { PRICING_FAQS, REQUEST_STEPS } from "@/components/pricing/content";

export const metadata: Metadata = {
  title: "What's free, what's extra | Mongkolka",
  description: "The standard wedding website and planning tools are free. Custom designs and domains are quoted individually.",
};

export default function PricingPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <SiteHeader />

      <section className="bg-brand-glow px-5 pt-16 pb-8 text-center sm:px-12 sm:pt-24 sm:pb-10">
        <p className="mb-3 text-xs font-medium tracking-[0.22em] text-brand-gold uppercase">Pricing</p>
        <h1 className="font-display mx-auto max-w-3xl text-4xl leading-tight font-medium tracking-tight text-balance sm:text-6xl">
          What&apos;s free, what&apos;s extra
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
          Planning your wedding and sharing the standard website is free. You only pay if you ask for custom work and
          accept our quote.
        </p>
      </section>

      <Plans />
      <NumberedSteps
        eyebrow="Custom work"
        title="How a request works"
        description="The same four steps for a custom design or your own domain."
        steps={REQUEST_STEPS}
        className="sm:grid-cols-2 lg:grid-cols-4"
      />
      <Faq items={PRICING_FAQS} />
      <RequestCta />
      <SiteFooter />
    </main>
  );
}
