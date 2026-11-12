import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, Card, Empty } from "@/components/app/ui";
import { CustomerSheet } from "@/components/app/sheets";
import { useStore, peso, customerUtang, zoneLabel } from "@/lib/store";

export const Route = createFileRoute("/customers/")({
  head: () => ({
    meta: [
      { title: "Customers — Thrift Live-Seller Manager" },
      { name: "description", content: "All your buyers, their addresses and utang in one place." },
      { property: "og:title", content: "Customers — Thrift Live-Seller Manager" },
      { property: "og:description", content: "All your buyers, their addresses and utang in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Customers,
});

function Customers() {
  const st = useStore();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const list = st.customers
    .filter((c) => (c.name + " " + c.fb).toLowerCase().includes(q.toLowerCase()))
    .map((c) => {
      const cancelled = st.items.filter((i) => i.status === "cancelled" && st.orders.find((o) => o.id === i.orderId)?.customerId === c.id).length;
      return { c, utang: customerUtang(st, c.id), cancelled };
    })
    .sort((a, b) => b.utang - a.utang || a.c.name.localeCompare(b.c.name));

  return (
    <>
      <PageHeader title="Customers" />
      <main className="mx-auto max-w-md space-y-3 p-4">
        <Button className="h-12 w-full rounded-2xl text-base font-bold" onClick={() => setOpen(true)}>
          <Plus className="h-5 w-5" /> Add Customer
        </Button>
        <div className="relative">
          <Search className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground" />
          <Input className="h-12 rounded-2xl bg-card pl-10 text-base" placeholder="Search name or FB handle" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {list.length === 0 && <Empty>No customers found.</Empty>}
        {list.map(({ c, utang, cancelled }) => (
          <Link key={c.id} to="/customers/$id" params={{ id: c.id }} className="block">
            <Card>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-extrabold">{c.name}</div>
                  <div className="truncate text-xs text-muted-foreground">@{c.fb || "—"} · {zoneLabel(c.zone)}{cancelled > 0 && ` · ${cancelled} cancelled`}</div>
                </div>
                <div className="text-right">
                  <div className={utang > 0 ? "font-extrabold text-destructive" : "font-extrabold text-success"}>{peso(utang)}</div>
                  <div className="text-[10px] font-bold text-muted-foreground">{utang > 0 ? "UTANG" : "CLEAR"}</div>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </main>
      <CustomerSheet open={open} onOpenChange={setOpen} showAddOrder
        onSaved={(c, addOrder) => {
          if (addOrder) {
            const b = [...st.batches].filter((x) => x.status === "open").sort((a, b2) => b2.dateOpened.localeCompare(a.dateOpened))[0];
            if (b) nav({ to: "/batches/$id", params: { id: b.id } });
          } else nav({ to: "/customers/$id", params: { id: c.id } });
        }} />
    </>
  );
}
