import { STORE_CONFIG } from "@/config/store";

export const BUSINESS = {
  name: "iAura",
  tagline: "Shop Smarter, Live Better.",
  country: "Ghana",
  phone: STORE_CONFIG.phone,
  phoneDisplay: STORE_CONFIG.phone.display,
  phoneTel: STORE_CONFIG.phone.raw,
  whatsapp: STORE_CONFIG.phone.raw,
  email: STORE_CONFIG.email,
  supportHours: "Mon – Sat · 8:00 AM – 6:00 PM",
} as const;

// Change this once iAura has its own domain. Used for link-preview images and product links.
export const SITE_URL = "https://iaura.deskwithpapa.workers.dev";

export const whatsappLink = (message = "Hello iAura, I'd like to make an enquiry.") =>
  `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`;

export const PAYMENT_CONFIG = STORE_CONFIG.payment;

export const paymentConfigured = PAYMENT_CONFIG.methods.some(
  (method) => method.number.replace(/\D/g, "").length >= 9,
);

/** Main purple navigation bar — matches the reference design. */
export type NavLink = {
  to: string;
  label: string;
  hot?: boolean;
  premium?: boolean;
  /** Present when `to` points at a dynamic route such as /category/$slug. */
  params?: { slug: string };
};

export const NAV_LINKS: NavLink[] = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/accessories", label: "Accessories" },
  { to: "/deals", label: "Deals", hot: true },
  { to: "/originals", label: "Originals", premium: true },
  { to: "/pre-order", label: "Pre-orders", hot: true },
];

/** Secondary links kept reachable from the footer / mobile menu. */
export const SECONDARY_NAV: NavLink[] = [
  { to: "/services", label: "Services" },
  { to: "/blog", label: "Blog" },
  { to: "/about", label: "About" },
  { to: "/wishlist", label: "Wishlist" },
];

export type Category = {
  slug: string;
  name: string;
  description: string;
  emoji: string;
};

/**
 * Static mirror of the `categories` table — used as a fallback when the
 * database is unreachable. The live list is loaded from Supabase.
 */
export const CATEGORIES: Category[] = [
  {
    slug: "smartphones",
    name: "Smartphones",
    description: "Latest phones from Apple, Samsung, Tecno and more",
    emoji: "📱",
  },
  {
    slug: "electronics-tech",
    name: "Electronics & Tech",
    description: "Smartphones, Laptops, Audio",
    emoji: "📱",
  },
  {
    slug: "home-appliances",
    name: "Home Appliances",
    description: "Smart home appliances and time-saving devices",
    emoji: "🏠",
  },
  {
    slug: "office-equipment",
    name: "Office Equipment",
    description: "Printers, scanners, monitors and office essentials",
    emoji: "💼",
  },
  {
    slug: "smartwatches-wearables",
    name: "Smartwatches & Wearables",
    description: "Smartwatches, fitness trackers and wearable audio",
    emoji: "⌚",
  },
  {
    slug: "computing-workstation",
    name: "Computing & Workstation",
    description: "Laptops, desktops and creator workstations",
    emoji: "💻",
  },
  {
    slug: "chargers-cables",
    name: "Chargers & Cables",
    description: "Fast chargers, USB-C cables and adapters",
    emoji: "🔌",
  },
  {
    slug: "cases",
    name: "Phone Cases",
    description: "Shockproof, clear and rugged covers",
    emoji: "🛡️",
  },
  {
    slug: "screen-protectors",
    name: "Screen Protectors",
    description: "Tempered glass and hydrogel films",
    emoji: "✨",
  },
  {
    slug: "earbuds",
    name: "Earbuds & Headphones",
    description: "Wireless earbuds and over-ear headphones",
    emoji: "🎧",
  },
  {
    slug: "power-banks",
    name: "Power Banks",
    description: "10,000mAh to 30,000mAh power banks",
    emoji: "🔋",
  },
  {
    slug: "smartwatches",
    name: "Smartwatches",
    description: "Fitness trackers and smart watches",
    emoji: "⌚",
  },
  {
    slug: "accessories",
    name: "Other Accessories",
    description: "Car chargers, holders and everyday add-ons",
    emoji: "🧩",
  },
  {
    slug: "tech-repair-parts",
    name: "Tech Repair & Spare Parts",
    description: "Replacement Screens, Batteries, Toolkits",
    emoji: "🛠️",
  },
  {
    slug: "mens-fashion",
    name: "Men's Fashion",
    description: "Shirts, Trousers, Sneakers, Watches",
    emoji: "👔",
  },
  {
    slug: "womens-fashion",
    name: "Women's Fashion",
    description: "Dresses, Handbags, Heels",
    emoji: "👗",
  },
  {
    slug: "health-beauty",
    name: "Health & Beauty",
    description: "Fragrances, Skincare",
    emoji: "💄",
  },
  {
    slug: "home-kitchen",
    name: "Home & Kitchen",
    description: "Small Appliances, Decor",
    emoji: "🏠",
  },
];

/** Slugs that make up the accessories department. */
export const ACCESSORY_SLUGS = [
  "chargers-cables",
  "cases",
  "screen-protectors",
  "earbuds",
  "power-banks",
  "smartwatches",
  "accessories",
];

export const SERVICES = [
  {
    title: "Phone Repairs",
    description:
      "Screen replacement, battery, charging port, water damage and board-level diagnostics.",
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
    description: "Trade an old device or sell it through iAura.",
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

export const formatGHS = (n: number) =>
  `GH₵ ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
