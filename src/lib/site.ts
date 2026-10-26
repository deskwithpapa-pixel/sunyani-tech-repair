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
  hours: "Mon – Sat · 8:00 AM – 6:00 PM",
} as const;

export const whatsappLink = (message = "Hello iAURA Mobile, I'd like to make an enquiry.") =>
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
  { to: "/category/$slug", label: "Smartphones", params: { slug: "smartphones" } },
  { to: "/accessories", label: "Accessories" },
  { to: "/repairs", label: "Repairs" },
  { to: "/deals", label: "Deals", hot: true },
  { to: "/originals", label: "Originals", premium: true },
  { to: "/pre-order", label: "Pre-Orders", hot: true },
  { to: "/contact", label: "Contact" },
];

/** Secondary links kept reachable from the footer / mobile menu. */
export const SECONDARY_NAV: NavLink[] = [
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
  {
    id: "sp-01",
    name: "Sample Smartphone A",
    category: "smartphones",
    price: null,
    emoji: "📱",
    badge: "Sample",
    sample: true,
  },
  {
    id: "sp-02",
    name: "Sample Fast Charger 20W",
    category: "chargers-cables",
    price: null,
    emoji: "🔌",
    sample: true,
  },
  {
    id: "sp-03",
    name: "Sample Braided USB-C Cable",
    category: "chargers-cables",
    price: null,
    emoji: "🧵",
    sample: true,
  },
  {
    id: "sp-04",
    name: "Sample Shockproof Case",
    category: "cases",
    price: null,
    emoji: "🛡️",
    sample: true,
  },
  {
    id: "sp-05",
    name: "Sample Tempered Glass Protector",
    category: "screen-protectors",
    price: null,
    emoji: "✨",
    sample: true,
  },
  {
    id: "sp-06",
    name: "Sample Wireless Earbuds",
    category: "earbuds",
    price: null,
    emoji: "🎧",
    badge: "Sample",
    sample: true,
  },
  {
    id: "sp-07",
    name: "Sample 20,000mAh Power Bank",
    category: "power-banks",
    price: null,
    emoji: "🔋",
    sample: true,
  },
  {
    id: "sp-08",
    name: "Sample Smartwatch Series X",
    category: "smartwatches",
    price: null,
    emoji: "⌚",
    sample: true,
  },
  {
    id: "sp-09",
    name: "Sample Car Charger",
    category: "accessories",
    price: null,
    emoji: "🚗",
    sample: true,
  },
  {
    id: "sp-10",
    name: "Sample Phone Holder",
    category: "accessories",
    price: null,
    emoji: "🧩",
    sample: true,
  },
  {
    id: "sp-11",
    name: "Sample Smartphone B",
    category: "smartphones",
    price: null,
    emoji: "📱",
    sample: true,
  },
  {
    id: "sp-12",
    name: "Sample Wireless Charging Pad",
    category: "chargers-cables",
    price: null,
    emoji: "🔆",
    sample: true,
  },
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

export type Shortcut = { name: string; icon: string; to: string; categorySlug?: string };

export const CATEGORY_SHORTCUTS: Shortcut[] = [
  { name: "Smartphones", icon: "smartphone", to: "/shop", categorySlug: "smartphones" },
  { name: "Phone Accessories", icon: "plug", to: "/accessories" },
  { name: "Chargers & Cables", icon: "cable", to: "/accessories", categorySlug: "chargers-cables" },
  { name: "Earbuds & Headphones", icon: "headphones", to: "/accessories", categorySlug: "earbuds" },
  {
    name: "Power Banks",
    icon: "battery-charging",
    to: "/accessories",
    categorySlug: "power-banks",
  },
  { name: "Phone Cases", icon: "shield", to: "/accessories", categorySlug: "cases" },
  {
    name: "Screen Protectors",
    icon: "sparkles",
    to: "/accessories",
    categorySlug: "screen-protectors",
  },
  { name: "Other Accessories", icon: "package", to: "/accessories", categorySlug: "accessories" },
  { name: "Deals", icon: "percent", to: "/deals" },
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
};

export const TRUST_BADGES = [
  { icon: "truck", title: "Delivery in Sunyani", text: "Ask us for delivery options" },
  { icon: "shield-check", title: "Repair warranty", text: "Confirm cover at drop-off" },
  { icon: "headset", title: "Talk to a human", text: "Call or WhatsApp us Mon–Sat" },
] as const;

/**
 * SAMPLE flash-sale items — placeholder prices, discounts and ratings for
 * layout only. Replace with real inventory from the database.
 */
export const FLASH_SALES: FlashItem[] = [
  {
    id: "fs-01",
    name: "iPhone 15 Pro",
    image: "https://images.unsplash.com/photo-1695653422715-996ec3a0e03a",
    price: 14500,
    oldPrice: 15000,
    discount: 3,
    rating: 4.8,
    reviews: 120,
  },
  {
    id: "fs-02",
    name: "Samsung Galaxy S24",
    image: "https://images.unsplash.com/photo-1707010729792-51368c7e6c46",
    price: 12000,
    oldPrice: 12500,
    discount: 4,
    rating: 4.7,
    reviews: 95,
  },
  {
    id: "fs-03",
    name: "Sony WH-1000XM5",
    image: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb",
    price: 2300,
    oldPrice: 2500,
    discount: 8,
    rating: 4.9,
    reviews: 210,
  },
  {
    id: "fs-04",
    name: "Classic Suit",
    image: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35",
    price: 800,
    oldPrice: 900,
    discount: 11,
    rating: 4.6,
    reviews: 45,
  },
];

export const formatGHS = (n: number) =>
  `GH₵ ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
