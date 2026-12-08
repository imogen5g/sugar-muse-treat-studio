import { useState } from "react";
import { Copy, Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { receiptShareLinks, type ReceiptOrder } from "@/lib/paid-receipt";
import { hasVerifiedPayment } from "@/lib/order-validation";

export function ReceiptActions({ order }: { order: ReceiptOrder }) {
  const [copied, setCopied] = useState(false);
  if (!hasVerifiedPayment(order)) return null;
  const links = receiptShareLinks(order);
  return <section className="mt-6 space-y-4 border-t pt-6" aria-label="Share paid receipt">
    <div className="flex flex-wrap gap-2">
      {links.whatsapp && <Button asChild variant="outline"><a href={links.whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle />Send Receipt via WhatsApp</a></Button>}
      {links.email && <Button asChild variant="outline"><a href={links.email}><Mail />Send Receipt via Email</a></Button>}
      <Button type="button" variant="ghost" onClick={() => void navigator.clipboard.writeText(links.text).then(() => setCopied(true)).catch(() => setCopied(false))}><Copy />{copied ? "Copied" : "Copy receipt"}</Button>
    </div>
    {!links.email && <p className="text-sm text-muted-foreground">No email supplied for this order.</p>}
    <label className="block text-sm font-medium">Receipt text · {order.whatsapp}<textarea readOnly value={links.text} rows={6} className="order-input h-auto py-3 font-mono text-xs" onFocus={e => e.currentTarget.select()} /></label>
  </section>;
}