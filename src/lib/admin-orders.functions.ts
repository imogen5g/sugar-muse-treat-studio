import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { paymentApproval, salesSettingsInput } from "./paid-receipt";
import { z } from "zod";

const requireAdmin = createMiddleware({ type: "function" }).middleware([requireSupabaseAuth]).server(async ({ context, next }) => {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !data) throw new Error("Admin access is required. Sign in with your authorized account.");
  return next();
});

export const getAdminOrders = createServerFn({ method: "POST" }).middleware([requireAdmin]).handler(async ({ context }) => {
  const [orders, sales, settings] = await Promise.all([
    context.supabase.from("cake_orders").select("id,created_at,items,cake,size_index,quantity,total_tsh,customer_name,email,whatsapp,preferred_date,fulfillment,fulfillment_details,message,payment_status,transaction_reference,verified_provider_reference,paid_at").order("created_at", { ascending: false }),
    context.supabase.from("sales_records").select("*").order("sold_at", { ascending: false }),
    context.supabase.from("sales_settings").select("google_sheets_url,webhook_url").eq("id", true).single(),
  ]);
  if (orders.error || sales.error || settings.error) throw new Error("Unable to load order records. Try again.");
  return { orders: orders.data, sales: sales.data, settings: settings.data };
});

export const saveSalesSettings = createServerFn({ method: "POST" }).middleware([requireAdmin]).inputValidator(v => salesSettingsInput.parse(v)).handler(async ({ data, context }) => {
  const { error } = await context.supabase.from("sales_settings").update(data).eq("id", true);
  if (error) throw new Error("Sales destination could not be saved.");
  return { saved: true };
});

// Sends a fixed, stored sale, never arbitrary browser data or a browser-supplied destination.
export const syncPaidSale = createServerFn({ method: "POST" }).middleware([requireAdmin]).inputValidator(v => z.object({ id: z.string().uuid() }).parse(v)).handler(async ({ data, context }) => {
  const { data: settings } = await context.supabase.from("sales_settings").select("webhook_url").eq("id", true).single();
  const { data: sale } = await context.supabase.from("sales_records").select("*").eq("order_id", data.id).single();
  if (!sale) throw new Error("Only completed sales can be sent.");
  if (sale.webhook_sent_at) return { sent: true, message: "Sale already sent." };
  const parsed = salesSettingsInput.safeParse({ google_sheets_url: "", webhook_url: settings?.webhook_url ?? "" });
  if (!parsed.success || !parsed.data.webhook_url) return { sent: false, message: "No Google Sheets webhook configured." };
  try {
    const response = await fetch(parsed.data.webhook_url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event: "cake_order.paid", idempotencyKey: `paid:${sale.order_id}`, sale }), signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      console.error("Sales destination failed", response.status);
      return { sent: false, message: `Sale saved, but Google Sheets returned ${response.status}. You can retry.` };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("sales_records").update({ webhook_sent_at: new Date().toISOString() }).eq("order_id", sale.order_id);
    if (error) return { sent: false, message: "Sale sent, but its delivery status could not be saved. Check your sheet before retrying." };
    return { sent: true, message: "Sale sent to Google Sheets." };
  } catch { return { sent: false, message: "Sale saved, but Google Sheets could not be reached. You can retry." }; }
});

export const approveCakePayment = createServerFn({ method: "POST" }).middleware([requireAdmin]).inputValidator(v => paymentApproval.parse(v)).handler(async ({ data, context }) => {
  const { data: id, error } = await context.supabase.rpc("verify_cake_payment", { _order_id: data.id, _reference: data.reference, _paid: data.paid });
  if (error) throw new Error(error.code === "23505" ? "That payment reference is already used for another order." : "Payment could not be approved. Check the reference and try again.");
  return { id };
});