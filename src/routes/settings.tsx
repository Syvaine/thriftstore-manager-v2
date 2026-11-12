import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PageHeader, Card } from "@/components/app/ui";
import { useStore } from "@/lib/store";
import { supabase } from "@/integration/client";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Thrift Live-Seller Manager" },
      {
        name: "description",
        content:
          "Delivery fees, payment options, quick prices, PIN and backup.",
      },
      {
        property: "og:title",
        content: "Settings — Thrift Live-Seller Manager",
      },
      {
        property: "og:description",
        content:
          "Delivery fees, payment options, quick prices, PIN and backup.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Settings,
});

function csv(rows: object[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]!);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [
    keys.join(","),
    ...rows.map((r) =>
      keys.map((k) => esc((r as Record<string, unknown>)[k])).join(","),
    ),
  ].join("\n");
}

function Settings() {
  const st = useStore();
  const [f, setF] = useState({
    ...st.settings,
    presetsText: st.settings.presets.join(", "),
  });
  const [pin, setPin] = useState("");

  const save = () => {
    const presets = f.presetsText
      .split(/[,\s]+/)
      .map(Number)
      .filter((n) => n > 0);
    const { presetsText: _p, ...rest } = f;
    st.set(() => ({
      settings: {
        ...rest,
        feeInside: Number(f.feeInside) || 0,
        feeOutside: Number(f.feeOutside) || 0,
        presets,
      },
    }));
    toast.success("Settings saved");
  };
  const exportAll = () => {
    const parts = (
      ["customers", "batches", "orders", "items", "payments", "fees"] as const
    )
      .map((k) => `### ${k.toUpperCase()}\n${csv(st[k] as object[])}`)
      .join("\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + parts], { type: "text/csv" }),
    );
    a.download = `thrift-backup-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <>
      <PageHeader title="Settings" />
      <main className="mx-auto max-w-md space-y-3 p-4">
        <Card className="space-y-3">
          <h2 className="font-extrabold">Delivery fees</h2>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Inside the city ₱</Label>
              <Input
                inputMode="numeric"
                className="h-12 rounded-xl"
                value={f.feeInside}
                onChange={(e) =>
                  setF({
                    ...f,
                    feeInside: Number(e.target.value.replace(/\D/g, "")),
                  })
                }
              />
            </div>
            <div>
              <Label>Outside the city ₱</Label>
              <Input
                inputMode="numeric"
                className="h-12 rounded-xl"
                value={f.feeOutside}
                onChange={(e) =>
                  setF({
                    ...f,
                    feeOutside: Number(e.target.value.replace(/\D/g, "")),
                  })
                }
              />
            </div>
          </div>
        </Card>
        <Card className="space-y-3">
          <h2 className="font-extrabold">Payment options</h2>
          <div>
            <Label>GCash number</Label>
            <Input
              className="h-12 rounded-xl"
              value={f.gcash}
              onChange={(e) => setF({ ...f, gcash: e.target.value })}
            />
          </div>
          <div>
            <Label>Other options (one per line)</Label>
            <Textarea
              className="rounded-xl"
              value={f.paymentText}
              onChange={(e) => setF({ ...f, paymentText: e.target.value })}
            />
          </div>
          <div>
            <Label>Next delivery date (shown on invoices)</Label>
            <Input
              className="h-12 rounded-xl"
              value={f.deliveryDate}
              onChange={(e) => setF({ ...f, deliveryDate: e.target.value })}
            />
          </div>
        </Card>
        <Card className="space-y-3">
          <h2 className="font-extrabold">Quick price buttons</h2>
          <Input
            className="h-12 rounded-xl"
            value={f.presetsText}
            onChange={(e) => setF({ ...f, presetsText: e.target.value })}
            placeholder="20, 35, 50, 100"
          />
        </Card>
        <Button
          className="h-12 w-full rounded-2xl text-base font-bold"
          onClick={save}
        >
          Save settings
        </Button>
        <Card className="space-y-3">
          <h2 className="font-extrabold">Change PIN</h2>
          <Input
            inputMode="numeric"
            className="h-12 rounded-xl"
            placeholder="New 4–6 digit PIN"
            value={pin}
            onChange={(e) =>
              setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
          />
          <Button
            variant="secondary"
            className="h-12 w-full rounded-xl font-bold"
            onClick={() => {
              if (pin.length < 4) {
                toast.error("PIN must be 4–6 digits");
                return;
              }
              st.set((s) => ({ settings: { ...s.settings, pin } }));
              setPin("");
              toast.success("PIN changed");
            }}
          >
            Update PIN
          </Button>
        </Card>
        <Button
          variant="outline"
          className="h-12 w-full rounded-2xl font-bold"
          onClick={exportAll}
        >
          Export all data (CSV backup)
        </Button>
        <Button
          variant="destructive"
          className="h-12 w-full rounded-2xl font-bold"
          onClick={() => void supabase.auth.signOut()}
        >
          Sign out
        </Button>
      </main>
    </>
  );
}
