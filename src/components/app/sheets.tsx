import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, Plus, Trash2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { BottomSheet } from "./ui";
import { cn } from "@/lib/utils";
import {
  useStore, uid, now, peso, fmtDate, batchBalance, groupByPrice, invoiceText, copy,
  type Customer, type Zone, type Method,
} from "@/lib/store";

/* ---------------- Customer form ---------------- */
const blankCustomer = (): Omit<Customer, "id" | "createdAt"> => ({
  name: "", fb: "", contact: "", receiver: "", address: "", zone: "inside_city", notes: "",
});

export function CustomerSheet({
  open, onOpenChange, editing, onSaved, showAddOrder,
}: {
  open: boolean; onOpenChange: (o: boolean) => void; editing?: Customer | undefined | undefined;
  onSaved?: (c: Customer, addOrder: boolean) => void; showAddOrder?: boolean | undefined;
}) {
  const customers = useStore((s) => s.customers);
  const set = useStore((s) => s.set);
  const [f, setF] = useState(editing ?? blankCustomer());
  const [key, setKey] = useState(editing?.id);
  if (key !== editing?.id) { setKey(editing?.id); setF(editing ?? blankCustomer()); }

  const dup = customers.find(
    (c) => c.id !== editing?.id &&
      ((f.name.trim() && c.name.toLowerCase() === f.name.trim().toLowerCase()) ||
        (f.fb.trim() && c.fb.toLowerCase() === f.fb.trim().toLowerCase())),
  );

  const save = (addOrder: boolean) => {
    if (!f.name.trim()) { toast.error("Name is required"); return; }
    let saved: Customer;
    if (editing) {
      saved = { ...editing, ...f };
      set((s) => ({ customers: s.customers.map((c) => (c.id === editing.id ? saved : c)) }));
    } else {
      saved = { ...f, name: f.name.trim(), id: uid(), createdAt: now() };
      set((s) => ({ customers: [...s.customers, saved] }));
    }
    toast.success(editing ? "Customer updated" : "Customer added");
    setF(blankCustomer());
    onOpenChange(false);
    onSaved?.(saved, addOrder);
  };

  const field = (k: keyof typeof f, label: string, ph = "") => (
    <div className="space-y-1">
      <Label className="font-bold">{label}</Label>
      <Input className="h-12 rounded-xl text-base" placeholder={ph} value={f[k] as string} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
    </div>
  );

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={editing ? "Edit customer" : "Add customer"}>
      <div className="space-y-3">
        {field("name", "Name *", "e.g. Ana Reyes")}
        {field("fb", "FB handle", "e.g. ana.reyes")}
        {dup && (
          <p className="rounded-xl bg-warning/20 p-2 text-sm font-semibold">
            ⚠ "{dup.name}" ({dup.fb || "no FB"}) already exists. Check before saving.
          </p>
        )}
        {field("contact", "Contact number", "09XX XXX XXXX")}
        {field("receiver", "Receiver name (if different)")}
        <div className="space-y-1">
          <Label className="font-bold">Address (landmark + house color)</Label>
          <Textarea className="rounded-xl text-base" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label className="font-bold">Zone *</Label>
          <div className="grid grid-cols-2 gap-2">
            {(["inside_city", "outside_city"] as Zone[]).map((z) => (
              <button key={z} onClick={() => setF({ ...f, zone: z })}
                className={cn("h-12 rounded-xl border-2 font-bold", f.zone === z ? "border-primary bg-primary-soft text-primary" : "border-border")}>
                {z === "inside_city" ? "Inside the city" : "Outside the city"}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1">
          <Label className="font-bold">Notes</Label>
          <Textarea className="rounded-xl text-base" placeholder="e.g. only home after 5pm" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
        </div>
        <div className="flex gap-2 pt-2">
          <Button className="h-12 flex-1 rounded-xl text-base font-bold" onClick={() => save(false)}>Save</Button>
          {showAddOrder && !editing && (
            <Button variant="secondary" className="h-12 flex-1 rounded-xl text-base font-bold" onClick={() => save(true)}>Save & add order</Button>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}

/* ---------------- Customer picker ---------------- */
export function CustomerPicker({ value, onChange, onAddNew }: { value?: string | undefined; onChange: (id: string) => void; onAddNew?: () => void }) {
  const customers = useStore((s) => s.customers);
  const [q, setQ] = useState("");
  const sel = customers.find((c) => c.id === value);
  if (sel)
    return (
      <div className="flex items-center justify-between rounded-xl border-2 border-primary bg-primary-soft p-3">
        <div>
          <div className="font-extrabold">{sel.name}</div>
          <div className="text-xs text-muted-foreground">@{sel.fb || "—"}</div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => onChange("")}>Change</Button>
      </div>
    );
  const list = customers
    .filter((c) => (c.name + " " + c.fb).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground" />
        <Input className="h-12 rounded-xl pl-10 text-base" placeholder="Search name or FB" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="max-h-48 space-y-1 overflow-y-auto">
        {list.map((c) => (
          <button key={c.id} onClick={() => onChange(c.id)} className="w-full rounded-xl bg-muted px-3 py-2.5 text-left font-semibold">
            {c.name} <span className="text-xs text-muted-foreground">@{c.fb}</span>
          </button>
        ))}
      </div>
      {onAddNew && (
        <Button variant="outline" className="h-11 w-full rounded-xl font-bold" onClick={onAddNew}>
          <Plus className="h-4 w-4" /> Add Customer
        </Button>
      )}
    </div>
  );
}

/* ---------------- Add order ---------------- */
export function AddOrderSheet({ open, onOpenChange, batchId, initialCustomer }: { open: boolean; onOpenChange: (o: boolean) => void; batchId: string; initialCustomer?: string | undefined }) {
  const st = useStore();
  const [customerId, setCustomerId] = useState(initialCustomer ?? "");
  const [rows, setRows] = useState<{ code: string; price: string }[]>([{ code: "", price: "" }]);
  const [notes, setNotes] = useState("");
  const [newCust, setNewCust] = useState(false);
  const [lastInit, setLastInit] = useState(initialCustomer);
  if (lastInit !== initialCustomer) { setLastInit(initialCustomer); setCustomerId(initialCustomer ?? ""); }

  const existing = st.orders.find((o) => o.batchId === batchId && o.customerId === customerId);
  const cust = st.customers.find((c) => c.id === customerId);
  const presets = st.settings.presets;

  const claimed = useMemo(() => {
    const m = new Map<string, string>();
    st.orders.filter((o) => o.batchId === batchId && !o.cancelled).forEach((o) => {
      st.items.filter((i) => i.orderId === o.id && i.status === "active").forEach((i) => m.set(i.code.toUpperCase(), o.customerId));
    });
    return m;
  }, [st.orders, st.items, batchId]);

  const valid = rows.filter((r) => r.code.trim() && Number(r.price) > 0);
  const tiers = groupByPrice(valid.map((r) => ({ price: Number(r.price) }) as never));
  const total = valid.reduce((a, r) => a + Number(r.price), 0);

  const setRow = (i: number, patch: Partial<{ code: string; price: string }>) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const lastPrice = (i: number, p: number) => {
    setRow(i, { price: String(p) });
    if (i === rows.length - 1) setRows((rs) => [...rs, { code: "", price: String(p) }]);
  };

  const save = (another: boolean) => {
    if (!customerId) { toast.error("Choose a customer"); return; }
    if (!valid.length) { toast.error("Add at least one item with code and price"); return; }
    const t = now();
    st.set((s) => {
      let orders = s.orders;
      let orderId = existing?.id;
      if (!orderId) {
        orderId = uid();
        orders = [...orders, { id: orderId, customerId, batchId, notes, createdAt: t, cancelled: false, delivered: false }];
      } else {
        orders = orders.map((o) => (o.id === orderId ? { ...o, delivered: false, cancelled: false, notes: notes ? [o.notes, notes].filter(Boolean).join(" · ") : o.notes } : o));
      }
      const items = valid.map((r) => ({ id: uid(), orderId: orderId!, code: r.code.trim().toUpperCase(), price: Number(r.price), status: "active" as const, addedAt: t }));
      return { orders, items: [...s.items, ...items] };
    });
    toast.success(existing ? `Added to ${cust?.name}'s order` : "Order saved");
    setRows([{ code: "", price: "" }]);
    setNotes("");
    setCustomerId("");
    if (!another) onOpenChange(false);
  };

  return (
    <>
      <BottomSheet open={open} onOpenChange={onOpenChange} title="Add order">
        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="font-bold">Customer</Label>
            <CustomerPicker value={customerId} onChange={setCustomerId} onAddNew={() => setNewCust(true)} />
            {existing && cust && (
              <p className="rounded-xl bg-primary-soft p-2 text-sm font-bold text-primary">
                Adding to {cust.name.split(" ")[0]}'s existing order
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="font-bold">Items</Label>
            {rows.map((r, i) => {
              const owner = r.code.trim() && claimed.get(r.code.trim().toUpperCase());
              const dupInForm = r.code.trim() && rows.findIndex((x) => x.code.trim().toUpperCase() === r.code.trim().toUpperCase()) !== i;
              const ownerName = owner && st.customers.find((c) => c.id === owner)?.name;
              return (
                <div key={i} className="space-y-1 rounded-xl bg-muted p-2">
                  <div className="flex gap-2">
                    <Input className="h-11 flex-1 rounded-lg bg-card text-base uppercase" placeholder="Code" value={r.code} onChange={(e) => setRow(i, { code: e.target.value })} />
                    <Input className="h-11 w-24 rounded-lg bg-card text-base" inputMode="numeric" placeholder="₱" value={r.price} onChange={(e) => setRow(i, { price: e.target.value.replace(/\D/g, "") })} />
                    <Button variant="ghost" size="icon" className="h-11" onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((_, j) => j !== i) : [{ code: "", price: "" }]))}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {presets.map((p) => (
                      <button key={p} onClick={() => lastPrice(i, p)}
                        className={cn("rounded-full px-3 py-1.5 text-sm font-bold", Number(r.price) === p ? "bg-primary text-primary-foreground" : "bg-card")}>
                        {peso(p)}
                      </button>
                    ))}
                  </div>
                  {(ownerName || dupInForm) && (
                    <p className="text-xs font-bold text-destructive">
                      ⚠ {ownerName ? `${r.code.toUpperCase()} already claimed by ${ownerName}` : "Same code typed twice"}
                    </p>
                  )}
                </div>
              );
            })}
            <Button variant="outline" className="h-11 w-full rounded-xl font-bold" onClick={() => setRows([...rows, { code: "", price: "" }])}>
              <Plus className="h-4 w-4" /> Add item
            </Button>
          </div>

          {valid.length > 0 && (
            <div className="rounded-xl bg-primary-soft p-3 text-sm">
              {tiers.map(([p, q]) => (
                <div key={p} className="flex justify-between font-semibold"><span>{peso(p)} × {q}</span><span>{peso(p * q)}</span></div>
              ))}
              <div className="mt-1 flex justify-between border-t border-primary/20 pt-1 text-base font-extrabold text-primary">
                <span>{valid.length} items</span><span>{peso(total)}</span>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <Label className="font-bold">Notes (optional)</Label>
            <Input className="h-11 rounded-xl" placeholder="e.g. reserve until Friday" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="flex gap-2">
            <Button className="h-12 flex-1 rounded-xl font-bold" onClick={() => save(false)}>Save Order</Button>
            <Button variant="secondary" className="h-12 flex-1 rounded-xl font-bold" onClick={() => save(true)}>Save & add another</Button>
          </div>
        </div>
      </BottomSheet>
      <CustomerSheet open={newCust} onOpenChange={setNewCust} onSaved={(c) => setCustomerId(c.id)} />
    </>
  );
}

/* ---------------- Record payment ---------------- */
export function PaymentSheet({ open, onOpenChange, customerId: initial, batchId: initialBatch }: { open: boolean; onOpenChange: (o: boolean) => void; customerId?: string | undefined | undefined; batchId?: string | undefined }) {
  const st = useStore();
  const [customerId, setCustomerId] = useState(initial ?? "");
  const [amounts, setAmounts] = useState<Record<string, string>>(initialBatch ? { [initialBatch]: "" } : {});
  const [method, setMethod] = useState<Method>("cash");
  const [note, setNote] = useState("");
  const [k, setK] = useState(`${initial}-${initialBatch}-${open}`);
  if (k !== `${initial}-${initialBatch}-${open}`) {
    setK(`${initial}-${initialBatch}-${open}`);
    setCustomerId(initial ?? "");
    setAmounts(initialBatch ? { [initialBatch]: "" } : {});
  }

  const batches = st.batches
    .filter((b) => st.orders.some((o) => o.batchId === b.id && o.customerId === customerId))
    .map((b) => ({ b, bal: batchBalance(st, customerId, b.id) }));

  const entries = Object.entries(amounts).filter(([, v]) => Number(v) > 0);
  const total = entries.reduce((a, [, v]) => a + Number(v), 0);

  const save = () => {
    if (!customerId) { toast.error("Choose a customer"); return; }
    if (!entries.length) { toast.error("Choose a batch and enter an amount"); return; }
    const t = now();
    st.set((s) => ({
      payments: [...s.payments, ...entries.map(([batchId, v]) => ({ id: uid(), customerId, batchId, amount: Number(v), method, paidAt: t, note }))],
    }));
    toast.success(`Recorded ${peso(total)} (${method === "cash" ? "Cash" : "GCash"})`);
    setAmounts({});
    setNote("");
    onOpenChange(false);
  };

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Record payment">
      <div className="space-y-4">
        <CustomerPicker value={customerId} onChange={(id) => { setCustomerId(id); setAmounts({}); }} />
        {customerId && (
          <div className="space-y-2">
            <Label className="font-bold">Choose batch(es) — split a lump sum if needed</Label>
            {batches.length === 0 && <p className="text-sm text-muted-foreground">No orders for this customer.</p>}
            {batches.map(({ b, bal }) => {
              const on = b.id in amounts;
              const v = amounts[b.id] ?? "";
              return (
                <div key={b.id} className={cn("rounded-xl border-2 p-3", on ? "border-primary bg-primary-soft" : "border-border")}>
                  <button className="flex w-full items-center justify-between text-left" onClick={() => {
                    const n = { ...amounts };
                    if (on) delete n[b.id]; else n[b.id] = bal > 0 ? String(bal) : "";
                    setAmounts(n);
                  }}>
                    <div>
                      <div className="font-bold">{b.name || fmtDate(b.dateOpened)}</div>
                      <div className={cn("text-xs font-semibold", bal > 0 ? "text-destructive" : "text-success")}>Balance {peso(Math.max(0, bal))}</div>
                    </div>
                    <span className="text-sm font-bold text-primary">{on ? "Selected" : "Tap to pick"}</span>
                  </button>
                  {on && (
                    <>
                      <Input className="mt-2 h-12 rounded-xl bg-card text-lg font-bold" inputMode="numeric" placeholder="Amount ₱" value={v}
                        onChange={(e) => setAmounts({ ...amounts, [b.id]: e.target.value.replace(/\D/g, "") })} />
                      {Number(v) > Math.max(0, bal) && (
                        <p className="mt-1 text-xs font-bold text-destructive">⚠ More than the batch balance ({peso(Math.max(0, bal))})</p>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          {(["cash", "gcash"] as Method[]).map((m) => (
            <button key={m} onClick={() => setMethod(m)}
              className={cn("h-12 rounded-xl border-2 font-bold", method === m ? "border-primary bg-primary-soft text-primary" : "border-border")}>
              {m === "cash" ? "Cash" : "GCash"}
            </button>
          ))}
        </div>
        <Input className="h-11 rounded-xl" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button className="h-12 w-full rounded-xl text-base font-bold" onClick={save}>Save payment {total > 0 && peso(total)}</Button>
      </div>
    </BottomSheet>
  );
}

/* ---------------- Invoice ---------------- */
export function InvoiceSheet({ open, onOpenChange, customerId }: { open: boolean; onOpenChange: (o: boolean) => void; customerId?: string | undefined }) {
  const st = useStore();
  if (!customerId) return null;
  const text = invoiceText(st, st.prep, customerId);
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Invoice message">
      <pre className="whitespace-pre-wrap rounded-xl bg-muted p-3 font-sans text-sm">{text}</pre>
      <Button className="mt-3 h-12 w-full rounded-xl text-base font-bold" onClick={async () => ((await copy(text)) ? toast.success("Copied! Paste in Messenger") : toast.error("Couldn't copy"))}>
        <Copy className="h-4 w-4" /> Copy message
      </Button>
    </BottomSheet>
  );
}
