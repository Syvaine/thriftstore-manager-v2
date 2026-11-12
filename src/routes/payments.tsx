import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, Card, Chip, Tabs, Empty } from "@/components/app/ui";
import { PaymentSheet } from "@/components/app/sheets";
import { useStore, peso, fmtDate, orderInfo, copy, type Payment } from "@/lib/store";

export const Route = createFileRoute("/payments")({
  head: () => ({
    meta: [
      { title: "Payments — Thrift Live-Seller Manager" },
      { name: "description", content: "Record cash and GCash payments per batch and see who still owes." },
      { property: "og:title", content: "Payments — Thrift Live-Seller Manager" },
      { property: "og:description", content: "Record cash and GCash payments per batch and see who still owes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Payments,
});

function Payments() {
  const st = useStore();
  const [tab, setTab] = useState<"unpaid" | "paid">("unpaid");
  const [open, setOpen] = useState(false);
  const [pre, setPre] = useState<{ c?: string | undefined; b?: string }>({});
  const cname = (id: string) => st.customers.find((c) => c.id === id)?.name ?? "?";
  const bname = (id: string) => { const b = st.batches.find((x) => x.id === id); return b?.name || fmtDate(b?.dateOpened); };

  const rows = st.orders.map((o) => ({ o, i: orderInfo(st, o) })).filter(({ i }) => !i.cancelled && i.total > 0);
  const unpaid = rows.filter(({ i }) => i.owed > 0).sort((a, b) => b.i.owed - a.i.owed);
  const paid = rows.filter(({ i }) => i.owed <= 0);

  const removePayment = (p: Payment) => {
    st.set((s) => ({ payments: s.payments.filter((x) => x.id !== p.id) }));
    toast("Payment removed", { action: { label: "Undo", onClick: () => st.set((s) => ({ payments: [...s.payments, p] })) } });
  };

  return (
    <>
      <PageHeader title="Payments" />
      <main className="mx-auto max-w-md space-y-3 p-4">
        <Button className="h-12 w-full rounded-2xl text-base font-bold" onClick={() => { setPre({}); setOpen(true); }}>
          <Plus className="h-5 w-5" /> Record Payment
        </Button>
        <Tabs value={tab} onChange={setTab} options={[["unpaid", `Unpaid (${unpaid.length})`], ["paid", `Paid (${paid.length})`]]} />
        {tab === "unpaid" && (unpaid.length === 0 ? <Empty>Everyone is paid up.</Empty> : unpaid.map(({ o, i }) => (
          <Card key={o.id} onClick={() => { setPre({ c: o.customerId, b: o.batchId }); setOpen(true); }}>
            <div className="flex justify-between">
              <div><div className="font-extrabold">{cname(o.customerId)}</div><div className="text-xs text-muted-foreground">{bname(o.batchId)} · total {peso(i.total)}</div></div>
              <div className="text-right"><div className="font-extrabold text-destructive">{peso(i.owed)}</div><Chip kind={i.pay} /></div>
            </div>
          </Card>
        )))}
        {tab === "paid" && (paid.length === 0 ? <Empty>No fully paid orders yet.</Empty> : paid.map(({ o, i }) => {
          const ps = st.payments.filter((p) => p.customerId === o.customerId && p.batchId === o.batchId);
          return (
            <Card key={o.id}>
              <div className="flex justify-between">
                <div><div className="font-extrabold">{cname(o.customerId)}</div><div className="text-xs text-muted-foreground">{bname(o.batchId)}</div></div>
                <div className="text-right"><div className="font-extrabold text-success">{peso(i.total)}</div><Chip kind="paid" /></div>
              </div>
              <div className="mt-2 space-y-1">
                {ps.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg bg-muted px-2 py-1 text-xs">
                    <span>{fmtDate(p.paidAt)} · {p.method === "cash" ? "Cash" : "GCash"} · {peso(p.amount)}</span>
                    <button aria-label="Remove payment" onClick={() => removePayment(p)}><Trash2 className="h-3.5 w-3.5 text-muted-foreground" /></button>
                  </div>
                ))}
              </div>
              <Button variant="ghost" size="sm" className="mt-1 font-bold text-primary" onClick={async () => {
                const t = `Hi ${cname(o.customerId).split(" ")[0]}! We received your payment of ${peso(ps.reduce((a, p) => a + p.amount, 0))} for ${bname(o.batchId)}. Thank you so much! 💚`;
                (await copy(t)) ? toast.success("Message copied") : toast.error("Couldn't copy");
              }}><Copy className="h-3.5 w-3.5" /> Copy "payment received"</Button>
            </Card>
          );
        }))}
      </main>
      <PaymentSheet open={open} onOpenChange={setOpen} customerId={pre.c} batchId={pre.b} />
    </>
  );
}
