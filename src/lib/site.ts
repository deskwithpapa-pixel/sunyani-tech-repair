import { STORE_CONFIG } from "@/config/store";

export const BUSINESS = {
  name: "iAURA Mobile",
  tagline: "Your Tech. Restored.",
  address: "Opposite YEA Office, Sunyani, Ghana",
  city: "Sunyani",
  region: "Bono Region",
  country: "Ghana",
  phone: STORE_CONFIG.phone,
  phoneDisplay: STORE_CONFIG.phone.display,
  phoneTel: STORE_CONFIG.phone.raw,
  whatsapp: STORE_CONFIG.phone.raw,
  email: STORE_CONFIG.email,
  hours: "Mon — Sat · 08:00 — 18:00 (placeholder — confirm actual hours)",
} as const;

export const whatsappLink = (message = "Hello iAURA Mobile, I'd like to make an enquiry.") =>
  `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`;

/** Main purple navigation bar — matches the reference design. */
export const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Smartphones" },
  { to: "/accessories", label: "Accessories" },
  { to: "/repairs", label: "Repairs" },
  { to: "/trade-in", label: "Trade-In" },
  { to: "/buy-sell", label: "Buy & Sell" },
  { to: "/shop", label: "Deals", hot: true },
  { to: "/contact", label: "Contact" },
] as const;

/** Secondary links kept reachable from the footer / mobile menu. */
export const SECONDARY_NAV = [
  { to: "/blog", label: "Blog" },
  { to: "/about", label: "About" },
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

import pPhone from "@/assets/p-phone.jpg";
import pEarbuds from "@/assets/p-earbuds.jpg";
import pWatch from "@/assets/p-watch.jpg";
import pPowerbank from "@/assets/p-powerbank.jpg";
import pCase from "@/assets/p-case.jpg";
import pCable from "@/assets/p-cable.jpg";

/**
 * SAMPLE flash-sale items — placeholder prices, discounts and ratings for
 * layout only. Replace with real inventory from the database.
 */
export const FLASH_SALES: FlashItem[] = [
  { id: "fs-01", name: "Sample Smartphone X20", image: pPhone, price: 1299, oldPrice: 1599, discount: 19, rating: 4.5, reviews: 24, sample: true },
  { id: "fs-02", name: "Sample Wireless Earbuds Pro", image: pEarbuds, price: 249, oldPrice: 349, discount: 29, rating: 4.4, reviews: 18, sample: true },
  { id: "fs-03", name: "Sample Smartwatch Series 6", image: pWatch, price: 499, oldPrice: 650, discount: 23, rating: 4.6, reviews: 12, sample: true },
  { id: "fs-04", name: "Sample 20,000mAh Power Bank", image: pPowerbank, price: 189, oldPrice: 260, discount: 27, rating: 4.3, reviews: 31, sample: true },
  { id: "fs-05", name: "Sample Shockproof Case", image: pCase, price: 59, oldPrice: 85, discount: 31, rating: 4.2, reviews: 40, sample: true },
  { id: "fs-06", name: "Sample Braided USB-C Cable", image: pCable, price: 39, oldPrice: 60, discount: 35, rating: 4.1, reviews: 22, sample: true },
];

export const formatGHS = (n: number) =>
  `GH₵ ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
