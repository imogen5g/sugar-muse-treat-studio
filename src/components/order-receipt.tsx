import { CakeSlice, Printer, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SIZES, tsh } from "@/lib/cake-catalog";
import type { OrderItem } from "@/lib/order-validation";
import { downloadOrderSummary, itemPrice } from "@/lib/order-summary";

export function OrderReceipt({ items, total, customer, animate, onReplay, orderId, paidAt, paymentReference, fulfillment, preferredDate }: { items: OrderItem[]; total: number; customer: string; animate: number; onReplay: () => void; orderId?: string; paidAt?: string; paymentReference?: string; fulfillment?: string; preferredDate?: string }) {
  const paid = Boolean(orderId && paidAt && paymentReference);
  return <div className="receipt-station">
    <div className="receipt-slot" aria-hidden="true" />
    <div className="receipt-window">
      <section key={animate} className="receipt-paper" aria-label={paid ? "Paid order receipt" : "Order summary"}>
        <CakeSlice className="mx-auto mb-3 h-9 w-9 text-primary" strokeWidth={1} />
        <p className="text-center font-script text-4xl">Sugar Muse</p>
        <p className="mt-2 text-center text-xs uppercase">{paid ? "PAID · Order receipt" : "Order summary · not paid"}</p>
        <p className="mt-2 text-center text-xs">Dar es Salaam, Tanzania</p>
        {orderId && <p className="mt-3 break-all text-center text-xs">Order {orderId}</p>}
        <div className="my-6 border-t border-dashed" />
        <p className="text-xs uppercase text-muted-foreground">Prepared for</p>
        <p className="mt-1 break-words">{customer || "Your sweet moment"}</p>
        <div className="my-6 border-t border-dashed" />
        <div className="space-y-3">{items.map((item, i) => <div key={i} className="flex justify-between gap-4 text-sm"><span className="min-w-0">{item.quantity} × {item.cake}<br /><span className="text-muted-foreground">{SIZES[item.size]}</span></span><span className="shrink-0">{tsh(itemPrice(item))}</span></div>)}</div>
        <div className="my-6 border-t border-dashed" />
        <div className="flex justify-between gap-4 font-semibold"><span>Total</span><span>{tsh(total)}</span></div>
        <p className="mt-6 text-center text-xs text-muted-foreground">{paid ? `Paid ${paidAt}` : "Payment not collected"}</p>
        {paid && <p className="mt-2 break-all text-center text-xs">Reference: {paymentReference}</p>}
        {fulfillment && <p className="mt-4 whitespace-pre-wrap break-words text-xs">{fulfillment}</p>}
        {preferredDate && <p className="mt-2 text-xs">Preferred date: {preferredDate}</p>}
        <p className="mt-2 text-center text-xs text-muted-foreground">Not a tax / EFD receipt</p>
        <p className="mt-7 text-center font-script text-3xl text-primary">Take a chill pill.</p>
        <p className="mt-2 text-center text-xs">Have the cake. Enjoy the moment.</p>
      </section>
    </div>
    <div className="mt-5 flex flex-wrap justify-center gap-2"><Button type="button" variant="ghost" onClick={onReplay}><Printer />Replay</Button><Button type="button" variant="outline" onClick={() => void downloadOrderSummary({ items, total, customer, orderId, paid, paidAt, reference: paymentReference, fulfillment, preferredDate })}><Download />Download {paid ? "receipt" : "summary"}</Button></div>
  </div>;
}
