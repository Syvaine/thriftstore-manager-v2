import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, Card, Chip, Stat, Tabs, BottomSheet, Empty } from "@/components/app/ui";
import { AddOrderSheet } from "@/components/app/sheets";
import { OrderSheet } from "@/components/app/order-sheet";
import { useStore, peso, fmtDate, batchStats, orderInfo, orderItems, now, type Order } from "@/lib/store";

export const Route = createFileRoute("/batches/$id")({
  head: () => ({
    meta: [
      { title: "Batch details — Thrift Live-Seller Manager" },
      { name: "description", content: "Orders, payments and profit for one bundle." },
      { property: "og:title", content: "Batch details — Thrift Live-Seller Manager" },
      { property: "og:description", content: "Orders, payments and profit for one bundle." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BatchPage,
});

type Filter = "all" | "done" | "unpaid" | "cancelled";

function BatchPage() {
  const { id } = Route.useParams();
  const st = useStore();
  const b = st.batches.find((x) => x.id === id);
  const [filter, setFilter] = useState<Filter>("all");
  const [adding, setAdding] = useState(false);
  const [openOrder, setOpenOrder] = useState<string>();
  const [editCost, setEditCost] = useState(false);
  const [cost, setCost] = useState("");

  if (!b) return (<><PageHeader title="Batch" /><Empty>Batch not found. <Link to="/" className="text-primary underline">Back</Link></Empty></>);
  const s = batchStats(st, b);
  const name = (o: Order) => st.customers.find((c) => c.id === o.customerId)?.name ?? "?";
  const orders = st.orders
    .filter((o) => o.batchId === id)
    .map((o) => ({ o, i: orderInfo(st, o) }))
    .filter(({ i }) => filter === "all" || i.status === filter)
    .sort((a, b2) => name(a.o).localeCompare(name(b2.o)));

  const toggleClose = () => {
    st.set((x) => ({ batches: x.batches.map((y) => (y.id === id ? { ...y, status: y.status === "open" ? "closed" : "open", dateClosed: y.status === "open" ? now() : undefined } : y)) }));
    toast.success(b.status === "open" ? "Batch closed" : "Batch reopened");
  };

  return (
    <>
      <PageHeader title={b.name || fmtDate(b.dateOpened)}
        back={<Link to="/" aria-label="Back" className="rounded-full p-1 hover:bg-primary-foreground/15"><ArrowLeft className="h-5 w-5" /></Link>} />
      <main className="mx-auto max-w-md space-y-3 p-4">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Opened {fmtDate(b.dateOpened)}{b.dateClosed && ` · Closed ${fmtDate(b.dateClosed)}`}</span>
          <Chip kind={b.status} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className="text-left" onClick={() => { setCost(String(b.bundleCost)); setEditCost(true); }}>
            <Stat label="Bundle cost ✎" value={peso(b.bundleCost)} />
          </button>
          <Stat label="Orders" value={String(s.orders)} />
          <Stat label="Expected profit" value={peso(s.expected)} tone={s.expected >= 0 ? "good" : "bad"} />
          <Stat label="Actual profit" value={peso(s.actual)} tone={s.actual >= 0 ? "good" : "bad"} />
          <Stat label="Possible" value={peso(s.possible)} />
          <Stat label="Collected" value={peso(s.collected)} tone="teal" />
          <Stat label="Outstanding" value={peso(s.outstanding)} tone="bad" />
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-card p-2 text-center shadow-soft">
            <div><div className="text-lg font-extrabold text-success">{s.done}</div><div className="text-[10px] font-bold text-muted-foreground">Done</div></div>
            <div><div className="text-lg font-extrabold text-destructive">{s.unpaid}</div><div className="text-[10px] font-bold text-muted-foreground">Unpaid</div></div>
            <div><div className="text-lg font-extrabold text-muted-foreground">{s.cancelled}</div><div className="text-[10px] font-bold text-muted-foreground">Cancel</div></div>
          </div>
        </div>

        <Button className="h-12 w-full rounded-2xl text-base font-bold" onClick={() => setAdding(true)}>
          <Plus className="h-5 w-5" /> Add Order
        </Button>
        <Tabs value={filter} onChange={setFilter} options={[["all", "All"], ["done", "Done"], ["unpaid", "Unpaid"], ["cancelled", "Cancelled"]]} />

        {orders.length === 0 && <Empty>No orders here.</Empty>}
        {orders.map(({ o, i }) => {
          const codes = orderItems(st, o.id).filter((x) => x.status === "active" && !o.cancelled).map((x) => x.code);
          return (
            <Card key={o.id} onClick={() => setOpenOrder(o.id)}>
              <div className="flex justify-between gap-2">
                <div className="min-w-0">
                  <div className={i.cancelled ? "font-extrabold text-muted-foreground line-through" : "font-extrabold"}>{name(o)}</div>
                  <div className="truncate text-sm text-muted-foreground">
                    {i.count} item{i.count !== 1 && "s"}{codes.length > 0 && ": " + codes.slice(0, 5).join(", ") + (codes.length > 5 ? "…" : "")}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold">{peso(i.total)}</div>
                  {i.owed > 0 && !i.cancelled && <div className="text-xs font-bold text-destructive">Owes {peso(i.owed)}</div>}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {i.cancelled ? <Chip kind="cancelled" /> : (<>
                  <Chip kind={i.pay} />
                  <Chip kind={o.delivered ? "delivered" : "pending"} />
                </>)}
              </div>
            </Card>
          );
        })}

        <Button variant="outline" className="h-12 w-full rounded-2xl font-bold" onClick={toggleClose}>
          {b.status === "open" ? "Close Batch" : "Reopen Batch"}
        </Button>
      </main>

      <AddOrderSheet open={adding} onOpenChange={setAdding} batchId={id} />
      <OrderSheet orderId={openOrder} onClose={() => setOpenOrder(undefined)} />
      <BottomSheet open={editCost} onOpenChange={setEditCost} title="Edit bundle cost">
        <Input inputMode="numeric" className="h-12 rounded-xl text-lg" value={cost} onChange={(e) => setCost(e.target.value.replace(/\D/g, ""))} />
        <Button className="mt-3 h-12 w-full rounded-xl font-bold" onClick={() => {
          st.set((x) => ({ batches: x.batches.map((y) => (y.id === id ? { ...y, bundleCost: Number(cost) || 0 } : y)) }));
          setEditCost(false);
        }}>Save</Button>
      </BottomSheet>
    </>
  );
}

