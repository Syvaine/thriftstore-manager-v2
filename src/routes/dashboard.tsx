import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { PageHeader, Card, Stat, Tabs, Empty } from "@/components/app/ui";
import { useStore, peso, batchStats, customerUtang, batchBalance, fmtDate } from "@/lib/store";
import { rangeFor, shift, label, inRange, type PeriodMode, type Range } from "@/lib/period";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Thrift Live-Seller Manager" },
      { name: "description", content: "Earnings, collections, profit and who still owes." },
      { property: "og:title", content: "Dashboard — Thrift Live-Seller Manager" },
      { property: "og:description", content: "Earnings, collections, profit and who still owes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Dashboard() {
  const st = useStore();
  const [mode, setMode] = useState<PeriodMode>("week");
  const [anchor, setAnchor] = useState(() => new Date());
  const [custom, setCustom] = useState<{ from?: Date | undefined; to?: Date | undefined }>({});
  const [pickOpen, setPickOpen] = useState(false);
  const [open, setOpen] = useState<string>();

  const customRange: Range | undefined = custom.from ? { from: custom.from, to: custom.to ?? custom.from } : undefined;
  const r = rangeFor(mode, anchor, customRange);

  const batches = st.batches.filter((b) => inRange(b.dateOpened, r));
  const t = batches.map((b) => ({ b, s: batchStats(st, b) }));
  const sum = (k: "possible" | "collected" | "expected" | "actual") => t.reduce((a, x) => a + x.s[k], 0);
  const possible = sum("possible"), collected = sum("collected");
  const fees = st.fees.filter((f) => f.paid && inRange(f.date, r)).reduce((a, f) => a + f.amount, 0);
  const ids = new Set(batches.map((b) => b.id));
  const cancelled = st.items.filter((i) => i.status === "cancelled" && ids.has(st.orders.find((o) => o.id === i.orderId)?.batchId ?? "")).length;
  // Utang is always all-time.
  const utang = st.customers.map((c) => ({ c, u: customerUtang(st, c.id) })).filter((x) => x.u > 0).sort((a, b) => b.u - a.u);
  const total = utang.reduce((a, x) => a + x.u, 0);
  const year = anchor.getFullYear();

  return (
    <>
      <PageHeader title="Dashboard" />
      <main className="mx-auto max-w-md space-y-3 p-4">
        <Tabs value={mode === "custom" ? ("custom" as PeriodMode) : mode} onChange={(m) => { setMode(m); if (m !== "custom") setAnchor(new Date()); }}
          options={[["week", "Week"], ["month", "Month"], ["year", "Year"], ["custom", "Pick dates"]]} />
        <Card className="flex items-center gap-2 p-2">
          <Button variant="ghost" size="icon" aria-label="Previous period" disabled={mode === "custom"} onClick={() => setAnchor(shift(mode, anchor, -1))}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Popover open={pickOpen} onOpenChange={setPickOpen}>
            <PopoverTrigger asChild>
              <button className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl font-extrabold text-primary hover:bg-primary-soft">
                <CalendarDays className="h-4 w-4" />{mode === "custom" && !custom.from ? "Choose dates" : label(mode, r)}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-2" align="center">
              {mode === "week" && (
                <Calendar mode="range" weekStartsOn={1} selected={{ from: r.from, to: r.to }} defaultMonth={anchor}
                  onDayClick={(d) => { setAnchor(d); setPickOpen(false); }} className="p-3 pointer-events-auto" />
              )}
              {mode === "custom" && (
                <Calendar mode="range" weekStartsOn={1} selected={{ from: custom.from, to: custom.to }} numberOfMonths={1}
                  onSelect={(v) => setCustom({ from: v?.from, to: v?.to })} className="p-3 pointer-events-auto" />
              )}
              {(mode === "month" || mode === "year") && (
                <div className="w-64 space-y-2 p-1">
                  <div className="flex items-center justify-between">
                    <Button variant="ghost" size="icon" aria-label="Previous year" onClick={() => setAnchor(new Date(year - (mode === "year" ? 12 : 1), anchor.getMonth(), 1))}><ChevronLeft className="h-4 w-4" /></Button>
                    <span className="font-extrabold">{mode === "month" ? year : `${year - 5} – ${year + 6}`}</span>
                    <Button variant="ghost" size="icon" aria-label="Next year" onClick={() => setAnchor(new Date(year + (mode === "year" ? 12 : 1), anchor.getMonth(), 1))}><ChevronRight className="h-4 w-4" /></Button>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {mode === "month"
                      ? MONTHS.map((m, i) => (
                          <button key={m} onClick={() => { setAnchor(new Date(year, i, 1)); setPickOpen(false); }}
                            className={cn("min-h-11 rounded-lg text-sm font-bold", anchor.getMonth() === i ? "bg-primary text-primary-foreground" : "hover:bg-primary-soft")}>{m}</button>
                        ))
                      : Array.from({ length: 12 }, (_, i) => year - 5 + i).map((y) => (
                          <button key={y} onClick={() => { setAnchor(new Date(y, 0, 1)); setPickOpen(false); }}
                            className={cn("min-h-11 rounded-lg text-sm font-bold", y === year ? "bg-primary text-primary-foreground" : "hover:bg-primary-soft")}>{y}</button>
                        ))}
                  </div>
                </div>
              )}
            </PopoverContent>
          </Popover>
          <Button variant="ghost" size="icon" aria-label="Next period" disabled={mode === "custom"} onClick={() => setAnchor(shift(mode, anchor, 1))}>
            <ChevronRight className="h-5 w-5" />
          </Button>
        </Card>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Possible" value={peso(possible)} />
          <Stat label="Collected" value={peso(collected)} tone="teal" />
          <Stat label="Outstanding" value={peso(Math.max(0, possible - collected))} tone="bad" />
          <Stat label="Batches" value={String(batches.length)} />
          <Stat label="Expected profit" value={peso(sum("expected"))} tone={sum("expected") >= 0 ? "good" : "bad"} />
          <Stat label="Actual profit" value={peso(sum("actual"))} tone={sum("actual") >= 0 ? "good" : "bad"} />
          <Stat label="Delivery fees collected" value={peso(fees)} />
          <Stat label="Cancelled items" value={String(cancelled)} />
        </div>
        <Card className="bg-header text-primary-foreground">
          <div className="text-xs font-bold opacity-80">TOTAL UTANG (ALL TIME)</div>
          <div className="text-3xl font-extrabold tabular-nums">{peso(total)}</div>
        </Card>
        <h2 className="font-extrabold">Who owes (all time)</h2>
        {utang.length === 0 && <Empty>No utang. Everyone is paid up.</Empty>}
        {utang.map(({ c, u }) => (
          <Card key={c.id} onClick={() => setOpen(open === c.id ? undefined : c.id)}>
            <div className="flex justify-between"><span className="font-extrabold">{c.name}</span><span className="font-extrabold tabular-nums text-destructive">{peso(u)}</span></div>
            {open === c.id && (
              <div className="mt-2 space-y-1 text-sm">
                {st.batches.map((b) => ({ b, bal: batchBalance(st, c.id, b.id) })).filter((x) => x.bal > 0).map(({ b, bal }) => {
                  const o = st.orders.find((x) => x.batchId === b.id && x.customerId === c.id);
                  const codes = st.items.filter((i) => i.orderId === o?.id && i.status === "active").map((i) => i.code).join(", ");
                  return <div key={b.id} className="rounded-lg bg-muted p-2"><b>{b.name || fmtDate(b.dateOpened)}</b>: {peso(bal)}<div className="text-xs text-muted-foreground">{codes}</div></div>;
                })}
                <Link to="/customers/$id" params={{ id: c.id }} className="font-bold text-primary">Open profile →</Link>
              </div>
            )}
          </Card>
        ))}
      </main>
    </>
  );
}
