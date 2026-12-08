import { z } from "zod";
import { CAKES, PRICES } from "./cake-catalog";

export const orderInput = z.object({
  id: z.string().uuid(), token: z.string().regex(/^[a-f0-9]{64}$/),
  items: z.array(z.object({
    cake: z.string().refine(value => CAKES.some(cake => cake.name === value), "Choose a cake from the menu"),
    size: z.number().int().min(0).max(5), quantity: z.number().int().min(1).max(20),
  })).min(1, "Add at least one cake").max(10),
  name: z.string().trim().min(1).max(100), email: z.union([z.string().trim().email().max(254), z.literal("")]).default(""),
  whatsapp: z.string().trim().regex(/^\+?[0-9 ()-]{7,25}$/, "Enter a valid phone number"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
  }, "Choose a valid date"),
  message: z.string().trim().max(2000).default(""),
  fulfillment: z.enum(["pickup", "delivery"]).default("pickup"),
  fulfillmentDetails: z.string().trim().min(3, "Enter your Dar es Salaam pickup or delivery details").max(1000),
});
export const orderAccess = z.object({ id: z.string().uuid(), token: z.string().regex(/^[a-f0-9]{64}$/) });
export function orderTotal(cakeName: string, size: number, quantity: number) {
  const cake = CAKES.find(item => item.name === cakeName);
  const price = cake && PRICES[cake.tier][size];
  if (!price || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new Error("Invalid cake selection");
  return price * quantity;
}
export type OrderItem = { cake: string; size: number; quantity: number };
export function orderItemsTotal(items: OrderItem[]) {
  if (items.length < 1) throw new Error("Add at least one cake");
  return items.reduce((sum, item) => sum + orderTotal(item.cake, item.size, item.quantity), 0);
}
export function storedOrderItems(order: { items?: unknown; cake: string; size_index: number; quantity: number }): OrderItem[] {
  const parsed = z.array(z.object({ cake: z.string(), size: z.number(), quantity: z.number() })).safeParse(order.items);
  return parsed.success && parsed.data.length ? parsed.data : [{ cake: order.cake, size: order.size_index, quantity: order.quantity }];
}
export function hasVerifiedPayment(order: { payment_status: string; verified_provider_reference: string | null; paid_at: string | null }) {
  return order.payment_status === "paid" && Boolean(order.verified_provider_reference && order.paid_at);
}
export const PAYMENT_QR_URL: string | null = null;
export const SELCOM_LIPA_NUMBER: string | null = null;