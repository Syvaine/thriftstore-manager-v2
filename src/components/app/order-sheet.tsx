import { useState } from "react";
import { Plus, Undo2, X, FileText, Wallet, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Chip, BottomSheet } from "./ui";
import { AddOrderSheet, PaymentSheet, InvoiceSheet } from "./sheets";
import { useStore, peso, fmtDate, orderInfo, orderItems, now, type Order } from "@/lib/store";

export function OrderSheet({ orderId, onClose }: { orderId?: string | undefined | undefined; onClose: () => void }) {
  const st = useStore();
  const [pay, setPay] = useState(false);
  const [inv, setInv] = useState(false);
  const [addMore, setAddMore] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [price, setPrice] = useState("");
  const o = st.orders.find((x) => x.id === orderId);
  const cu = o && st.customers.find((c) => c.id === o.customerId);
  const items = o ? orderItems(st, o.id) : [];
  const info = o ? orderInfo(st, o) : undefined;

  const setItem = (id: string, patch: object) => st.set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  const setOrder = (patch: Partial<Order>) => o && st.set((s) => ({ orders: s.orders.map((x) => (x.id === o.id ? { ...x, ...patch } : x)) }));

  return (
    <>
      <BottomSheet open={!!o && !pay && !inv && !addMore} onOpenChange={(v) => !v && onClose()} title={cu ? `${cu.name}'s order` : "Order"}>
        {o && info && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {info.cancelled ? <Chip kind="cancelled" /> : (<><Chip kind={info.pay} /><Chip kind={o.delivered ? "delivered" : "pending"} /></>)}
            </div>
            {o.notes && <p className="rounded-xl bg-muted p-2 text-sm">📝 {o.notes}</p>}
            <div className="divide-y rounded-xl border">
              {items.map((i) => (
                <div key={i.id} className="flex items-center gap-2 p-2.5">
                  <div className="flex-1">
                    <div className={i.status === "cancelled" ? "font-bold text-muted-foreground line-through" : "font-bold"}>{i.code}</div>
                    <div className="text-xs text-muted-foreground">
                      Added {fmtDate(i.addedAt)}{i.cancelledAt && i.status === "cancelled" && ` · Cancelled ${fmtDate(i.cancelledAt)}`}
                    </div>
                  </div>
                  {editing === i.id ? (
                    <>
                      <Input autoFocus inputMode="numeric" className="h-9 w-20" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} />
                      <Button size="sm" onClick={() => { setItem(i.id, { price: Number(price) || i.price }); setEditing(undefined); }}>OK</Button>
                    </>
                  ) : (
                    <>
                      <span className="font-extrabold">{peso(i.price)}</span>
                      <Button size="icon" variant="ghost" aria-label="Edit price" onClick={() => { setEditing(i.id); setPrice(String(i.price)); }}><Pencil className="h-4 w-4" /></Button>
                      {i.status === "active" ? (
                        <Button size="icon" variant="ghost" aria-label="Cancel item" onClick={() => { setItem(i.id, { status: "cancelled", cancelledAt: now() }); toast("Item cancelled", { action: { label: "Undo", onClick: () => setItem(i.id, { status: "active", cancelledAt: undefined }) } }); }}><X className="h-4 w-4 text-destructive" /></Button>
                      ) : (
                        <Button size="icon" variant="ghost" aria-label="Undo cancel" onClick={() => setItem(i.id, { status: "active", cancelledAt: undefined })}><Undo2 className="h-4 w-4 text-primary" /></Button>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between rounded-xl bg-primary-soft p-3 font-extrabold">
              <span>Total {peso(info.total)}</span>
              <span className={info.owed > 0 ? "text-destructive" : "text-success"}>{info.owed > 0 ? `Owes ${peso(info.owed)}` : "Fully paid"}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button className="h-12 rounded-xl font-bold" onClick={() => setInv(true)}><FileText className="h-4 w-4" /> Invoice</Button>
              <Button className="h-12 rounded-xl font-bold" onClick={() => setPay(true)}><Wallet className="h-4 w-4" /> Record Payment</Button>
              <Button variant="secondary" className="h-12 rounded-xl font-bold" onClick={() => setAddMore(true)}><Plus className="h-4 w-4" /> Add items</Button>
              {o.cancelled ? (
                <Button variant="outline" className="h-12 rounded-xl font-bold" onClick={() => setOrder({ cancelled: false, cancelledAt: undefined })}><Undo2 className="h-4 w-4" /> Undo cancel</Button>
              ) : (
                <Button variant="outline" className="h-12 rounded-xl font-bold text-destructive" onClick={() => { setOrder({ cancelled: true, cancelledAt: now() }); toast("Order cancelled", { action: { label: "Undo", onClick: () => setOrder({ cancelled: false, cancelledAt: undefined }) } }); }}>Cancel order</Button>
              )}
            </div>
          </div>
        )}
      </BottomSheet>
      {o && <PaymentSheet open={pay} onOpenChange={setPay} customerId={o.customerId} batchId={o.batchId} />}
      {o && <InvoiceSheet open={inv} onOpenChange={setInv} customerId={o.customerId} />}
      {o && <AddOrderSheet open={addMore} onOpenChange={setAddMore} batchId={o.batchId} initialCustomer={o.customerId} />}
    </>
  );
}
