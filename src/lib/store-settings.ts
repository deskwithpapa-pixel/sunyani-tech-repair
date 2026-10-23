export type StoreSettingsLocal = {
  store_phone: string;
  support_email: string;
  pickup_address: string;
  preorders_enabled: boolean;
  preorder_eta: string;
  email_notifications: boolean;
  sms_notifications: boolean;
  sales_reset_note?: string | null;
};
