import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Check, Download, LogOut, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { OrderReceipt } from "@/components/order-receipt";
import { ReceiptActions } from "@/components/receipt-actions";
import { approveCakePayment, getAdminOrders, saveSalesSettings, syncPaidSale } from "@/lib/admin-orders.functions";
import { hasVerifiedPayment, storedOrderItems } from "@/lib/order-validation";
import { salesCsv, salesSettingsInput } from "@/lib/paid-receipt";
import { SIZES, tsh } from "@/lib/cake-catalog";
import { supabase } from "@/integrations/supabase/client";

const adminQuery = queryOptions({ queryKey: ["admin-orders"], queryFn: () => getAdminOrders() });
export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Orders & Sales Records | Sugar Muse" }, { name: "description", content: "Sugar Muse admin payment verification and completed cake sales records." }, { property: "og:title", content: "Orders & Sales Records | Sugar Muse" }, { property: "og:description", content: "Private Sugar Muse order review and receipt sharing." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery),
  component: AdminPage,
  errorComponent: () => <main className="min-h-screen bg-background px-5 py-16"><div className="mx-auto max-w-xl"><p className="font-script text-5xl text-primary">Sugar Muse</p><h1 className="mt-8 font-display text-3xl">Admin access required</h1><p className="mt-4">Sign in with the account authorized to review payments.</p><Button type="button" variant="outline" className="mt-6" onClick={async () => { await supabase.auth.signOut(); window.location.assign("/auth"); }}>Switch account</Button><Button asChild variant="ghost" className="mt-6"><Link to="/">Back to cakes</Link></Button></div></main>,
});

type AdminOrder = Awaited<ReturnType<typeof getAdminOrders>>["orders"][number];
function AdminPage() {
  const { data } = useSuspenseQuery(adminQuery);
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();
  const saveSettings = useServerFn(saveSalesSettings);
  const sync = useServerFn(syncPaidSale);
  const [tab, setTab] = useState<"orders" | "sales">("orders");
  const [sheet, setSheet] = useState(data.settings.google_sheets_url);
  const [webhook, setWebhook] = useState(data.settings.webhook_url);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const selectedOrder = data.orders.find(o => o.id === selected);
  async function refresh() { await queryClient.invalidateQueries({ queryKey: adminQuery.queryKey }); }
  async function signOut() { await queryClient.cancelQueries(); queryClient.clear(); await supabase.auth.signOut(); await navigate({ to: "/auth", replace: true }); }
  return <main className="min-h-screen bg-background">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-6 md:px-12"><Link to="/" className="font-script text-4xl text-primary">Sugar Muse</Link><div className="flex gap-2"><Button type="button" variant="ghost" onClick={() => void refresh()}><RefreshCw />Refresh</Button><Button type="button" variant="outline" onClick={() => void signOut()}><LogOut />Sign out</Button></div></header>
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-12"><p className="eyebrow">Treat studio · Team</p><h1 className="mt-4 font-display text-4xl">Orders &amp; sales</h1>
      <div className="mt-8 grid grid-cols-2 gap-6 border-y py-6"><div><p className="text-sm text-muted-foreground">Pending Payment</p><p className="mt-1 font-display text-3xl">{data.orders.filter(o => !hasVerifiedPayment(o)).length}</p></div><div><p className="text-sm text-muted-foreground">Completed sales</p><p className="mt-1 font-display text-3xl">{tsh(data.sales.reduce((sum, s) => sum + s.total_tsh, 0))}</p></div></div>
      <div role="tablist" aria-label="Order records" className="mt-6 flex gap-2"><Button role="tab" aria-selected={tab === "orders"} variant={tab === "orders" ? "default" : "outline"} onClick={() => setTab("orders")}>Orders · {data.orders.length}</Button><Button role="tab" aria-selected={tab === "sales"} variant={tab === "sales" ? "default" : "outline"} onClick={() => setTab("sales")}>Sales Records · {data.sales.length}</Button></div>
      {notice && <p role="status" className="mt-4 text-sm">{notice}</p>}
      {tab === "orders" ? <section className="mt-6 space-y-4" aria-label="Orders">
        {!data.orders.length && <p className="py-8 text-muted-foreground">No orders yet.</p>}
        {data.orders.map(order => <OrderReview key={order.id} order={order} onView={() => setSelected(order.id)} onSaved={async () => { const result = await sync({ data: { id: order.id } }); if (data.settings.webhook_url) setNotice(result.message); await refresh(); }} />)}
      </section> : <section className="mt-8" aria-label="Sales Records">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-2xl">Sales Records</h2><Button type="button" variant="outline" disabled={!data.sales.length} onClick={() => { const url = URL.createObjectURL(new Blob(["\uFEFF", salesCsv(data.sales)], { type: "text/csv;charset=utf-8" })); const a = document.createElement("a"); a.href = url; a.download = "sugar-muse-sales.csv"; a.click(); URL.revokeObjectURL(url); }}><Download />Export CSV</Button></div>
        <div className="mt-5 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-3">Order / date</th><th className="p-3">Customer / contact</th><th className="p-3">Cakes</th><th className="p-3">Total</th><th className="p-3">Reference</th><th className="p-3">Receipt</th></tr></thead><tbody>{data.sales.map(sale => <tr key={sale.order_id} className="border-b align-top"><td className="p-3"><span className="block max-w-40 break-all">{sale.order_id}</span><span className="mt-1 block text-muted-foreground">{new Date(sale.sold_at).toLocaleDateString("en-GB", { timeZone: "Africa/Dar_es_Salaam" })}</span></td><td className="p-3"><p>{sale.customer_name}</p><p>{sale.phone}</p><p className="break-all">{sale.email || "—"}</p></td><td className="min-w-48 p-3">{storedOrderItems({ items: sale.items, cake: "", size_index: 0, quantity: 1 }).map((item, i) => <p key={i}>{item.quantity} × {item.cake} · {SIZES[item.size]}</p>)}</td><td className="whitespace-nowrap p-3">{tsh(sale.total_tsh)}</td><td className="max-w-40 break-all p-3">{sale.payment_reference}</td><td className="p-3"><Button type="button" variant="outline" onClick={() => setSelected(sale.order_id)}>View receipt</Button>{data.settings.webhook_url && !sale.webhook_sent_at && <Button type="button" variant="ghost" className="mt-2" onClick={async () => { setNotice((await sync({ data: { id: sale.order_id } })).message); await refresh(); }}><RefreshCw />Send to sheet</Button>}</td></tr>)}</tbody></table></div>
        {!data.sales.length && <p className="py-8 text-muted-foreground">No completed sales yet.</p>}
        <form className="mt-10 space-y-4 border-t pt-8" onSubmit={async e => { e.preventDefault(); setBusy(true); try { const input = salesSettingsInput.parse({ google_sheets_url: sheet, webhook_url: webhook }); await saveSettings({ data: input }); setNotice("Sales destination saved."); await refresh(); } catch (err) { setNotice(err instanceof Error ? err.message : "Could not save destination."); } finally { setBusy(false); } }}><h2 className="font-display text-2xl">Sales destination (optional)</h2><label className="block text-sm font-medium">Google Sheets URL<input type="url" value={sheet} onChange={e => setSheet(e.target.value)} maxLength={500} className="order-input" /></label><label className="block text-sm font-medium">Google Sheets webhook URL (Apps Script)<input type="url" value={webhook} onChange={e => setWebhook(e.target.value)} maxLength={500} className="order-input" /></label><Button type="submit" disabled={busy}><Save />Save destination</Button>{data.settings.google_sheets_url && <Button asChild variant="outline"><a href={data.settings.google_sheets_url} target="_blank" rel="noopener noreferrer">Open Google Sheet</a></Button>}</form>
      </section>}
      {selectedOrder && hasVerifiedPayment(selectedOrder) && selectedOrder.paid_at && selectedOrder.verified_provider_reference && <section className="mt-12 border-t pt-8" aria-label="Paid receipt details"><div className="flex items-center justify-between gap-3"><h2 className="font-display text-2xl">Paid receipt</h2><Button type="button" variant="ghost" onClick={() => setSelected(null)}>Close</Button></div><div className="mt-8 grid gap-8 lg:grid-cols-2"><OrderReceipt items={storedOrderItems(selectedOrder)} total={selectedOrder.total_tsh} customer={selectedOrder.customer_name} orderId={selectedOrder.id} paidAt={selectedOrder.paid_at} paymentReference={selectedOrder.verified_provider_reference} animate={0} onReplay={() => window.print()} fulfillment={`${selectedOrder.fulfillment === "delivery" ? "Delivery" : "Pickup"}: ${selectedOrder.fulfillment_details}`} preferredDate={selectedOrder.preferred_date} /><ReceiptActions order={selectedOrder} /></div></section>}
    </div>
  </main>;
}
function OrderReview({ order, onSaved, onView }: { order: AdminOrder; onSaved: () => Promise<void>; onView: () => void }) {
  const approve = useServerFn(approveCakePayment);
  const paid = hasVerifiedPayment(order);
  const [reference, setReference] = useState(order.verified_provider_reference ?? order.transaction_reference ?? "");
  const [checked, setChecked] = useState(paid);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <article className="rounded-md border bg-card p-5"><div className="flex flex-wrap justify-between gap-4"><div className="min-w-0"><h2 className="font-display text-xl">{order.customer_name}</h2><p className="mt-1 break-all text-xs text-muted-foreground">Order {order.id}</p><p className="mt-2 text-sm">{order.whatsapp}{order.email ? ` · ${order.email}` : ""}</p><p className="mt-1 text-sm">{order.fulfillment === "delivery" ? "Delivery" : "Pickup"} · {order.preferred_date}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{order.fulfillment_details}</p></div><div><p className="font-display text-xl">{tsh(order.total_tsh)}</p><p className="mt-2 text-sm font-medium">{paid ? "PAID" : "Pending Payment"}</p></div></div><ul className="mt-4 space-y-1 border-t pt-4 text-sm">{storedOrderItems(order).map((item, i) => <li key={i}>{item.quantity} × {item.cake} · {SIZES[item.size]}</li>)}</ul>{order.message && <p className="mt-3 whitespace-pre-wrap break-words text-sm">{order.message}</p>}
    <form className="mt-5 flex flex-wrap items-end gap-4 border-t pt-4" onSubmit={async e => { e.preventDefault(); if (!checked) return; setBusy(true); setError(""); try { await approve({ data: { id: order.id, reference, paid: true } }); await onSaved(); } catch (err) { setError(err instanceof Error ? err.message : "Payment could not be approved."); } finally { setBusy(false); } }}><label className="min-w-0 flex-1 text-sm font-medium">Payment Reference<input value={reference} onChange={e => setReference(e.target.value)} required minLength={4} maxLength={100} readOnly={paid} className="order-input" /></label><label className="flex h-12 items-center gap-2 text-sm font-medium"><Checkbox checked={paid || checked} disabled={paid || busy} onCheckedChange={v => setChecked(v === true)} aria-label={`Paid for ${order.customer_name}`} />Paid</label>{paid ? <Button type="button" variant="outline" onClick={onView}>View receipt</Button> : <Button type="submit" disabled={busy || !checked || reference.trim().length < 4}><Check />{busy ? "Verifying…" : "Verify payment"}</Button>}</form>{error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
  </article>;
}