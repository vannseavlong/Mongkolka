import type { ReactNode } from "react";
import { Check, Globe, Heart, Palette, type LucideIcon } from "lucide-react";
import { Button } from "@mongkolka/ui/button";
import { COUPLE_URL } from "@/lib/app-urls";
import { Reveal } from "@/components/landing/reveal";
import { DESIGN_QUOTE, DOMAIN_POINTS, FREE_FEATURES } from "./content";

function CheckList({ items, className = "" }: { items: readonly string[]; className?: string }) {
  return (
    <ul className={`grid gap-3 ${className}`}>
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <Check className="mt-1 size-4 shrink-0 text-primary" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function PlanCard({
  icon: Icon,
  title,
  price,
  intro,
  highlight = false,
  children,
}: {
  icon: LucideIcon;
  title: string;
  price: string;
  intro: string;
  highlight?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex h-full flex-col gap-6 rounded-3xl border bg-card p-6 sm:p-9 ${
        highlight ? "border-brand-line shadow-xl shadow-primary/10" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-tint">
          <Icon className="size-5 text-primary" />
        </div>
        <span className="rounded-full bg-brand-tint px-4 py-1.5 text-sm font-medium text-primary">{price}</span>
      </div>
      <div>
        <h2 className="font-display mb-2 text-3xl font-medium">{title}</h2>
        <p className="text-muted-foreground">{intro}</p>
      </div>
      {children}
    </div>
  );
}

export function Plans() {
  return (
    <section className="px-5 py-16 sm:px-12 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-2">
        <Reveal className="lg:col-span-2">
          <PlanCard
            icon={Heart}
            title="Standard website and planning"
            price="Free"
            intro="Plan your wedding and share it with your guests. We review each new account before it opens."
            highlight
          >
            <CheckList items={FREE_FEATURES} className="sm:grid-cols-2 sm:gap-x-10" />
            <p className="rounded-2xl bg-brand-wash px-5 py-4 text-sm">
              Your address: <span className="font-medium break-words">mongkolka.web.app/your-name</span>
            </p>
            <Button size="lg" asChild className="h-12 px-7 text-base sm:self-start">
              <a href={COUPLE_URL}>Start planning for free</a>
            </Button>
          </PlanCard>
        </Reveal>

        <Reveal className="h-full">
          <PlanCard
            icon={Palette}
            title="Custom design"
            price="Quoted individually"
            intro="A design made for your wedding, when a template is not enough. Work starts only after you accept the quote."
          >
            <div>
              <h3 className="mb-3 font-medium">Your quote states</h3>
              <CheckList items={DESIGN_QUOTE} />
            </div>
          </PlanCard>
        </Reveal>

        <Reveal className="h-full" delay={0.1}>
          <PlanCard
            icon={Globe}
            title="Your own domain"
            price="Quoted individually"
            intro="Share your website at your own address, such as your-names.com. We set it up by hand."
          >
            <div>
              <h3 className="mb-3 font-medium">Good to know first</h3>
              <CheckList items={DOMAIN_POINTS} />
            </div>
          </PlanCard>
        </Reveal>
      </div>
    </section>
  );
}
