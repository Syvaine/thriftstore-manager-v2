import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Copy, FileText, Pencil, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, Card, Chip, Empty } from "@/components/app/ui";
import { CustomerSheet, PaymentSheet, InvoiceSheet } from "@/components/app/sheets";
import { OrderSheet } from "@/components/app/order-sheet";
import { useStore, peso, fmtDate, customerUtang, batchBalance, orderInfo, zoneLabel, utangReminder, copy } from "@/lib/store";

export const Route = createFileRoute("/customers/$id")({
  head: () => ({
    meta: [
      { title: "Customer profile — Thrift Live-Seller Manager" },
      { name: "description", content: "Orders, payments, utang and deliveries for one customer." },
      { property: "og:title", content: "Customer profile — Thrift Live-Seller Manager" },
      { property: "og:description", content: "Orders, payments, utang and deliveries for one customer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Profile,
});

function Profile() {
  const { id } = Route.useParams();
  const st = useStore();
  const c = st.customers.find((x) => x.id === id);
  const [edit, setEdit] = useState(false);
  const [pay, setPay] = useState(false);
  const [inv, setInv] = useState(false);
  const [order, setOrder] = useState<string>();
  if (!c) return (<><PageHeader title="Customer" /><Empty>Not found.</Empty></>);

  const utang = customerUtang(st, id);
  const orders = st.orders.filter((o) => o.customerId === id);
  const byBatch = st.batches.map((b) => ({ b, bal: batchBalance(st, id, b.id) })).filter((x) => x.bal > 0);
  const payments = st.payments.filter((p) => p.customerId === id).sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  const cancelled = st.items.filter((i) => i.status === "cancelled" && orders.some((o) => o.id === i.orderId));
  const upcoming = orders.filter((o) => !o.delivered && orderInfo(st, o).total > 0);
  const bname = (bid: string) => { const b = st.batches.find((x) => x.id === bid); return b?.name || fmtDate(b?.dateOpened); };

  return (
    <>
      <PageHeader title={c.name} back={<Link to="/customers" aria-label="Back" className="rounded-full p-1 hover:bg-primary-foreground/15"><ArrowLeft className="h-5 w-5" /></Link>} />
      <main className="mx-auto max-w-md space-y-3 p-4">
        <Card>
          <div className="space-y-1 text-sm">
            <div><b>FB:</b> @{c.fb || "—"}</div>
            <div><b>Contact:</b> {c.contact || "—"}</div>
            {c.receiver && <div><b>Receiver:</b> {c.receiver}</div>}
            <div><b>Address:</b> {c.address || "—"}</div>
            <div><b>Zone:</b> {zoneLabel(c.zone)}</div>
            {c.notes && <div><b>Notes:</b> {c.notes}</div>}
          </div>
        </Card>

        <Card className="bg-header text-primary-foreground">
          <div className="text-xs font-bold opacity-80">TOTAL UTANG</div>
          <div className="text-3xl font-extrabold">{peso(utang)}</div>
          {byBatch.map(({ b, bal }) => (
            <div key={b.id} className="flex justify-between text-sm"><span>{b.name || fmtDate(b.dateOpened)}</span><span className="font-bold">{peso(bal)}</span></div>
          ))}
        </Card>

        <div className="grid grid-cols-2 gap-2">
          <Button className="h-12 rounded-xl font-bold" onClick={() => setPay(true)}><Wallet className="h-4 w-4" /> Record Payment</Button>
          <Button className="h-12 rounded-xl font-bold" onClick={() => setInv(true)}><FileText className="h-4 w-4" /> Invoice</Button>
          <Button variant="secondary" className="h-12 rounded-xl font-bold" onClick={() => setEdit(true)}><Pencil className="h-4 w-4" /> Edit Info</Button>
          <Button variant="secondary" className="h-12 rounded-xl font-bold" disabled={utang <= 0}
            onClick={async () => ((await copy(utangReminder(st, id))) ? toast.success("Reminder copied") : toast.error("Couldn't copy"))}>
            <Copy className="h-4 w-4" /> Utang Reminder
          </Button>
        </div>

        <h2 className="pt-2 font-extrabold">Orders</h2>
        {orders.length === 0 && <Empty>No orders yet.</Empty>}
        {orders.map((o) => {
          const i = orderInfo(st, o);
          return (
            <Card key={o.id} onClick={() => setOrder(o.id)}>
              <div className="flex justify-between"><span className="font-bold">{bname(o.batchId)}</span><span className="font-extrabold">{peso(i.total)}</span></div>
              <div className="mt-1 flex flex-wrap gap-1.5 text-sm">
                {i.cancelled ? <Chip kind="cancelled" /> : (<><Chip kind={i.pay} /><Chip kind={o.delivered ? "delivered" : "pending"} /></>)}
                <span className="text-muted-foreground">{i.count} items</span>
              </div>
            </Card>
          );
        })}

        <h2 className="pt-2 font-extrabold">Upcoming deliveries</h2>
        {upcoming.length === 0 ? <Empty>Nothing waiting for delivery.</Empty> : upcoming.map((o) => (
          <div key={o.id} className="flex justify-between rounded-xl bg-card p-3 text-sm shadow-soft"><span>{bname(o.batchId)}</span><Chip kind="pending" /></div>
        ))}

        <h2 className="pt-2 font-extrabold">Payment history</h2>
        {payments.length === 0 ? <Empty>No payments yet.</Empty> : payments.map((p) => (
          <div key={p.id} className="flex justify-between rounded-xl bg-card p-3 text-sm shadow-soft">
            <span>{fmtDate(p.paidAt)} · {bname(p.batchId)} · {p.method === "cash" ? "Cash" : "GCash"}</span>
            <span className="font-bold text-success">{peso(p.amount)}</span>
          </div>
        ))}

        <h2 className="pt-2 font-extrabold">Cancelled items</h2>
        {cancelled.length === 0 ? <Empty>None.</Empty> : cancelled.map((i) => (
          <div key={i.id} className="flex justify-between rounded-xl bg-card p-3 text-sm shadow-soft">
            <span className="text-muted-foreground line-through">{i.code} · {peso(i.price)}</span>
            <span className="text-muted-foreground">{fmtDate(i.cancelledAt)}</span>
          </div>
        ))}
      </main>
      <CustomerSheet open={edit} onOpenChange={setEdit} editing={c} />
      <PaymentSheet open={pay} onOpenChange={setPay} customerId={id} />
      <InvoiceSheet open={inv} onOpenChange={setInv} customerId={id} />
      <OrderSheet orderId={order} onClose={() => setOrder(undefined)} />
    </>
  );
}
