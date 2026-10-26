import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const ORDER_STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"] as const;

export const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Packing",
  shipped: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const myOrdersQuery = (userId: string) =>
  queryOptions({
    queryKey: ["my-orders", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, status, payment_status, payment_method, payment_reported_at, delivery_method, delivery_fee, subtotal, total, created_at, order_items(id, product_name, quantity, unit_price, line_total)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export type MyOrder = Awaited<ReturnType<NonNullable<ReturnType<typeof myOrdersQuery>["queryFn"]>>>[number];
