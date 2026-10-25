import {
  BadgeCheck,
  BriefcaseBusiness,
  Headphones,
  House,
  Laptop,
  MonitorSmartphone,
  Smartphone,
  Sparkles,
  Watch,
  type LucideIcon,
} from "lucide-react";

import { ACCESSORY_SLUGS } from "@/lib/site";

export type PreorderCategorySlug =
  | "all"
  | "home-appliances"
  | "office-equipment"
  | "smartwatches-wearables"
  | "computing-workstation";

export type PreorderCategory = {
  slug: PreorderCategorySlug;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
};

export const PREORDER_CATEGORIES: PreorderCategory[] = [
  { slug: "all", label: "All", shortLabel: "All", icon: Sparkles },
  {
    slug: "home-appliances",
    label: "Home Appliances",
    shortLabel: "Home",
    icon: House,
  },
  {
    slug: "office-equipment",
    label: "Office Equipment",
    shortLabel: "Office",
    icon: BriefcaseBusiness,
  },
  {
    slug: "smartwatches-wearables",
    label: "Smartwatches & Wearables",
    shortLabel: "Wearables",
    icon: Watch,
  },
  {
    slug: "computing-workstation",
    label: "Computing & Workstation",
    shortLabel: "Computing",
    icon: Laptop,
  },
];

export type OriginalsCategorySlug =
  | "all"
  | "apple"
  | "samsung"
  | "premium-audio"
  | "certified-accessories";

export type OriginalsCategory = {
  slug: OriginalsCategorySlug;
  label: string;
  icon: LucideIcon;
};

export const ORIGINALS_CATEGORIES: OriginalsCategory[] = [
  { slug: "all", label: "All Originals", icon: BadgeCheck },
  { slug: "apple", label: "Apple", icon: Smartphone },
  { slug: "samsung", label: "Samsung", icon: MonitorSmartphone },
  { slug: "premium-audio", label: "Premium Audio", icon: Headphones },
  {
    slug: "certified-accessories",
    label: "Certified Accessories",
    icon: BadgeCheck,
  },
];

type ProductMatchSource = {
  name?: string | null;
  brand?: string | null;
  description?: string | null;
  categorySlug?: string | null;
  categoryName?: string | null;
};

const includesAny = (value: string, terms: string[]) =>
  terms.some((term) => value.includes(term));

const productText = (product: ProductMatchSource) =>
  [product.name, product.brand, product.description, product.categoryName]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

const categoryText = (product: ProductMatchSource) =>
  [product.categorySlug, product.categoryName].filter(Boolean).join(" ").toLowerCase();

export function matchesPreorderCategory(
  product: ProductMatchSource,
  category: PreorderCategorySlug,
) {
  if (category === "all") return true;

  const slug = (product.categorySlug ?? "").toLowerCase();
  const text = productText(product);

  if (category === "home-appliances") {
    return (
      includesAny(slug, ["home-appliances", "home-kitchen", "appliances"]) ||
      includesAny(text, [
        "appliance",
        "vacuum",
        "purifier",
        "blender",
        "microwave",
        "fridge",
        "freezer",
        "air fryer",
        "coffee",
        "kitchen",
        "washing machine",
      ])
    );
  }

  if (category === "office-equipment") {
    return (
      includesAny(slug, ["office-equipment", "office"]) ||
      includesAny(text, [
        "printer",
        "scanner",
        "projector",
        "office",
        "shredder",
        "toner",
        "document",
        "desk",
      ])
    );
  }

  if (category === "smartwatches-wearables") {
    return (
      includesAny(slug, [
        "smartwatches",
        "smartwatches-wearables",
        "wearables",
        "earbuds",
      ]) ||
      includesAny(text, [
        "watch",
        "wearable",
        "fitness",
        "tracker",
        "smart band",
        "headphone",
        "earbud",
        "airpods",
        "buds",
        "hearing",
      ])
    );
  }

  return (
    includesAny(slug, [
      "computing-workstation",
      "computers",
      "laptops",
      "electronics-tech",
    ]) ||
    includesAny(text, [
      "laptop",
      "computer",
      "desktop",
      "workstation",
      "macbook",
      "imac",
      "monitor",
      "keyboard",
      "mouse",
      "tablet",
      "ipad",
      "gaming",
      "rog",
      "ally",
      "steam deck",
      "vision pro",
      "spatial",
      "fold",
      "creator",
      "gimbal",
    ])
  );
}

export function matchesOriginalsCategory(
  product: ProductMatchSource,
  category: OriginalsCategorySlug,
) {
  if (category === "all") return true;

  const slug = (product.categorySlug ?? "").toLowerCase();
  const brand = (product.brand ?? "").toLowerCase();
  const text = productText(product);

  if (category === "apple") {
    return (
      brand.includes("apple") ||
      includesAny(text, ["iphone", "ipad", "macbook", "airpods", "apple watch"])
    );
  }

  if (category === "samsung") {
    return brand.includes("samsung") || text.includes("galaxy");
  }

  if (category === "premium-audio") {
    return (
      includesAny(slug, ["earbuds", "audio", "headphones", "speakers"]) ||
      includesAny(text, [
        "audio",
        "headphone",
        "earbud",
        "speaker",
        "airpods",
        "buds",
        "sony",
        "bose",
        "jbl",
        "marshall",
        "sennheiser",
        "soundcore",
      ])
    );
  }

  return (
    ACCESSORY_SLUGS.includes(slug) ||
    includesAny(categoryText(product), ["accessor"]) ||
    includesAny(text, [
      "case",
      "charger",
      "cable",
      "protector",
      "power bank",
      "adapter",
      "cover",
      "accessory",
    ])
  );
}
