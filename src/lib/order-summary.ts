import { CAKES, PRICES, SIZES, tsh } from "./cake-catalog";
import type { OrderItem } from "./order-validation";

export function itemPrice(item: OrderItem) {
  const cake = CAKES.find(c => c.name === item.cake);
  return cake ? (PRICES[cake.tier][item.size] ?? 0) * item.quantity : 0;
}

export async function downloadOrderSummary(opts: { items: OrderItem[]; total: number; customer: string; orderId?: string | undefined; paid: boolean; paidAt?: string | undefined; reference?: string | undefined; fulfillment?: string | undefined; preferredDate?: string | undefined }) {
  const probe = document.createElement("span"); document.body.appendChild(probe);
  const color = (v: string, f: string) => { probe.style.color = f; probe.style.color = `var(${v})`; return getComputedStyle(probe).color || f; };
  const W = 720, rowH = 64, H = 740 + opts.items.length * rowH + Math.ceil((opts.fulfillment?.length ?? 0) / 65) * 22;
  const c = document.createElement("canvas"); c.width = W * 2; c.height = H * 2;
  const g = c.getContext("2d"); if (!g) throw new Error("Download unavailable"); g.scale(2, 2);
  const bg = color("--card", "#fffaf3"), fg = color("--foreground", "#3b2418"), accent = color("--primary", "#b3263a"), muted = color("--muted-foreground", "#8a6f60");
  probe.remove();
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  await document.fonts?.ready;
  let y = 80;
  const center = (t: string, font: string, fill = fg) => { g.font = font; g.fillStyle = fill; g.textAlign = "center"; g.fillText(t, W / 2, y); };
  const dash = () => { g.strokeStyle = muted; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(48, y); g.lineTo(W - 48, y); g.stroke(); g.setLineDash([]); };
  center("Sugar Muse", "64px 'Pinyon Script', cursive", accent); y += 40;
  center(opts.paid ? "PAID ORDER RECEIPT" : "ORDER SUMMARY · NOT PAID", "600 16px Jost, sans-serif"); y += 26;
  center("Dar es Salaam, Tanzania", "15px Jost, sans-serif", muted); y += 24;
  if (opts.orderId) { center(`Order ${opts.orderId}`, "13px Jost, sans-serif", muted); y += 20; }
  if (opts.customer) { center(`Prepared for ${opts.customer}`, "16px Jost, sans-serif"); y += 16; }
  y += 16; dash(); y += 40;
  for (const item of opts.items) {
    g.textAlign = "left"; g.fillStyle = fg; g.font = "20px Gloock, serif";
    g.fillText(`${item.quantity} × ${item.cake}`, 48, y);
    g.font = "15px Jost, sans-serif"; g.fillStyle = muted;
    const cake = CAKES.find(c => c.name === item.cake);
    g.fillText(`${SIZES[item.size] ?? ""} · ${cake?.note ?? ""} · ${tsh(cake ? PRICES[cake.tier][item.size] : 0)} each`, 48, y + 24);
    g.textAlign = "right"; g.fillStyle = fg; g.font = "18px Jost, sans-serif"; g.fillText(tsh(itemPrice(item)), W - 48, y);
    y += rowH;
  }
  dash(); y += 44;
  g.font = "26px Gloock, serif"; g.textAlign = "left"; g.fillStyle = fg; g.fillText("Total", 48, y);
  g.textAlign = "right"; g.fillText(tsh(opts.total), W - 48, y); y += 44;
  center(opts.paid ? `Paid ${opts.paidAt ?? ""}` : "Payment not collected", "14px Jost, sans-serif", muted); y += 22;
  const wrap = (text: string) => { g.font = "14px Jost, sans-serif"; let line = ""; for (const char of text) { if (g.measureText(line + char).width > W - 96 || char === "\n") { center(line, "14px Jost, sans-serif", muted); y += 22; line = char === "\n" ? "" : char; } else line += char; } if (line) { center(line, "14px Jost, sans-serif", muted); y += 22; } };
  if (opts.paid && opts.reference) wrap(`Payment Reference: ${opts.reference}`);
  if (opts.fulfillment) wrap(opts.fulfillment);
  if (opts.preferredDate) { center(`Preferred date: ${opts.preferredDate}`, "14px Jost, sans-serif", muted); y += 22; }
  center("Not a tax / EFD receipt", "13px Jost, sans-serif", muted); y += 56;
  center("Take a chill pill.", "40px 'Pinyon Script', cursive", accent);
  const blob = await new Promise<Blob>((r, j) => c.toBlob(b => (b ? r(b) : j(new Error("Image failed"))), "image/png"));
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = `sugar-muse-${opts.orderId ?? "cake-selection"}.png`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
