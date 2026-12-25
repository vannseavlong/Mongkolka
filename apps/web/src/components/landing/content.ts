import {
  Camera,
  Flower2,
  Gem,
  LayoutTemplate,
  Palette,
  PenLine,
  Store,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

/** Static stock photo from public/landing (Unsplash licence, downloaded once). `width` is one of the saved sizes. */
export function photo(name: string, width: 700 | 1200 | 1600): string {
  return `/landing/${name}-${width}.jpg`;
}

export const IMAGES = {
  heroMain: "heroMain",
  heroRings: "heroRings",
  story: "story",
  ctaBackdrop: "ctaBackdrop",
  venue: "venue",
  tableDecor: "tableDecor",
  florals: "florals",
  photography: "photography",
  reception: "reception",
  mood: "mood",
  bouquet: "bouquet",
  signage: "signage",
} as const;

export const STATS = [
  { value: "Free", label: "Standard website and planning tools" },
  { value: "Together", label: "Plan with your partner" },
  { value: "One link", label: "Story, schedule and RSVP" },
  { value: "KH · EN", label: "Khmer and English" },
] as const;

export const STEPS: { title: string; description: string }[] = [
  {
    title: "Create your space",
    description: "Sign up free and set the date. Once we approve your account, invite your partner and plan together.",
  },
  {
    title: "Plan with confidence",
    description: "Track guests, budget and your checklist while a countdown keeps the big day in sight.",
  },
  {
    title: "Share your website",
    description: "Pick a template, make it yours, and send one link for the story, schedule and RSVP.",
  },
];

export const FEATURES: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: PenLine,
    title: "Smart planning tools",
    description: "Guests, budget, checklist and countdown milestones, shared with your partner.",
  },
  {
    icon: Palette,
    title: "Digital wedding websites",
    description: "Pick a template, adjust the colours, and share your story with the people you love.",
  },
  {
    icon: Store,
    title: "Vendor marketplace",
    description: "Browse photographers, salons, hotels and more from local vendors.",
  },
  {
    icon: LayoutTemplate,
    title: "Flexible templates",
    description: "Change the sections, colours and fonts of your template until it feels like yours.",
  },
];

export const STORY_POINTS = [
  "Made for Cambodian weddings, in Khmer and English",
  "Free standard website for couples, simple for vendors to join",
  "One link for your guests: story, schedule, photos and RSVP",
] as const;

export const CATEGORIES: { icon: LucideIcon; label: string; image: string }[] = [
  { icon: Camera, label: "Photography", image: IMAGES.photography },
  { icon: Gem, label: "Hotels", image: IMAGES.venue },
  { icon: Flower2, label: "Decoration", image: IMAGES.florals },
  { icon: UtensilsCrossed, label: "Food service", image: IMAGES.tableDecor },
];

export const SHOWCASE = [
  { id: IMAGES.bouquet, alt: "A bride holding a bouquet in warm light", span: "md:row-span-2" },
  { id: IMAGES.reception, alt: "A reception table with colourful flowers", span: "" },
  { id: IMAGES.mood, alt: "A couple's veil caught in the wind", span: "md:row-span-2" },
  { id: IMAGES.signage, alt: "A rustic Mr and Mrs wedding sign", span: "" },
  { id: IMAGES.venue, alt: "A garden wedding aisle lined with roses", span: "" },
  { id: IMAGES.tableDecor, alt: "A long wedding table with wildflower centrepieces", span: "" },
] as const;

export type FaqItem = { q: string; a: string; link?: { href: string; label: string } };

export const FAQS: FaqItem[] = [
  {
    q: "Is Mongkolka really free for couples?",
    a: "Yes. The planning tools and the standard wedding website are free. A custom design or your own domain is extra, and we quote each one individually.",
    link: { href: "/pricing", label: "See what's free and what's extra" },
  },
  {
    q: "Can my guests read the website in Khmer?",
    a: "Yes. Guests can switch the website between Khmer and English. Your own text, such as your story, appears as you wrote it.",
  },
  {
    q: "Why does Mongkolka ask for my Google Drive?",
    a: "To save your wedding photos in your own Drive, in a Mongkolka folder, and show them on your website. You choose whether to connect it, and you can disconnect at any time.",
    link: { href: "/privacy", label: "Read our Privacy Policy" },
  },
  {
    q: "Can I plan together with my partner?",
    a: "Yes. Once your account is approved, invite your partner and you both see the same guests, budget and checklist.",
  },
  {
    q: "I run a wedding business. How do I join?",
    a: "Use the “List your business” button to create a vendor profile. We review new vendors before they appear in the marketplace.",
  },
];
