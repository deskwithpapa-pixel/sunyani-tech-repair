import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type RequestStatus = Database["public"]["Enums"]["request_status"];

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  submitted: "Received",
  reviewing: "Under review",
  quoted: "Quote sent",
  accepted: "Accepted",
  in_progress: "In progress",
  ready: "Ready for collection",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
};

/** Ordered steps shown on the tracking progress bar. */
export const REQUEST_STEPS: RequestStatus[] = [
  "submitted",
  "reviewing",
  "quoted",
  "accepted",
  "in_progress",
  "ready",
  "completed",
];

export type RequestKind = "repair" | "trade-in" | "sell";

const TABLE: Record<RequestKind, "repair_requests" | "trade_in_requests" | "sell_requests"> = {
  repair: "repair_requests",
  "trade-in": "trade_in_requests",
  sell: "sell_requests",
};

export type RequestRow = {
  id: string;
  tracking_code: string;
  customer_name: string;
  phone: string;
  device_brand: string;
  device_model: string | null;
  status: RequestStatus;
  created_at: string;
  issue?: string | null;
  condition?: string | null;
  asking_price?: number | null;
};

/** Look up a request by tracking code. RLS only exposes rows the caller owns,
 *  so guests must be signed in to track — the page handles that. */
export const trackRequestQuery = (kind: RequestKind, code: string) =>
  queryOptions({
    queryKey: ["track-request", kind, code],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLE[kind])
        .select("*")
        .eq("tracking_code", code.trim().toUpperCase())
        .maybeSingle();
      if (error) throw error;
      return data as unknown as RequestRow | null;
    },
  });

export const myRequestsQuery = (kind: RequestKind, userId: string) =>
  queryOptions({
    queryKey: ["my-requests", kind, userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLE[kind])
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as RequestRow[];
    },
  });

const clean = (v: string, max: number) => v.trim().slice(0, max) || null;

type RequestRpcResult = { tracking_code: string }[] | null;

function trackingCodeFromRpc(data: RequestRpcResult): string {
  const code = data?.[0]?.tracking_code;
  if (!code) throw new Error("Request submission failed");
  return code;
}

function imageUrlsForRpc(imageUrls?: string[] | null): string[] | null {
  return imageUrls && imageUrls.length > 0 ? imageUrls : null;
}

/**
 * Turns storage/RLS/network failures from public request forms into a message a
 * customer can act on, mirroring the admin-side error mapping. The database owns
 * write access, so a rejected insert usually means the session expired or the
 * connection dropped mid-request.
 */
export function requestErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (/row-level security|permission denied|insufficient privilege|jwt|not authorized/i.test(message)) {
    return "We couldn't save your request. Please refresh the page and try again, or contact us on WhatsApp.";
  }
  if (/failed to fetch|networkerror|network request failed|load failed|fetch/i.test(message)) {
    return "We couldn't reach our server. Check your connection and try again.";
  }
  return "Something went wrong sending your request. Please try again or call us.";
}

export async function submitRepairRequest(input: {
  name: string;
  phone: string;
  email?: string;
  brand: string;
  model: string;
  issue: string;
  description?: string;
  preferredDate?: string;
  imageUrls?: string[];
  userId?: string | null;
}): Promise<string> {
  const { data, error } = await supabase.rpc("submit_repair_request", {
    _customer_name: input.name,
    _phone: input.phone,
    _email: input.email ?? null,
    _device_brand: input.brand,
    _device_model: input.model,
    _issue: input.issue,
    _description: input.description ?? null,
    _preferred_date: input.preferredDate || null,
    _image_urls: imageUrlsForRpc(input.imageUrls),
  });

  if (error) throw error;
  return trackingCodeFromRpc(data);
}

export async function submitTradeInRequest(input: {
  name: string;
  phone: string;
  email?: string;
  brand: string;
  model: string;
  storage?: string;
  condition: string;
  accessories?: string;
  faults?: string;
  imageUrls?: string[];
  userId?: string | null;
}): Promise<string> {
  const { data, error } = await supabase.rpc("submit_trade_in_request", {
    _customer_name: input.name,
    _phone: input.phone,
    _email: input.email ?? null,
    _device_brand: input.brand,
    _device_model: input.model,
    _storage: input.storage ?? null,
    _condition: input.condition,
    _accessories: input.accessories ?? null,
    _faults: input.faults ?? null,
    _image_urls: imageUrlsForRpc(input.imageUrls),
  });

  if (error) throw error;
  return trackingCodeFromRpc(data);
}

export async function submitSellRequest(input: {
  name: string;
  phone: string;
  email?: string;
  brand: string;
  model: string;
  storage?: string;
  condition: string;
  faults?: string;
  askingPrice?: number | null;
  imageUrls?: string[];
  userId?: string | null;
}): Promise<string> {
  const { data, error } = await supabase.rpc("submit_sell_request", {
    _customer_name: input.name,
    _phone: input.phone,
    _email: input.email ?? null,
    _device_brand: input.brand,
    _device_model: input.model,
    _storage: input.storage ?? null,
    _condition: input.condition,
    _asking_price: input.askingPrice ?? null,
    _faults: input.faults ?? null,
    _image_urls: imageUrlsForRpc(input.imageUrls),
  });

  if (error) throw error;
  return trackingCodeFromRpc(data);
}

export async function submitPreOrderRequest(input: {
  name: string;
  phone: string;
  email?: string | undefined;
  item: string;
  details?: string | undefined;
  quantity?: number;
  productId?: string | null;
}): Promise<string> {
  const { data, error } = await supabase.rpc("submit_pre_order_request", {
    _customer_name: input.name,
    _phone: input.phone,
    _email: input.email ?? null,
    _item_name: input.item,
    _details: input.details ?? null,
    _product_id: input.productId ?? null,
    _quantity: input.quantity ?? 1,
  });

  if (error) throw error;
  return trackingCodeFromRpc(data);
}

export async function submitContactMessage(input: {
  name: string;
  phone: string;
  email?: string;
  subject?: string;
  message: string;
}): Promise<void> {
  const { error } = await supabase.from("contact_messages").insert({
    name: input.name.trim().slice(0, 100),
    phone: clean(input.phone, 20),
    email: clean(input.email ?? "", 255),
    subject: clean(input.subject ?? "Website enquiry", 150),
    message: input.message.trim().slice(0, 2000),
  });
  if (error) throw error;
}

export const DEVICE_CONDITIONS = [
  "Like new — no marks, works perfectly",
  "Good — light signs of use, works perfectly",
  "Fair — visible wear, works with minor issues",
  "Faulty — has a problem (describe below)",
] as const;

export const STORAGE_OPTIONS = ["16GB", "32GB", "64GB", "128GB", "256GB", "512GB", "1TB", "Not sure"] as const;
