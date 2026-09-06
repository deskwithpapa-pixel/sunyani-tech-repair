export const BUSINESS = {
  name: "iAURA Mobile",
  tagline: "Your Tech. Restored.",
  address: "Opposite YEA Office, Sunyani, Ghana",
  city: "Sunyani",
  region: "Bono Region",
  country: "Ghana",
  phoneDisplay: "+233 20 180 1617",
  phoneTel: "+233201801617",
  whatsapp: "233201801617",
  email: "hello@iauramobile.com", // placeholder — replace with verified business email
  hours: "Mon — Sat · 08:00 — 18:00 (placeholder — confirm actual hours)",
} as const;

export const whatsappLink = (message = "Hello iAURA Mobile, I'd like to make an enquiry.") =>
  `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`;

export const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/repairs", label: "Repairs" },
  { to: "/trade-in", label: "Trade-In" },
  { to: "/buy-sell", label: "Buy & Sell" },
  { to: "/blog", label: "Blog" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export type Category = {
  slug: string;
  name: string;
  description: string;
  emoji: string;
};

export const CATEGORIES: Category[] = [
  { slug: "smartphones", name: "Smartphones", description: "New and pre-owned devices", emoji: "📱" },
  { slug: "chargers-cables", name: "Chargers & Cables", description: "Fast charging, durable cables", emoji: "🔌" },
  { slug: "cases", name: "Phone Cases", description: "Protection with style", emoji: "🛡️" },
  { slug: "screen-protectors", name: "Screen Protectors", description: "Tempered glass & film", emoji: "✨" },
  { slug: "earbuds", name: "Earbuds", description: "Wireless audio", emoji: "🎧" },
  { slug: "power-banks", name: "Power Banks", description: "Portable power", emoji: "🔋" },
  { slug: "smartwatches", name: "Smartwatches", description: "Wearable technology", emoji: "⌚" },
  { slug: "accessories", name: "Other Accessories", description: "Everyday essentials", emoji: "🧩" },
];

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number | null; // null = price on request
  emoji: string;
  badge?: string;
  sample: true;
};

/** SAMPLE catalog data only — replace with real inventory from the database. */
export const SAMPLE_PRODUCTS: Product[] = [
  { id: "sp-01", name: "Sample Smartphone A", category: "smartphones", price: null, emoji: "📱", badge: "Sample", sample: true },
  { id: "sp-02", name: "Sample Fast Charger 20W", category: "chargers-cables", price: null, emoji: "🔌", sample: true },
  { id: "sp-03", name: "Sample Braided USB-C Cable", category: "chargers-cables", price: null, emoji: "🧵", sample: true },
  { id: "sp-04", name: "Sample Shockproof Case", category: "cases", price: null, emoji: "🛡️", sample: true },
  { id: "sp-05", name: "Sample Tempered Glass Protector", category: "screen-protectors", price: null, emoji: "✨", sample: true },
  { id: "sp-06", name: "Sample Wireless Earbuds", category: "earbuds", price: null, emoji: "🎧", badge: "Sample", sample: true },
  { id: "sp-07", name: "Sample 20,000mAh Power Bank", category: "power-banks", price: null, emoji: "🔋", sample: true },
  { id: "sp-08", name: "Sample Smartwatch Series X", category: "smartwatches", price: null, emoji: "⌚", sample: true },
  { id: "sp-09", name: "Sample Car Charger", category: "accessories", price: null, emoji: "🚗", sample: true },
  { id: "sp-10", name: "Sample Phone Holder", category: "accessories", price: null, emoji: "🧩", sample: true },
  { id: "sp-11", name: "Sample Smartphone B", category: "smartphones", price: null, emoji: "📱", sample: true },
  { id: "sp-12", name: "Sample Wireless Charging Pad", category: "chargers-cables", price: null, emoji: "🔆", sample: true },
];

export const SERVICES = [
  {
    title: "Phone Repairs",
    description: "Screen replacement, battery, charging port, water damage and board-level diagnostics.",
    to: "/repairs",
    icon: "wrench",
  },
  {
    title: "Accessories",
    description: "Chargers, cables, cases, screen protectors, earbuds and power banks.",
    to: "/accessories",
    icon: "cable",
  },
  {
    title: "Devices",
    description: "Smartphones and smartwatches sourced and checked before they reach you.",
    to: "/shop",
    icon: "smartphone",
  },
  {
    title: "Trade-In & Resale",
    description: "Trade an old device or sell it through iAURA. Coming soon.",
    to: "/trade-in",
    icon: "repeat",
  },
] as const;

export const REPAIR_ISSUES = [
  "Cracked / broken screen",
  "Battery draining fast",
  "Not charging",
  "Water / liquid damage",
  "Won't power on",
  "Speaker or microphone fault",
  "Camera fault",
  "Software / system issue",
  "Other (describe below)",
] as const;

export const DEVICE_BRANDS = [
  "Apple",
  "Samsung",
  "Tecno",
  "Infinix",
  "itel",
  "Xiaomi / Redmi",
  "Huawei",
  "Nokia",
  "Oppo",
  "Google Pixel",
  "Other",
] as const;

/** Placeholder editorial content — replace with real published articles. */
export const BLOG_POSTS = [
  {
    slug: "care-for-your-phone-battery",
    title: "How to care for your phone battery",
    excerpt: "Simple charging habits that extend the life of a modern lithium battery.",
    category: "Guides",
    date: "Coming soon",
  },
  {
    slug: "screen-protector-guide",
    title: "Choosing the right screen protector",
    excerpt: "Tempered glass, hydrogel or film — what actually protects your display.",
    category: "Accessories",
    date: "Coming soon",
  },
  {
    slug: "water-damage-first-steps",
    title: "First steps after water damage",
    excerpt: "What to do — and what never to do — in the first hour.",
    category: "Repairs",
    date: "Coming soon",
  },
];

export const BRANDS = [
  "Apple",
  "Samsung",
  "Tecno",
  "Infinix",
  "itel",
  "Xiaomi",
  "Huawei",
  "Oppo",
  "Nokia",
  "Google",
];

/* ---------------------------------------------------------------
 * Homepage merchandising data.
 * All products, prices, ratings and discounts below are SAMPLE
 * placeholders for layout only — replace with real inventory.
 * ------------------------------------------------------------- */

export const TOP_BAR_LINKS = [
  { label: "Track Order", to: "/track-order" },
  { label: "Help Center", to: "/contact" },
  { label: "Sell on iAURA", to: "/buy-sell" },
] as const;

export type Shortcut = { name: string; icon: string; to: string };

export const CATEGORY_SHORTCUTS: Shortcut[] = [
  { name: "Smartphones", icon: "smartphone", to: "/shop" },
  { name: "Phone Accessories", icon: "plug", to: "/accessories" },
  { name: "Chargers & Cables", icon: "cable", to: "/accessories" },
  { name: "Earbuds & Headphones", icon: "headphones", to: "/accessories" },
  { name: "Power Banks", icon: "battery-charging", to: "/accessories" },
  { name: "Phone Cases", icon: "shield", to: "/accessories" },
  { name: "Screen Protectors", icon: "sparkles", to: "/accessories" },
  { name: "Other Accessories", icon: "package", to: "/accessories" },
  { name: "Deals", icon: "percent", to: "/shop" },
];

export type FlashItem = {
  id: string;
  name: string;
  image: string;
  price: number;
  oldPrice: number;
  discount: number;
  rating: number;
  reviews: number;
  sample: true;
};

export const TRUST_BADGES = [
  { icon: "truck", title: "Delivery in Sunyani", text: "Ask us for delivery options" },
  { icon: "shield-check", title: "Repair warranty", text: "Confirm cover at drop-off" },
  { icon: "headset", title: "Talk to a human", text: "Call or WhatsApp us any day" },
] as const;
