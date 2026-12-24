import { Gift } from "lucide-react";

/** First thing on the page: the website is free, and asking is free. */
export function Intro() {
  return (
    <section aria-labelledby="services-free-title" className="flex gap-3 rounded-xl border bg-muted/40 p-4 sm:p-6">
      <Gift className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-1">
        <h2 id="services-free-title" className="font-medium">
          Your wedding website is free, and it stays free
        </h2>
        <p className="text-sm text-muted-foreground">
          You do not need anything on this page to share your website with your guests. If you would like something made just for you, tell us about
          it. Sending a request costs nothing: we read it, send you a quote, and you decide.
        </p>
      </div>
    </section>
  );
}
