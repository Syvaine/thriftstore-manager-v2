import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, Card, Chip, BottomSheet, Empty } from "@/components/app/ui";
import { useStore, peso, fmtDate, batchStats, uid } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Batches — Thrift Live-Seller Manager" },
      { name: "description", content: "Track your ukay-ukay bundles, orders and profit per batch." },
      { property: "og:title", content: "Batches — Thrift Live-Seller Manager" },
      { property: "og:description", content: "Track your ukay-ukay bundles, orders and profit per batch." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Batches,
});

function Batches() {
  const st = useStore();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", date: new Date().toISOString().slice(0, 10), cost: "" });
  const list = [...st.batches].sort((a, b) => b.dateOpened.localeCompare(a.dateOpened));

  const add = () => {
    if (!f.name.trim() && !f.date) { toast.error("Add a name or date"); return; }
    st.set((s) => ({
      batches: [...s.batches, { id: uid(), name: f.name.trim(), dateOpened: new Date(f.date).toISOString(), bundleCost: Number(f.cost) || 0, status: "open" }],
    }));
    toast.success("Batch added");
    setF({ name: "", date: new Date().toISOString().slice(0, 10), cost: "" });
    setOpen(false);
  };

  return (
    <>
      <PageHeader title="Batches" />
      <main className="mx-auto max-w-md space-y-3 p-4">
        <Button className="h-12 w-full rounded-2xl text-base font-bold" onClick={() => setOpen(true)}>
          <Plus className="h-5 w-5" /> Add Batch
        </Button>
        {list.length === 0 && <Empty>No batches yet.</Empty>}
        {list.map((b) => {
          const s = batchStats(st, b);
          return (
            <Link key={b.id} to="/batches/$id" params={{ id: b.id }} className="block">
              <Card className="active:scale-[0.99] transition">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-extrabold">{b.name || fmtDate(b.dateOpened)}</div>
                    <div className="text-xs text-muted-foreground">{fmtDate(b.dateOpened)} · Cost {peso(b.bundleCost)} · {s.orders} orders</div>
                  </div>
                  <Chip kind={b.status} />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-xl bg-muted p-2">
                    <div className="text-xs font-semibold text-muted-foreground">Expected profit</div>
                    <div className={cn("font-extrabold", s.expected >= 0 ? "text-success" : "text-destructive")}>{peso(s.expected)}</div>
                  </div>
                  <div className="rounded-xl bg-muted p-2">
                    <div className="text-xs font-semibold text-muted-foreground">Actual profit</div>
                    <div className={cn("font-extrabold", s.actual >= 0 ? "text-success" : "text-destructive")}>{peso(s.actual)}</div>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </main>
      <BottomSheet open={open} onOpenChange={setOpen} title="Add batch">
        <div className="space-y-3">
          <div className="space-y-1"><Label className="font-bold">Name or label</Label>
            <Input className="h-12 rounded-xl text-base" placeholder="e.g. Bale #14 – Dresses" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="space-y-1"><Label className="font-bold">Date opened</Label>
            <Input type="date" className="h-12 rounded-xl text-base" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
          <div className="space-y-1"><Label className="font-bold">Bundle cost (₱)</Label>
            <Input inputMode="numeric" className="h-12 rounded-xl text-base" value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value.replace(/\D/g, "") })} /></div>
          <Button className="h-12 w-full rounded-xl text-base font-bold" onClick={add}>Save batch</Button>
        </div>
      </BottomSheet>
    </>
  );
}
