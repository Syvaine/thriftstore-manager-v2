import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, FileText, Printer, Truck, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, Card, Chip, Tabs, Empty } from "@/components/app/ui";
import { InvoiceSheet } from "@/components/app/sheets";
import { useStore, peso, fmtDate, customerDelivery, zoneLabel, uid, now, batchBalance, type RunPrep } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/delivery")({
  head: () => ({
    meta: [
      { title: "Delivery — Thrift Live-Seller Manager" },
      { name: "description", content: "Plan delivery runs, set fees by zone and mark delivered and paid." },
      { property: "og:title", content: "Delivery — Thrift Live-Seller Manager" },
      { property: "og:description", content: "Plan delivery runs, set fees by zone and mark delivered and paid." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Delivery,
});

/** Records cash payments clearing every batch balance for this customer. */
function payAll(customerId: string) {
  useStore.getState().set((s) => {
    const t = now();
    const add = s.batches
      .map((b) => ({ b, bal: batchBalance(s, customerId, b.id) }))
      .filter((x) => x.bal > 0)
      .map((x) => ({ id: uid(), customerId, batchId: x.b.id, amount: x.bal, method: "cash" as const, paidAt: t, note: "Paid on delivery" }));
    return { payments: [...s.payments, ...add] };
  });
}

function Delivery() {
  const st = useStore();
  const [tab, setTab] = useState<"to" | "done">("to");
  const [inv, setInv] = useState<string>();
  const [feeEdit, setFeeEdit] = useState<string>();
  const [feeVal, setFeeVal] = useState("");

  const setPrep = (cid: string, patch: Partial<RunPrep>) =>
    st.set((s) => ({ prep: { ...s.prep, [cid]: { waived: false, confirmed: false, ...s.prep[cid], ...patch } } }));

  const toDeliver = st.customers
    .map((c) => customerDelivery(st, st.prep, c.id))
    .filter((x) => x.pendingOrders.length > 0)
    .sort((a, b) => Number(b.prep.confirmed) - Number(a.prep.confirmed) || a.cu.name.localeCompare(b.cu.name));

  const markDelivered = (cid: string) => {
    const x = customerDelivery(st, st.prep, cid);
    const t = now();
    const ids = new Set(x.pendingOrders.map((o) => o.id));
    st.set((s) => {
      const { [cid]: p, ...rest } = s.prep;
      return {
        orders: s.orders.map((o) => (ids.has(o.id) ? { ...o, delivered: true, deliveredAt: t } : o)),
        fees: [...s.fees, { id: uid(), customerId: cid, amount: x.fee, date: t, paid: !!p?.feePaid }],
        prep: rest,
      };
    });
    toast.success(`${x.cu.name} marked delivered`);
  };

  const delivered = [...st.fees].sort((a, b) => b.date.localeCompare(a.date));
  const confirmedCount = toDeliver.filter((x) => x.prep.confirmed).length;

  return (
    <>
      <PageHeader title="Delivery" />
      <main className="mx-auto max-w-md space-y-3 p-4">
        <div className="flex gap-2">
          <Input className="h-12 flex-1 rounded-2xl bg-card" placeholder="Next delivery date (e.g. Fri, Nov 6)"
            value={st.settings.deliveryDate} onChange={(e) => st.set((s) => ({ settings: { ...s.settings, deliveryDate: e.target.value } }))} />
          <Link to="/waybill"><Button className="h-12 rounded-2xl font-bold"><Printer className="h-4 w-4" /> Waybill</Button></Link>
        </div>
        <Tabs value={tab} onChange={setTab} options={[["to", `To Deliver (${toDeliver.length})`], ["done", "Delivered"]]} />

        {tab === "to" && (<>
          {toDeliver.length > 0 && <p className="text-xs font-semibold text-muted-foreground">{confirmedCount} confirmed for next run. Tap “Confirm” after the buyer agrees.</p>}
          {toDeliver.length === 0 && <Empty>Nothing to deliver right now.</Empty>}
          {toDeliver.map((x) => (
            <Card key={x.cu.id} className={cn(x.prep.confirmed && "ring-2 ring-primary")}>
              <div className="flex justify-between gap-2">
                <div className="min-w-0">
                  <Link to="/customers/$id" params={{ id: x.cu.id }} className="font-extrabold">{x.cu.name}</Link>
                  {x.cu.receiver && <div className="text-xs">Receiver: {x.cu.receiver}</div>}
                  <div className="text-xs text-muted-foreground">{x.cu.address || "No address"} · {zoneLabel(x.cu.zone)}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-extrabold text-primary">{peso(x.toCollect)}</div>
                  <div className="text-[10px] font-bold text-muted-foreground">TO COLLECT</div>
                </div>
              </div>
              <div className="mt-2 space-y-0.5 rounded-xl bg-muted p-2 text-xs">
                <div className="flex justify-between"><span>{x.newItems.length} items: {x.newItems.map((i) => i.code).join(", ")}</span><span className="font-bold">{peso(x.newTotal)}</span></div>
                {x.outTotal > 0 && <div className="flex justify-between text-destructive"><span>Outstanding</span><span className="font-bold">{peso(x.outTotal)}</span></div>}
                <div className="flex items-center justify-between">
                  <span>Delivery fee {x.prep.waived && "(waived)"}</span>
                  {feeEdit === x.cu.id ? (
                    <span className="flex gap-1">
                      <Input autoFocus inputMode="numeric" className="h-7 w-16 bg-card" value={feeVal} onChange={(e) => setFeeVal(e.target.value.replace(/\D/g, ""))} />
                      <Button size="sm" className="h-7" onClick={() => { setPrep(x.cu.id, { fee: Number(feeVal), waived: false }); setFeeEdit(undefined); }}>OK</Button>
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <button className="font-bold text-primary underline" onClick={() => { setFeeEdit(x.cu.id); setFeeVal(String(x.fee)); }}>{peso(x.fee)}</button>
                      <button className="font-bold text-muted-foreground underline" onClick={() => setPrep(x.cu.id, { waived: !x.prep.waived })}>{x.prep.waived ? "Restore" : "Waive"}</button>
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Chip kind="pending" />
                <Chip kind={x.newTotal + x.outTotal <= 0 && (x.prep.feePaid || x.fee === 0) ? "paid" : "unpaid"} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant={x.prep.confirmed ? "default" : "outline"} className="h-11 rounded-xl font-bold" onClick={() => setPrep(x.cu.id, { confirmed: !x.prep.confirmed })}>
                  <Check className="h-4 w-4" /> {x.prep.confirmed ? "Confirmed" : "Confirm"}
                </Button>
                <Button variant="secondary" className="h-11 rounded-xl font-bold" onClick={() => setInv(x.cu.id)}><FileText className="h-4 w-4" /> Invoice</Button>
                <Button className="h-11 rounded-xl font-bold" onClick={() => markDelivered(x.cu.id)}><Truck className="h-4 w-4" /> Delivered</Button>
                <Button variant="outline" className="h-11 rounded-xl font-bold" disabled={x.toCollect <= 0 && !!x.prep.feePaid}
                  onClick={() => { payAll(x.cu.id); setPrep(x.cu.id, { feePaid: true }); toast.success("Marked paid (cash)"); }}>
                  <Wallet className="h-4 w-4" /> Paid
                </Button>
              </div>
            </Card>
          ))}
        </>)}

        {tab === "done" && (delivered.length === 0 ? <Empty>No deliveries yet.</Empty> : delivered.map((f) => {
          const cu = st.customers.find((c) => c.id === f.customerId);
          if (!cu) return null;
          const owes = st.batches.reduce((a, b) => a + Math.max(0, batchBalance(st, cu.id, b.id)), 0);
          const isPaid = owes <= 0 && f.paid;
          return (
            <Card key={f.id}>
              <div className="flex justify-between">
                <div><div className="font-extrabold">{cu.name}</div><div className="text-xs text-muted-foreground">{fmtDate(f.date)} · fee {peso(f.amount)}</div></div>
                <div className="flex flex-col items-end gap-1"><Chip kind="delivered" /><Chip kind={isPaid ? "paid" : "unpaid"} /></div>
              </div>
              {!isPaid && (
                <Button className="mt-2 h-11 w-full rounded-xl font-bold" onClick={() => {
                  payAll(cu.id);
                  st.set((s) => ({ fees: s.fees.map((x) => (x.id === f.id ? { ...x, paid: true } : x)) }));
                  toast.success("Marked paid");
                }}>Mark Paid {owes + (f.paid ? 0 : f.amount) > 0 && peso(owes + (f.paid ? 0 : f.amount))}</Button>
              )}
            </Card>
          );
        }))}
      </main>
      <InvoiceSheet open={!!inv} onOpenChange={(o) => !o && setInv(undefined)} customerId={inv} />
    </>
  );
}
