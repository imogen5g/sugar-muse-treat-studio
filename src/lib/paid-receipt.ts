import { z } from "zod";
import { SIZES, tsh } from "./cake-catalog";
import { hasVerifiedPayment, storedOrderItems } from "./order-validation";
import { itemPrice } from "./order-summary";

export const paymentApproval = z.object({ id: z.string().uuid(), reference: z.string().trim().min(4).max(100), paid: z.literal(true) });
export const salesSettingsInput = z.object({
  google_sheets_url: z.string().trim().max(500).refine(v => !v || /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9_-]+(?:\/[^\s]*)?$/.test(v), "Use a Google Sheets spreadsheet URL"),
  webhook_url: z.string().trim().max(500).refine(v => !v || /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(v), "Use a Google Apps Script deployment URL ending in /exec"),
});

export type ReceiptOrder = {
  id: string; customer_name: string; email: string; whatsapp: string; total_tsh: number;
  payment_status: string; verified_provider_reference: string | null; paid_at: string | null;
  cake: string; size_index: number; quantity: number; items: unknown;
  fulfillment: string; fulfillment_details: string; preferred_date: string;
};
export function receiptText(order: ReceiptOrder) {
  if (!hasVerifiedPayment(order)) throw new Error("A receipt is available only after verified payment");
  return ["SUGAR MUSE · PAID RECEIPT", `Order ID: ${order.id}`, `Date: ${order.paid_at}`, "Status: PAID", `Payment Reference: ${order.verified_provider_reference}`, `Customer: ${order.customer_name}`, `Phone: ${order.whatsapp}`, ...(order.email ? [`Email: ${order.email}`] : []), "", ...storedOrderItems(order).map(item => `${item.quantity} × ${item.cake} · ${SIZES[item.size]} · ${tsh(itemPrice(item))}`), `Total: ${tsh(order.total_tsh)}`, "", `${order.fulfillment === "delivery" ? "Delivery" : "Pickup"}: ${order.fulfillment_details}`, `Preferred date: ${order.preferred_date}`, "Dar es Salaam, Tanzania", "Not a tax / EFD receipt", "Take a chill pill. Have the cake."].join("\n");
}
export function receiptShareLinks(order: ReceiptOrder) {
  const text = receiptText(order);
  const raw = order.whatsapp.replace(/[ ()-]/g, "");
  const phone = /^0[67]\d{8}$/.test(raw) ? `255${raw.slice(1)}` : raw.replace(/^\+/, "");
  const validPhone = /^[1-9]\d{7,14}$/.test(phone);
  return { text, whatsapp: validPhone ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}` : null, email: z.string().email().safeParse(order.email).success ? `mailto:${encodeURIComponent(order.email)}?subject=${encodeURIComponent(`Sugar Muse paid receipt · ${order.id}`)}&body=${encodeURIComponent(text)}` : null };
}
export function csvCell(value: unknown) {
  const text = String(value ?? "");
  const safe = /^[=+\-@\t\r\n]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}
export function salesCsv(rows: { order_id: string; sold_at: string; customer_name: string; phone: string; email: string; items: unknown; total_tsh: number; payment_reference: string; fulfillment: string; fulfillment_details: string }[]) {
  return [["Order ID", "Date", "Customer name", "Phone", "Email", "Items", "Total TSh", "Payment reference", "Pickup / delivery", "Details"].map(csvCell).join(","), ...rows.map(r => [r.order_id, r.sold_at, r.customer_name, r.phone, r.email, JSON.stringify(r.items), r.total_tsh, r.payment_reference, r.fulfillment, r.fulfillment_details].map(csvCell).join(","))].join("\r\n");
}