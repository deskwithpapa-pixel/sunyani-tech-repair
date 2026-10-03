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

export async function submitRepairRequest(input: {
  userId: string | null;
  name: string;
  phone: string;
  email?: string;
  brand: string;
  model: string;
  issue: string;
  description?: string;
  preferredDate?: string;
}): Promise<string> {
  const { data, error } = await supabase
    .from("repair_requests")
    .insert({
      user_id: input.userId,
      customer_name: input.name.trim().slice(0, 100),
      phone: input.phone.trim().slice(0, 20),
      email: clean(input.email ?? "", 255),
      device_brand: input.brand,
      device_model: clean(input.model, 100),
      issue: input.issue,
      description: clean(input.description ?? "", 2000),
      preferred_date: input.preferredDate || null,
    })
    .select("tracking_code")
    .single();
  if (error) throw error;
  return data.tracking_code;
}

export async function submitTradeInRequest(input: {
  userId: string | null;
  name: string;
  phone: string;
  email?: string;
  brand: string;
  model: string;
  storage?: string;
  condition: string;
  accessories?: string;
  faults?: string;
}): Promise<string> {
  const { data, error } = await supabase
    .from("trade_in_requests")
    .insert({
      user_id: input.userId,
      customer_name: input.name.trim().slice(0, 100),
      phone: input.phone.trim().slice(0, 20),
      email: clean(input.email ?? "", 255),
      device_brand: input.brand,
      device_model: input.model.trim().slice(0, 100),
      storage: clean(input.storage ?? "", 50),
      condition: input.condition,
      accessories: clean(input.accessories ?? "", 500),
      faults: clean(input.faults ?? "", 2000),
    })
    .select("tracking_code")
    .single();
  if (error) throw error;
  return data.tracking_code;
}

export async function submitSellRequest(input: {
  userId: string | null;
  name: string;
  phone: string;
  email?: string;
  brand: string;
  model: string;
  storage?: string;
  condition: string;
  askingPrice?: number | null;
  faults?: string;
}): Promise<string> {
  const { data, error } = await supabase
    .from("sell_requests")
    .insert({
      user_id: input.userId,
      customer_name: input.name.trim().slice(0, 100),
      phone: input.phone.trim().slice(0, 20),
      email: clean(input.email ?? "", 255),
      device_brand: input.brand,
      device_model: input.model.trim().slice(0, 100),
      storage: clean(input.storage ?? "", 50),
      condition: input.condition,
      asking_price: input.askingPrice ?? null,
      faults: clean(input.faults ?? "", 2000),
    })
    .select("tracking_code")
    .single();
  if (error) throw error;
  return data.tracking_code;
}

export const DEVICE_CONDITIONS = [
  "Like new — no marks, works perfectly",
  "Good — light signs of use, works perfectly",
  "Fair — visible wear, works with minor issues",
  "Faulty — has a problem (describe below)",
] as const;

export const STORAGE_OPTIONS = ["16GB", "32GB", "64GB", "128GB", "256GB", "512GB", "1TB", "Not sure"] as const;
