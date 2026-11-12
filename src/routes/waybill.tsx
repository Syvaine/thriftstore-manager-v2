import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore, peso, customerDelivery, zoneLabel } from "@/lib/store";

export const Route = createFileRoute("/waybill")({
  head: () => ({
    meta: [
      { title: "Waybill — Thrift Live-Seller Manager" },
      { name: "description", content: "Printable delivery waybill for the next run." },
      { property: "og:title", content: "Waybill — Thrift Live-Seller Manager" },
      { property: "og:description", content: "Printable delivery waybill for the next run." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Waybill,
});

function Waybill() {
  const st = useStore();
  const all = st.customers.map((c) => customerDelivery(st, st.prep, c.id)).filter((x) => x.pendingOrders.length > 0);
  const confirmed = all.filter((x) => x.prep.confirmed);
  const rows = confirmed.length ? confirmed : all;
  const total = rows.reduce((a, x) => a + x.toCollect, 0);
  return (
    <main className="mx-auto max-w-3xl bg-card p-4 text-sm">
      <div className="mb-4 flex items-center gap-2 print:hidden">
        <Link to="/delivery"><Button variant="ghost"><ArrowLeft className="h-4 w-4" /> Back</Button></Link>
        <span className="flex-1 text-xs text-muted-foreground">{confirmed.length ? "Confirmed customers only" : "No one confirmed yet — showing all"}</span>
        <Button className="font-bold" onClick={() => window.print()}><Printer className="h-4 w-4" /> Save as PDF / Print</Button>
      </div>
      <h1 className="text-xl font-extrabold">Delivery Waybill</h1>
      <p className="mb-3 text-muted-foreground">Date: {st.settings.deliveryDate || new Date().toLocaleDateString("en-PH")} · {rows.length} stops · Collect {peso(total)}</p>
      <table className="w-full border-collapse">
        <thead><tr className="border-b-2 text-left"><th className="p-1">#</th><th className="p-1">Name / Address</th><th className="p-1">Zone</th><th className="p-1 text-right">Collect</th><th className="p-1">Deliv.</th><th className="p-1">Paid</th></tr></thead>
        <tbody>
          {rows.map((x, i) => (
            <tr key={x.cu.id} className="border-b align-top">
              <td className="p-1">{i + 1}</td>
              <td className="p-1"><b>{x.cu.name}</b>{x.cu.receiver && ` (rcv: ${x.cu.receiver})`}<br />{x.cu.address}<br /><span className="text-muted-foreground">{x.cu.contact}</span></td>
              <td className="p-1">{zoneLabel(x.cu.zone)}</td>
              <td className="p-1 text-right font-bold">{peso(x.toCollect)}</td>
              <td className="p-1"><span className="inline-block h-5 w-5 border-2 border-foreground" /></td>
              <td className="p-1"><span className="inline-block h-5 w-5 border-2 border-foreground" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
