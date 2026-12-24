import type { FaqItem } from "@/components/landing/content";

export const FREE_FEATURES = [
  "A wedding website made from one of our templates",
  "Khmer and English, with a switch for your guests",
  "Guest list with invite links",
  "RSVP that goes straight into your guest list",
  "Wishes and photos from your guests",
  "Budget and gift tracking",
  "Checklist and countdown",
] as const;

export const DESIGN_QUOTE = [
  "What we will deliver",
  "What we need from you, such as photos and text",
  "The timeline",
  "How many rounds of changes are included",
  "The price",
  "How long we support it after delivery",
  "What is not included",
] as const;

export const DOMAIN_POINTS = [
  "You buy the name from a domain registrar, and it belongs to you.",
  "The name must be renewed every year. The quote states the yearly cost and who renews it.",
  "We connect it by hand. After the DNS records are in place, it usually takes up to a day or so to start working.",
  "Your free mongkolka.web.app link keeps working too.",
] as const;

export const REQUEST_STEPS = [
  { title: "Tell us", description: "Say what you would like, and when you need it." },
  { title: "Get a quote", description: "We review your request and send a written quote, or tell you if we can't do it." },
  { title: "You decide", description: "Accept or decline. Nothing starts until you accept." },
  { title: "We do the work", description: "We build it as the quote describes, and you check the result." },
];

export const PRICING_FAQS: FaqItem[] = [
  {
    q: "Why is there no price list?",
    a: "Every custom design and domain is different, so each one is quoted individually. You see the full price before you decide.",
  },
  {
    q: "Do I have to pay to use the standard website?",
    a: "No. The standard website and planning tools are free. You only pay if you ask for custom work and accept the quote.",
  },
  {
    q: "Are there limits on the free website?",
    a: "Yes, for fair use. There are limits on how many photos you and your guests can upload, and on the size of each photo. Please keep your own copy of the photos that matter to you.",
  },
  {
    q: "What happens if my own domain is not renewed?",
    a: "That address stops working. Your website stays available at its free mongkolka.web.app link.",
  },
  {
    q: "Is a custom domain guaranteed to work by a certain date?",
    a: "No. The name has to be available, and part of the setup depends on the registrar and on DNS. Ask early, and wait until it works before you print it on invitations.",
  },
  {
    q: "How do I pay?",
    a: "There is no online payment on Mongkolka. If you accept a quote, we agree on payment with you directly.",
  },
];
