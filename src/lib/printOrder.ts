import { BUSINESS, formatGHS } from "@/lib/site";

export type PrintableOrder = {
  order_number: string;
  created_at: string;
  status: string;
  payment_status: string;
  payment_method: string | null;
  delivery_method: string;
  contact_name: string | null;
  contact_phone: string | null;
  street_address: string | null;
  area: string | null;
  city: string | null;
  region: string | null;
  landmark: string | null;
  instructions: string | null;
  notes: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  order_items: { product_name: string; quantity: number; line_total: number }[];
};

/** Each switch decides whether that block appears on the printed paper. */
export type PrintOptions = {
  header: boolean;
  orderNumber: boolean;
  name: boolean;
  phone: boolean;
  address: boolean;
  landmark: boolean;
  note: boolean;
  items: boolean;
  itemPrices: boolean;
  totals: boolean;
  collect: boolean;
  signatures: boolean;
};

export const PRINT_FIELDS: { key: keyof PrintOptions; label: string; hint?: string }[] = [
  { key: "header", label: "iAURA name at the top" },
  { key: "orderNumber", label: "Order number and date" },
  { key: "name", label: "Customer name" },
  { key: "phone", label: "Customer phone number" },
  { key: "address", label: "Delivery address" },
  { key: "landmark", label: "Landmark and delivery instructions" },
  { key: "note", label: "Customer's note" },
  { key: "items", label: "Items and quantities" },
  { key: "itemPrices", label: "Price of each item" },
  { key: "totals", label: "Subtotal, delivery and total" },
  {
    key: "collect",
    label: "Amount to collect on delivery",
    hint: "Tick this for unpaid cash orders so the rider knows how much to collect.",
  },
  { key: "signatures", label: "Signature lines" },
];

const NONE: PrintOptions = {
  header: false,
  orderNumber: false,
  name: false,
  phone: false,
  address: false,
  landmark: false,
  note: false,
  items: false,
  itemPrices: false,
  totals: false,
  collect: false,
  signatures: false,
};

export const PRINT_PRESETS: { id: string; label: string; help: string; options: PrintOptions }[] = [
  {
    id: "rider",
    label: "Rider label",
    help: "Outside the parcel. Name, phone and address only. No items.",
    options: {
      ...NONE,
      header: true,
      orderNumber: true,
      name: true,
      phone: true,
      address: true,
      landmark: true,
    },
  },
  {
    id: "packing",
    label: "Packing slip",
    help: "Inside the parcel. Customer and items, no prices.",
    options: {
      ...NONE,
      header: true,
      orderNumber: true,
      name: true,
      phone: true,
      note: true,
      items: true,
    },
  },
  {
    id: "full",
    label: "Full copy",
    help: "Everything, for your own records.",
    options: {
      ...NONE,
      header: true,
      orderNumber: true,
      name: true,
      phone: true,
      address: true,
      landmark: true,
      note: true,
      items: true,
      itemPrices: true,
      totals: true,
      signatures: true,
    },
  },
];

// Same bag drawing as the website logo, so printed papers carry the full brand.
const BAG_SVG =
  '<svg viewBox="0 0 64 64" width="26" height="26" style="vertical-align:-3px;margin-right:5px" aria-hidden="true">' +
  '<path d="M22 26V19a10 10 0 0 1 20 0v7" fill="none" stroke="#773788" stroke-width="5" stroke-linecap="round"/>' +
  '<path d="M15 24h34l7 33a2 2 0 0 1-2 2.5H10a2 2 0 0 1-2-2.5z" fill="#1fed3b"/>' +
  '<circle cx="23" cy="31" r="3" fill="#ffffff"/><circle cx="41" cy="31" r="3" fill="#ffffff"/></svg>';

const esc = (v: unknown) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );

/**
 * Opens a clean one-page slip with only the blocks chosen in `opt`, then starts
 * printing. It never includes supplier names or cost prices.
 */
export function printOrderSlip(o: PrintableOrder, opt: PrintOptions): boolean {
  const w = window.open("", "_blank", "width=820,height=900");
  if (!w) return false;

  const pickup = o.delivery_method === "pickup";
  const address = [o.street_address, o.area, o.city, o.region].filter(Boolean).join(", ");
  const paid = o.payment_status === "paid";
  const method = o.payment_method === "momo" ? "Mobile Money" : "Cash";
  const showPay = !paid && o.status !== "cancelled" && o.payment_method !== "momo";

  const customer: string[] = [];
  if (opt.name) customer.push(`<div class="big">${esc(o.contact_name)}</div>`);
  if (opt.phone) customer.push(`<div class="big">${esc(o.contact_phone)}</div>`);
  if (opt.address) {
    customer.push(
      pickup
        ? "<div>Customer collects from the shop.</div>"
        : `<div class="addr">${esc(address) || "Address to be confirmed with customer"}</div>`,
    );
  }
  if (opt.landmark && !pickup) {
    if (o.landmark) customer.push(`<div><b>Landmark:</b> ${esc(o.landmark)}</div>`);
    if (o.instructions) customer.push(`<div><b>Instructions:</b> ${esc(o.instructions)}</div>`);
  }
  if (opt.note && o.notes) customer.push(`<div><b>Note:</b> ${esc(o.notes)}</div>`);

  const priceCols = opt.itemPrices;
  const rows = o.order_items
    .map(
      (i) =>
        `<tr><td>${esc(i.product_name)}</td><td class="c">${esc(i.quantity)}</td>${
          priceCols ? `<td class="r">${esc(formatGHS(Number(i.line_total)))}</td>` : ""
        }</tr>`,
    )
    .join("");
  const itemsHtml = opt.items
    ? `<h2>Items</h2><table><thead><tr><th>Item</th><th class="c">Qty</th>${
        priceCols ? '<th class="r">Amount</th>' : ""
      }</tr></thead><tbody>${rows}</tbody></table>`
    : "";

  const totalsHtml = opt.totals
    ? `<table class="tot"><tr><td></td><td class="r">Subtotal</td><td class="r">${esc(formatGHS(Number(o.subtotal)))}</td></tr>
<tr><td></td><td class="r">Delivery</td><td class="r">${
        Number(o.delivery_fee) > 0
          ? esc(formatGHS(Number(o.delivery_fee)))
          : pickup
            ? "Free"
            : "Agreed on delivery"
      }</td></tr>
<tr class="grand"><td></td><td class="r">Total</td><td class="r">${esc(formatGHS(Number(o.total)))}</td></tr></table>
<p class="pay">${esc(method)} · ${paid ? "<b>PAID</b>" : esc(o.payment_status)}</p>`
    : "";

  const collectHtml = opt.collect
    ? paid || o.status === "cancelled"
      ? `<div class="collect">${paid ? "PAID. COLLECT NOTHING" : "ORDER CANCELLED"}</div>`
      : showPay
        ? `<div class="collect">COLLECT ${esc(formatGHS(Number(o.total)))} ON DELIVERY</div>`
        : `<div class="collect">Mobile Money: confirm payment before handing over</div>`
    : "";

  const headerHtml =
    opt.header || opt.orderNumber
      ? `<div class="top"><div>${
          opt.header
            ? `<div class="brand">${BAG_SVG}<b>i</b>AURA</div><div class="tag">${esc(BUSINESS.tagline)}</div>`
            : ""
        }</div><div class="meta">${
          opt.orderNumber
            ? `<div class="num">${esc(o.order_number)}</div><div>${esc(
                new Date(o.created_at).toLocaleString("en-GH"),
              )}</div>`
            : ""
        }</div></div>`
      : "";

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Order ${esc(o.order_number)}</title>
<style>
  *{box-sizing:border-box} body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:0;padding:28px;font-size:14px}
  .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #773788;padding-bottom:12px;margin-bottom:16px}
  .brand{font-size:26px;font-weight:800;letter-spacing:-.5px}.brand b{color:#1fed3b}.tag{font-size:11px;color:#555;margin-top:2px}
  .meta{text-align:right;font-size:12px;color:#333}.num{font-family:monospace;font-size:20px;font-weight:700}
  h2{font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#773788;margin:18px 0 6px}
  .box{border:1px solid #ccc;border-radius:8px;padding:12px 14px;line-height:1.55}
  .big{font-size:22px;font-weight:700}.addr{font-size:18px;font-weight:600}
  table{width:100%;border-collapse:collapse}th{text-align:left;font-size:11px;text-transform:uppercase;color:#555;border-bottom:1px solid #999;padding:6px 4px}
  td{padding:7px 4px;border-bottom:1px solid #e3e3e3}.c{text-align:center;width:60px}.r{text-align:right;width:120px}
  th.c{text-align:center}th.r{text-align:right}
  .tot td{border:0;padding:3px 4px}.grand td{font-weight:800;font-size:16px;border-top:2px solid #111;padding-top:8px}
  .pay{margin:8px 4px;font-size:12px;color:#333}
  .collect{margin-top:14px;border:2px dashed #111;border-radius:8px;padding:10px;text-align:center;font-size:20px;font-weight:800}
  .sign{display:flex;gap:30px;margin-top:34px;font-size:12px}.sign div{flex:1;border-top:1px solid #111;padding-top:4px}
  .foot{margin-top:26px;font-size:11px;color:#555;text-align:center}
  @media print{body{padding:0}}
</style></head><body>
${headerHtml}
${customer.length ? `<div class="box">${customer.join("")}</div>` : ""}
${itemsHtml}
${totalsHtml}
${collectHtml}
${opt.signatures ? '<div class="sign"><div>Packed by</div><div>Delivered by</div><div>Received by (customer)</div></div>' : ""}
<div class="foot">${esc(BUSINESS.name)} · ${esc(BUSINESS.phoneDisplay)}</div>
<script>window.onload=function(){setTimeout(function(){window.focus();window.print();},250);};</script>
</body></html>`;

  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}
