import { Heart, Mail, Store, Tag } from "lucide-react";
import { Card, CardContent } from "@mongkolka/ui/card";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ContactForm } from "@/components/contact-form";
import { COUPLE_URL, VENDOR_URL } from "@/lib/app-urls";

const HELPFUL_LINKS = [
  { icon: Tag, text: "Wondering what is free and what costs extra?", label: "See pricing", href: "/pricing" },
  { icon: Heart, text: "Planning your own wedding?", label: "Open the couple portal", href: COUPLE_URL },
  { icon: Store, text: "Running a wedding business?", label: "Open the vendor portal", href: VENDOR_URL },
];

const FAQS = [
  {
    question: "How do I register as a couple?",
    answer:
      "Click \"Start planning\" and sign up with Google or your email. We review each new account before it opens. Once yours is approved, you can invite your partner to plan with you.",
  },
  {
    question: "Is it free to list as a vendor?",
    answer:
      "Yes. Click \"For vendors\" and sign up to submit your business. We review and approve new vendors before they appear in the marketplace.",
  },
  {
    question: "Is the platform available in Khmer?",
    answer: "Wedding websites are: guests can switch between Khmer and English. The planning portal itself is in English.",
  },
  {
    question: "How do I reach a vendor I find in the marketplace?",
    answer: "Vendor pages list their services and portfolio today; direct messaging isn't available yet.",
  },
];

export default function ContactPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <SiteHeader />

      <section className="flex flex-col items-center gap-2 px-6 py-16 text-center sm:px-12">
        <h1 className="text-lg font-medium text-primary">Contact Us</h1>
        <p className="text-2xl font-medium tracking-tight sm:text-3xl">We&apos;d love to hear from you</p>
      </section>

      <section className="px-6 pb-16 sm:px-12">
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardContent className="pt-6">
              <h2 className="mb-6 font-medium text-primary">Get In Touch</h2>
              <ContactForm />
            </CardContent>
          </Card>

          <div className="flex flex-col gap-6">
            <Card>
              <CardContent className="flex flex-col gap-5 pt-6">
                <h2 className="font-medium text-primary">Before You Write</h2>
                {HELPFUL_LINKS.map((item) => (
                  <div key={item.href} className="flex items-start gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                      <item.icon className="size-4 text-primary" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-sm">{item.text}</p>
                      <a
                        href={item.href}
                        className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
                      >
                        {item.label}
                      </a>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="flex flex-col gap-2 rounded-xl bg-gradient-to-br from-primary to-accent p-6 text-primary-foreground">
              <Mail className="size-5" />
              <h2 className="font-medium">How We Reply</h2>
              <p className="text-sm text-primary-foreground/90">
                This form is the way to reach us. We reply by email, so please check that your address is correct.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-6 px-6 pb-16 sm:px-12">
        <p className="text-center text-sm font-medium text-primary">Frequently Asked Questions</p>
        <div className="mx-auto flex w-full max-w-3xl flex-col divide-y">
          {FAQS.map((faq) => (
            <div key={faq.question} className="flex flex-col gap-1 py-4">
              <h3 className="font-medium">{faq.question}</h3>
              <p className="text-sm text-muted-foreground">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
