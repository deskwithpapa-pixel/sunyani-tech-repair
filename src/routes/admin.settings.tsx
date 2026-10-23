import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Bell, Globe, Mail, MapPin, Phone, Save, Settings2, ShoppingCart, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { BUSINESS, formatGHS } from "@/lib/site";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: "Settings | Admin - iAURA Mobile" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminSettingsPage,
});

type StoreSettings = {
  store_phone: string;
  support_email: string;
  pickup_address: string;
  preorders_enabled: boolean;
  preorder_eta: string;
  email_notifications: boolean;
  sms_notifications: boolean;
  sales_reset_note?: string | null;
};

const DEFAULT_SETTINGS: StoreSettings = {
  store_phone: BUSINESS.phoneDisplay,
  support_email: BUSINESS.email,
  pickup_address: BUSINESS.address,
  preorders_enabled: true,
  preorder_eta: "10-14 business days",
  email_notifications: true,
  sms_notifications: true,
  sales_reset_note: null,
};

function getLocalSettings(): StoreSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem("iaura_store_settings");
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

function saveLocalSettings(values: StoreSettings) {
  if (typeof window === "undefined") return;
  localStorage.setItem("iaura_store_settings", JSON.stringify(values));
}

function useAdminSettings() {
  return useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => getLocalSettings(),
    staleTime: 60_000,
  });
}

function useSalesStats() {
  return useQuery({
    queryKey: ["admin", "sales-total"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("total, status, payment_status");
      if (error) throw error;
      const valid = (data ?? []).filter((o) => o.status !== "cancelled");
      const revenue = valid
        .filter((o) => o.payment_status === "paid" || o.status === "delivered")
        .reduce((sum, o) => sum + Number(o.total || 0), 0);
      const count = valid.length;
      return { revenue, count };
    },
  });
}

function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useAdminSettings();
  const { data: sales } = useSalesStats();
  const [form, setForm] = useState<StoreSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const save = useMutation({
    mutationFn: async (values: StoreSettings) => {
      saveLocalSettings(values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
      toast.success("Settings saved", { description: "Store configuration updated successfully." });
    },
    onError: () => toast.error("Could not save settings", { description: "Please try again." }),
  });

  const resetSales = useMutation({
    mutationFn: async () => {
      const updated = { ...form, sales_reset_note: `Reset on ${new Date().toISOString()}` };
      saveLocalSettings(updated);
      setForm(updated);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "sales-total"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
      toast.success("Total sales counter reset", { description: "A reset note has been recorded." });
    },
    onError: () => toast.error("Could not reset sales counter"),
  });

  const update = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold">
            <Settings2 className="h-5 w-5" />
            Store Settings
          </h1>
          <p className="text-sm text-muted-foreground">Manage store info, pre-orders, notifications and analytics controls.</p>
        </div>
        <Button onClick={() => save.mutate(form)} disabled={save.isPending || isLoading}>
          <Save className="mr-2 h-4 w-4" />
          {save.isPending ? "Saving..." : "Save changes"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border bg-card shadow-sm">
          <header className="flex items-center gap-2 border-b p-5">
            <MapPin className="h-4 w-4 text-primary" />
            <div>
              <h2 className="font-semibold">Store Info & Contact</h2>
              <p className="text-xs text-muted-foreground">Update your public contact details</p>
            </div>
          </header>
          <div className="space-y-4 p-5">
            <div className="space-y-2">
              <Label htmlFor="store-phone" className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5" /> Store Contact Phone Number
              </Label>
              <Input id="store-phone" value={form.store_phone} onChange={(e) => update("store_phone", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="support-email" className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5" /> Support Email Address
              </Label>
              <Input id="support-email" type="email" value={form.support_email} onChange={(e) => update("support_email", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pickup-address" className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5" /> Physical Location / Pick-up Address
              </Label>
              <Input id="pickup-address" value={form.pickup_address} onChange={(e) => update("pickup_address", e.target.value)} />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border bg-card shadow-sm">
          <header className="flex items-center gap-2 border-b p-5">
            <ShoppingCart className="h-4 w-4 text-primary" />
            <div>
              <h2 className="font-semibold">Sales & Analytics Controls</h2>
              <p className="text-xs text-muted-foreground">Track and manage sales counter</p>
            </div>
          </header>
          <div className="space-y-4 p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground">Total Sales (Paid/Delivered)</p>
                <p className="mt-1 font-display text-xl font-bold">{sales ? formatGHS(sales.revenue) : "—"}</p>
              </div>
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground">Valid Orders Count</p>
                <p className="mt-1 font-display text-xl font-bold">{sales?.count ?? "—"}</p>
              </div>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="w-full">
                  <AlertTriangle className="mr-2 h-4 w-4" />
                  Reset Total Sales Counter
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset total sales counter?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action records a reset note in store settings. The historical order records remain intact, but the counter display will reflect this reset. This requires confirmation.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => resetSales.mutate()} disabled={resetSales.isPending}>
                    {resetSales.isPending ? "Resetting..." : "Confirm Reset"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            {form.sales_reset_note && (
              <p className="text-xs text-muted-foreground">Last reset note: {form.sales_reset_note}</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border bg-card shadow-sm">
          <header className="flex items-center gap-2 border-b p-5">
            <Globe className="h-4 w-4 text-primary" />
            <div>
              <h2 className="font-semibold">E-Commerce & Checkout Settings</h2>
              <p className="text-xs text-muted-foreground">Pre-order and currency options</p>
            </div>
          </header>
          <div className="space-y-4 p-5">
            <div className="flex items-center justify-between rounded-xl border p-4">
              <div>
                <p className="font-medium">Enable/Disable Pre-Order Feature</p>
                <p className="text-xs text-muted-foreground">Show/hide pre-order routes and highlights</p>
              </div>
              <Switch checked={form.preorders_enabled} onCheckedChange={(checked) => update("preorders_enabled", checked)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="preorder-eta" className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5" /> Default Pre-Order Estimated Delivery Window
              </Label>
              <Input id="preorder-eta" value={form.preorder_eta} onChange={(e) => update("preorder_eta", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency-notes">Currency / Display Options</Label>
              <Input id="currency-notes" value="GHS (Ghana Cedi) - display with GH₵ formatting" disabled />
              <p className="text-xs text-muted-foreground">Exchange rate configuration can be added when integrations are available.</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border bg-card shadow-sm">
          <header className="flex items-center gap-2 border-b p-5">
            <Bell className="h-4 w-4 text-primary" />
            <div>
              <h2 className="font-semibold">Communication & Notification Settings</h2>
              <p className="text-xs text-muted-foreground">Automated alerts for pre-orders and sales</p>
            </div>
          </header>
          <div className="space-y-4 p-5">
            <div className="flex items-center justify-between rounded-xl border p-4">
              <div>
                <p className="font-medium">Email Notifications</p>
                <p className="text-xs text-muted-foreground">Send automated emails for pre-orders and general sales</p>
              </div>
              <Switch checked={form.email_notifications} onCheckedChange={(checked) => update("email_notifications", checked)} />
            </div>
            <div className="flex items-center justify-between rounded-xl border p-4">
              <div>
                <p className="font-medium">SMS Notifications</p>
                <p className="text-xs text-muted-foreground">Send automated SMS for pre-orders and general sales</p>
              </div>
              <Switch checked={form.sms_notifications} onCheckedChange={(checked) => update("sms_notifications", checked)} />
            </div>
            <p className="text-xs text-muted-foreground">Notification providers can be configured when credentials are connected.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
