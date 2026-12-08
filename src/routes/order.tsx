import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Download, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { z } from "zod";
import { useServerFn } from "@tanstack/react-start";
import { submitCakeOrder } from "@/lib/orders.functions";
import { CAKES, PRICES, SIZES, tsh } from "@/lib/cake-catalog";
import type { OrderItem } from "@/lib/order-validation";
import { downloadOrderSummary, itemPrice } from "@/lib/order-summary";
import { Button } from "@/components/ui/button";
import { CakeVideo } from "@/components/cake-video";
import vanillaPoster from "@/assets/vanilla.jpg.asset.json";

export const Route = createFileRoute("/order")({
  staticData: { sitemap: false },
  validateSearch: z.object({ cake: z.string().optional(), size: z.number().int().min(0).max(5).optional() }),
  head: () => ({ meta: [
    { title: "Order Custom Cakes in Dar es Salaam | Sugar Muse" },
    { name: "description", content: "Pre-order custom cakes, bento cakes and treats from Sugar Muse in Dar es Salaam, Tanzania. Choose your flavour, size and preferred date." },
    { property: "og:title", content: "Order Custom Cakes in Dar es Salaam | Sugar Muse" },
    { property: "og:description", content: "Pre-order your custom cake or bento from Sugar Muse, with local delivery across Dar es Salaam, Tanzania." },
    { property: "og:type", content: "website" },
    { property: "og:image", content: `https://sugar-muse-treat-studio.lovable.app${vanillaPoster.url}` },
    { name: "twitter:image", content: `https://sugar-muse-treat-studio.lovable.app${vanillaPoster.url}` },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex, follow" },
    { property: "og:url", content: "https://sugar-muse-treat-studio.lovable.app/order" },
  ], links: [{ rel: "canonical", href: "https://sugar-muse-treat-studio.lovable.app/order" }] }),
  component: OrderPage,
});

function OrderPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const submitOrder = useServerFn(submitCakeOrder);
  const [cakeName, setCakeName] = useState(search.cake ?? "Vanilla Butter");
  const [size, setSize] = useState(search.size ?? 2);
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [name, setName] = useState("");
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery">("pickup");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState<{ id: string; token: string } | null>(null);
  const cake = CAKES.find(c => c.name === cakeName) ?? CAKES[0];
  if (!cake) return null;
  const subtotal = cart.reduce((sum, item) => sum + itemPrice(item), 0);
  const addToCart = () => {
    setAttempt(null); setError("");
    setCart(items => {
      const existing = items.findIndex(i => i.cake === cake.name && i.size === size);
      if (existing < 0) return [...items, { cake: cake.name, size, quantity }].slice(0, 10);
      return items.map((i, idx) => idx === existing ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i);
    });
    setQuantity(1);
  };
  const changeQty = (idx: number, delta: number) => { setAttempt(null); setCart(items => items.map((i, n) => n === idx ? { ...i, quantity: Math.min(20, Math.max(1, i.quantity + delta)) } : i)); };
  const remove = (idx: number) => { setAttempt(null); setCart(items => items.filter((_, n) => n !== idx)); };
  return <main className="min-h-screen bg-background">
    <header className="flex items-center justify-between gap-4 border-b px-5 py-6 md:px-12">
      <Link to="/" className="font-script text-4xl text-primary">Sugar Muse</Link>
      <Button asChild variant="ghost"><Link to="/"><ArrowLeft /> Back to cakes</Link></Button>
    </header>
    <div className="mx-auto max-w-6xl px-5 py-12 md:px-12 md:py-16">
      <p className="eyebrow">Your next sweet moment</p>
      <h1 className="mt-4 font-display text-5xl leading-tight">Order your <span className="font-script text-primary">cakes</span></h1>
      <div className="mt-12 grid items-start gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
        <form onChange={() => setAttempt(null)} onSubmit={async e => {
          e.preventDefault(); setError("");
          if (!cart.length) { setError("Add at least one cake to your order."); return; }
          setBusy(true);
          const fields = new FormData(e.currentTarget);
          const access = attempt ?? { id: crypto.randomUUID(), token: Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join("") };
          setAttempt(access);
          try {
            sessionStorage.setItem(`sugar-muse-order:${access.id}`, access.token);
            const result = await submitOrder({ data: { ...access, items: cart, name, email: String(fields.get("email") ?? "").trim(), whatsapp: String(fields.get("whatsapp") ?? ""), date: String(fields.get("date") ?? ""), message: String(fields.get("message") ?? ""), fulfillment, fulfillmentDetails: String(fields.get("fulfillmentDetails") ?? "") } });
            await navigate({ to: "/payment", search: { order: result.id } });
          } catch (error) { setError(error instanceof Error ? error.message : "Your order could not be saved. Please try again."); }
          finally { setBusy(false); }
        }} className="space-y-9">
          <section>
            <h2 className="mb-5 font-display text-2xl">01 · Build your order</h2>
            <label className="block text-sm font-medium">Cake flavour
              <select value={cake.name} onChange={e => setCakeName(e.target.value)} className="mt-2 h-12 w-full rounded-md border bg-card px-3 text-foreground">
                {CAKES.map(c => <option key={c.name}>{c.name}</option>)}
              </select>
            </label>
            <fieldset className="mt-5"><legend className="text-sm font-medium">Cake size</legend><div className="mt-2 flex flex-wrap gap-2">{SIZES.map((s,i) => <Button type="button" key={s} variant={size === i ? "default" : "outline"} aria-pressed={size === i} onClick={() => setSize(i)}>{s}</Button>)}</div></fieldset>
            <div className="mt-5 flex items-center justify-between"><span className="text-sm font-medium">Quantity</span><div className="flex items-center gap-4"><Button type="button" variant="outline" size="icon" disabled={quantity === 1} aria-label="Decrease quantity" onClick={() => setQuantity(q => q-1)}><Minus /></Button><span className="w-7 text-center">{quantity}</span><Button type="button" variant="outline" size="icon" disabled={quantity === 20} aria-label="Increase quantity" onClick={() => setQuantity(q => q+1)}><Plus /></Button></div></div>
            <Button type="button" variant="secondary" className="mt-5 w-full" onClick={addToCart} disabled={cart.length >= 10}><ShoppingBag /> Add to order · {tsh((PRICES[cake.tier][size] ?? 0) * quantity)}</Button>
          </section>
          <section className="border-t pt-8" aria-label="Your cake order">
            <h2 className="mb-5 font-display text-2xl">02 · Your cakes</h2>
            {!cart.length ? <p className="text-sm text-muted-foreground">No cakes yet — pick a flavour and size above, then tap “Add to order”.</p> :
            <ul className="divide-y">{cart.map((item, idx) => <li key={`${item.cake}-${item.size}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0"><p className="font-medium">{item.cake}</p><p className="text-sm text-muted-foreground">{SIZES[item.size]} · {tsh(itemPrice({ ...item, quantity: 1 }))} each</p></div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="icon" aria-label={`Fewer ${item.cake}`} disabled={item.quantity === 1} onClick={() => changeQty(idx, -1)}><Minus /></Button>
                <span className="w-6 text-center">{item.quantity}</span>
                <Button type="button" variant="outline" size="icon" aria-label={`More ${item.cake}`} disabled={item.quantity === 20} onClick={() => changeQty(idx, 1)}><Plus /></Button>
                <span className="w-28 text-right">{tsh(itemPrice(item))}</span>
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${item.cake}`} onClick={() => remove(idx)}><Trash2 /></Button>
              </div>
            </li>)}</ul>}
            {cart.length > 0 && <Button type="button" variant="outline" className="mt-4" onClick={() => void downloadOrderSummary({ items: cart, total: subtotal, customer: name, paid: false })}><Download /> Download order summary</Button>}
          </section>
          <section className="border-t pt-8">
            <h2 className="mb-5 font-display text-2xl">03 · The details</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="text-sm font-medium">Your name<input required maxLength={100} autoComplete="name" value={name} onChange={e => setName(e.target.value)} className="order-input" /></label>
              <label className="text-sm font-medium">Email (optional)<input name="email" type="email" maxLength={254} autoComplete="email" className="order-input" /></label>
              <label className="text-sm font-medium">WhatsApp number<input name="whatsapp" required type="tel" maxLength={25} autoComplete="tel" placeholder="+255" className="order-input" /></label>
              <label className="text-sm font-medium">Preferred date<input name="date" required type="date" className="order-input" /></label>
            </div>
            <fieldset className="mt-5"><legend className="text-sm font-medium">Dar es Salaam · Pickup or delivery</legend><div className="mt-2 flex gap-2"><Button type="button" variant={fulfillment === "pickup" ? "default" : "outline"} aria-pressed={fulfillment === "pickup"} onClick={() => setFulfillment("pickup")}>Pickup</Button><Button type="button" variant={fulfillment === "delivery" ? "default" : "outline"} aria-pressed={fulfillment === "delivery"} onClick={() => setFulfillment("delivery")}>Delivery</Button></div></fieldset>
            <label className="mt-5 block text-sm font-medium">{fulfillment === "delivery" ? "Delivery address and landmark in Dar es Salaam" : "Pickup arrangement in Dar es Salaam"}<textarea name="fulfillmentDetails" required minLength={3} maxLength={1000} rows={2} className="order-input h-auto py-3" /></label>
            <label className="mt-5 block text-sm font-medium">Cake message or special requests<textarea name="message" maxLength={2000} rows={3} className="order-input h-auto py-3" /></label>
          </section>
          <div className="border-t pt-6">
            <div className="flex justify-between font-display text-2xl"><span>Subtotal</span><span>{tsh(subtotal)}</span></div>
            <p className="mt-3 text-sm text-muted-foreground">Pre-orders &amp; local delivery available across Dar es Salaam. Submitting saves your request; availability and delivery charges must be agreed before payment.</p>
            <Button size="lg" className="mt-6 w-full" type="submit" disabled={busy || !cart.length}>{busy ? "Saving your order…" : "Submit my cake order"} <ArrowRight /></Button>
            {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          </div>
        </form>
        <aside className="min-w-0 lg:sticky lg:top-8">
          {cake.video && <div className="mx-auto aspect-[4/5] max-w-sm overflow-hidden rounded-t-full"><CakeVideo src={cake.video} poster={cake.image} name={cake.name} /></div>}
          <h2 className="mt-6 text-center font-display text-3xl">{cake.name}</h2>
          <p className="mt-2 text-center text-muted-foreground">{cake.note} · {SIZES[size]}</p>
        </aside>
      </div>
    </div>
  </main>;
}
