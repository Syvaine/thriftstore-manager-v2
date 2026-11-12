import { create } from "zustand";
import { persist } from "zustand/middleware";
import { supabase } from "@/integration/client";

export type Zone = "inside_city" | "outside_city";
export type Method = "cash" | "gcash";

export interface Customer {
  id: string;
  name: string;
  fb: string;
  contact: string;
  receiver: string;
  address: string;
  zone: Zone;
  notes: string;
  createdAt: string;
}
export interface Batch {
  id: string;
  name: string;
  dateOpened: string;
  dateClosed?: string | undefined | undefined;
  bundleCost: number;
  status: "open" | "closed";
}
export interface Order {
  id: string;
  customerId: string;
  batchId: string;
  notes: string;
  createdAt: string;
  cancelled: boolean;
  cancelledAt?: string | undefined | undefined;
  delivered: boolean;
  deliveredAt?: string | undefined | undefined;
}
export interface Item {
  id: string;
  orderId: string;
  code: string;
  price: number;
  status: "active" | "cancelled";
  addedAt: string;
  cancelledAt?: string | undefined | undefined;
}
export interface Payment {
  id: string;
  customerId: string;
  batchId: string;
  amount: number;
  method: Method;
  paidAt: string;
  note: string;
}
export interface FeeRecord {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  paid: boolean;
}
export interface RunPrep {
  fee?: number | undefined | undefined;
  waived: boolean;
  confirmed: boolean;
  feePaid?: boolean | undefined;
}
export interface Settings {
  feeInside: number;
  feeOutside: number;
  gcash: string;
  paymentText: string;
  deliveryDate: string;
  presets: number[];
  pin: string;
}

export const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();
const daysAgo = (d: number) =>
  new Date(Date.now() - d * 86400000).toISOString();

interface State {
  customers: Customer[];
  batches: Batch[];
  orders: Order[];
  items: Item[];
  payments: Payment[];
  fees: FeeRecord[];
  prep: Record<string, RunPrep>;
  settings: Settings;
  set: (fn: (s: State) => Partial<State>) => void;
}

function sample() {
  const c = (
    name: string,
    fb: string,
    zone: Zone,
    address: string,
    extra: Partial<Customer> = {},
  ): Customer => ({
    id: uid(),
    name,
    fb,
    contact:
      "0917 " +
      Math.floor(100 + Math.random() * 900) +
      " " +
      Math.floor(1000 + Math.random() * 9000),
    receiver: "",
    address,
    zone,
    notes: "",
    createdAt: daysAgo(30),
    ...extra,
  });
  const customers = [
    c(
      "Ana Reyes",
      "ana.reyes",
      "inside_city",
      "Near Jollibee Rizal St, green gate",
      { notes: "Only home after 5pm" },
    ),
    c(
      "Bea Santos",
      "beasantos22",
      "outside_city",
      "Brgy. Maligaya, blue house beside chapel",
    ),
    c(
      "Carla Mendoza",
      "carlam",
      "inside_city",
      "Behind public market, yellow house",
    ),
    c(
      "Dina Cruz",
      "dinacruz.ph",
      "inside_city",
      "Purok 3, white house with mango tree",
      { receiver: "Mama Lita" },
    ),
    c("Ella Bautista", "ellab", "outside_city", "Sitio Riverside, pink house"),
  ];
  const b1: Batch = {
    id: uid(),
    name: "Bale #12 – Korean tops",
    dateOpened: daysAgo(10),
    dateClosed: daysAgo(3),
    bundleCost: 3500,
    status: "closed",
  };
  const b2: Batch = {
    id: uid(),
    name: "Bale #13 – Denim mix",
    dateOpened: daysAgo(2),
    bundleCost: 4200,
    status: "open",
  };
  const orders: Order[] = [];
  const items: Item[] = [];
  const payments: Payment[] = [];
  const mk = (
    cu: Customer,
    b: Batch,
    list: [string, number][],
    delivered: boolean,
    cancelledIdx: number[] = [],
  ) => {
    const o: Order = {
      id: uid(),
      customerId: cu.id,
      batchId: b.id,
      notes: "",
      createdAt: b.dateOpened,
      cancelled: false,
      delivered,
      deliveredAt: delivered ? daysAgo(2) : undefined,
    };
    orders.push(o);
    list.forEach(([code, price], i) =>
      items.push({
        id: uid(),
        orderId: o.id,
        code,
        price,
        addedAt: b.dateOpened,
        status: cancelledIdx.includes(i) ? "cancelled" : "active",
        cancelledAt: cancelledIdx.includes(i) ? daysAgo(5) : undefined,
      }),
    );
    return o;
  };
  mk(
    customers[0]!,
    b1,
    [
      ["A12", 35],
      ["A15", 35],
      ["B3", 20],
    ],
    true,
  );
  payments.push({
    id: uid(),
    customerId: customers[0]!.id,
    batchId: b1.id,
    amount: 90,
    method: "gcash",
    paidAt: daysAgo(2),
    note: "",
  });
  mk(
    customers[1]!,
    b1,
    [
      ["A20", 50],
      ["A21", 35],
      ["C4", 20],
      ["C5", 20],
    ],
    true,
    [3],
  );
  payments.push({
    id: uid(),
    customerId: customers[1]!.id,
    batchId: b1.id,
    amount: 55,
    method: "cash",
    paidAt: daysAgo(2),
    note: "",
  });
  mk(
    customers[2]!,
    b1,
    [
      ["B10", 35],
      ["B11", 35],
    ],
    true,
  );
  payments.push({
    id: uid(),
    customerId: customers[2]!.id,
    batchId: b1.id,
    amount: 70,
    method: "cash",
    paidAt: daysAgo(2),
    note: "",
  });
  mk(
    customers[0]!,
    b2,
    [
      ["D1", 35],
      ["D2", 35],
      ["D3", 35],
      ["D7", 20],
      ["D8", 20],
    ],
    false,
  );
  mk(
    customers[3]!,
    b2,
    [
      ["D4", 50],
      ["D5", 20],
    ],
    false,
  );
  mk(
    customers[4]!,
    b2,
    [
      ["D9", 35],
      ["D10", 35],
      ["D11", 20],
    ],
    false,
  );
  return { customers, batches: [b1, b2], orders, items, payments };
}

const emptyState = () => ({
  customers: [] as Customer[],
  batches: [] as Batch[],
  orders: [] as Order[],
  items: [] as Item[],
  payments: [] as Payment[],
  fees: [] as FeeRecord[],
  prep: {} as Record<string, RunPrep>,
  settings: {
    feeInside: 20,
    feeOutside: 40,
    gcash: "",
    paymentText: "COD on delivery",
    deliveryDate: "",
    presets: [20, 35, 50, 100],
    pin: "1234",
  },
});

let hydrated = false;
let syncTimer: ReturnType<typeof setTimeout> | undefined;

async function syncNormalizedState(state: State) {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    console.error("[Supabase] Failed to identify the current user:", userError);
    return;
  }
  const ownerId = userData.user.id;
  const tables = [
    "customers",
    "batches",
    "orders",
    "items",
    "payments",
    "fees",
    "prep",
    "settings",
  ] as const;
  const deletes = await Promise.all(
    tables.map((table) =>
      supabase.from(table).delete().eq("owner_id", ownerId),
    ),
  );
  const deleteError = deletes.find((result) => result.error)?.error;
  if (deleteError) {
    console.error(
      "[Supabase] Failed to clear old state before saving:",
      deleteError,
    );
    return;
  }

  const writes = [
    ...(state.customers.length
      ? [
          supabase.from("customers").insert(
            state.customers.map((row) => ({
              id: row.id,
              owner_id: ownerId,
              name: row.name,
              fb: row.fb,
              contact: row.contact,
              receiver: row.receiver,
              address: row.address,
              zone: row.zone,
              notes: row.notes,
              created_at: row.createdAt,
            })),
          ),
        ]
      : []),
    ...(state.batches.length
      ? [
          supabase.from("batches").insert(
            state.batches.map((row) => ({
              id: row.id,
              owner_id: ownerId,
              name: row.name,
              date_opened: row.dateOpened,
              date_closed: row.dateClosed ?? null,
              bundle_cost: row.bundleCost,
              status: row.status,
            })),
          ),
        ]
      : []),
    ...(state.orders.length
      ? [
          supabase.from("orders").insert(
            state.orders.map((row) => ({
              id: row.id,
              owner_id: ownerId,
              customer_id: row.customerId,
              batch_id: row.batchId,
              notes: row.notes,
              created_at: row.createdAt,
              cancelled: row.cancelled,
              cancelled_at: row.cancelledAt ?? null,
              delivered: row.delivered,
              delivered_at: row.deliveredAt ?? null,
            })),
          ),
        ]
      : []),
    ...(state.items.length
      ? [
          supabase.from("items").insert(
            state.items.map((row) => ({
              id: row.id,
              owner_id: ownerId,
              order_id: row.orderId,
              code: row.code,
              price: row.price,
              status: row.status,
              added_at: row.addedAt,
              cancelled_at: row.cancelledAt ?? null,
            })),
          ),
        ]
      : []),
    ...(state.payments.length
      ? [
          supabase.from("payments").insert(
            state.payments.map((row) => ({
              id: row.id,
              owner_id: ownerId,
              customer_id: row.customerId,
              batch_id: row.batchId,
              amount: row.amount,
              method: row.method,
              paid_at: row.paidAt,
              note: row.note,
            })),
          ),
        ]
      : []),
    ...(state.fees.length
      ? [
          supabase.from("fees").insert(
            state.fees.map((row) => ({
              id: row.id,
              owner_id: ownerId,
              customer_id: row.customerId,
              amount: row.amount,
              date: row.date,
              paid: row.paid,
            })),
          ),
        ]
      : []),
    ...(Object.keys(state.prep).length
      ? [
          supabase.from("prep").insert(
            Object.entries(state.prep).map(([customerId, data]) => ({
              owner_id: ownerId,
              customer_id: customerId,
              data: JSON.parse(
                JSON.stringify(data),
              ) as import("@/integration/types").Json,
            })),
          ),
        ]
      : []),
    supabase.from("settings").insert({
      owner_id: ownerId,
      fee_inside: state.settings.feeInside,
      fee_outside: state.settings.feeOutside,
      gcash: state.settings.gcash,
      payment_text: state.settings.paymentText,
      delivery_date: state.settings.deliveryDate,
      presets: state.settings.presets,
      pin: state.settings.pin,
    }),
  ];
  const writeResults = await Promise.all(writes);
  const writeError = writeResults.find((result) => result.error)?.error;
  if (writeError)
    console.error(
      "[Supabase] Failed to save normalized app state:",
      writeError,
    );
}

function scheduleSupabaseSync(state: State) {
  if (!hydrated) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    await syncNormalizedState(state);
  }, 250);
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      ...sample(),
      fees: [],
      prep: {},
      settings: emptyState().settings,
      set: (fn) =>
        set((s) => {
          const next = fn(s);
          const updated = { ...s, ...next };
          scheduleSupabaseSync(updated);
          return next;
        }),
    }),
    {
      name: "thrift-manager-v1",
      partialize: ({ set: _s, ...rest }) => rest as State,
    },
  ),
);

export async function hydrateStore() {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    console.error("[Supabase] Failed to identify the current user:", userError);
    return;
  }
  const ownerId = userData.user.id;
  const [customers, batches, orders, items, payments, fees, prep, settings] =
    await Promise.all([
      supabase.from("customers").select("*").eq("owner_id", ownerId),
      supabase.from("batches").select("*").eq("owner_id", ownerId),
      supabase.from("orders").select("*").eq("owner_id", ownerId),
      supabase.from("items").select("*").eq("owner_id", ownerId),
      supabase.from("payments").select("*").eq("owner_id", ownerId),
      supabase.from("fees").select("*").eq("owner_id", ownerId),
      supabase.from("prep").select("*").eq("owner_id", ownerId),
      supabase
        .from("settings")
        .select("*")
        .eq("owner_id", ownerId)
        .maybeSingle(),
    ]);
  const queryError = [
    customers,
    batches,
    orders,
    items,
    payments,
    fees,
    prep,
    settings,
  ].find((result) => result.error)?.error;
  if (queryError) {
    console.error(
      "[Supabase] Failed to load normalized app state:",
      queryError,
    );
    return;
  }
  const customerRows = customers.data ?? [];
  const batchRows = batches.data ?? [];
  const orderRows = orders.data ?? [];
  const itemRows = items.data ?? [];
  const paymentRows = payments.data ?? [];
  const feeRows = fees.data ?? [];
  const prepRows = prep.data ?? [];
  const loaded = emptyState();
  loaded.customers = customerRows.map((row) => ({
    id: row.id,
    name: row.name,
    fb: row.fb,
    contact: row.contact,
    receiver: row.receiver,
    address: row.address,
    zone: row.zone as Zone,
    notes: row.notes,
    createdAt: row.created_at,
  }));
  loaded.batches = batchRows.map((row) => ({
    id: row.id,
    name: row.name,
    dateOpened: row.date_opened,
    dateClosed: row.date_closed ?? undefined,
    bundleCost: Number(row.bundle_cost),
    status: row.status as Batch["status"],
  }));
  loaded.orders = orderRows.map((row) => ({
    id: row.id,
    customerId: row.customer_id,
    batchId: row.batch_id,
    notes: row.notes,
    createdAt: row.created_at,
    cancelled: row.cancelled,
    cancelledAt: row.cancelled_at ?? undefined,
    delivered: row.delivered,
    deliveredAt: row.delivered_at ?? undefined,
  }));
  loaded.items = itemRows.map((row) => ({
    id: row.id,
    orderId: row.order_id,
    code: row.code,
    price: Number(row.price),
    status: row.status as Item["status"],
    addedAt: row.added_at,
    cancelledAt: row.cancelled_at ?? undefined,
  }));
  loaded.payments = paymentRows.map((row) => ({
    id: row.id,
    customerId: row.customer_id,
    batchId: row.batch_id,
    amount: Number(row.amount),
    method: row.method as Method,
    paidAt: row.paid_at,
    note: row.note,
  }));
  loaded.fees = feeRows.map((row) => ({
    id: row.id,
    customerId: row.customer_id,
    amount: Number(row.amount),
    date: row.date,
    paid: row.paid,
  }));
  loaded.prep = Object.fromEntries(
    prepRows.map((row) => [row.customer_id, row.data as unknown as RunPrep]),
  );
  if (settings.data) {
    loaded.settings = {
      feeInside: Number(settings.data.fee_inside),
      feeOutside: Number(settings.data.fee_outside),
      gcash: settings.data.gcash,
      paymentText: settings.data.payment_text,
      deliveryDate: settings.data.delivery_date,
      presets: settings.data.presets as number[],
      pin: settings.data.pin,
    };
  }
  useStore.setState(loaded);
  hydrated = true;
}

/* ---------- derived helpers (pure) ---------- */
type Data = Pick<
  State,
  | "customers"
  | "batches"
  | "orders"
  | "items"
  | "payments"
  | "fees"
  | "settings"
>;

export const peso = (n: number) => "₱" + Math.round(n).toLocaleString("en-PH");
export const fmtDate = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

export const orderItems = (d: Data, orderId: string) =>
  d.items.filter((i) => i.orderId === orderId);
export const activeItems = (d: Data, orderId: string) => {
  const o = d.orders.find((x) => x.id === orderId);
  if (o?.cancelled) return [];
  return orderItems(d, orderId).filter((i) => i.status === "active");
};
export const orderTotal = (d: Data, orderId: string) =>
  activeItems(d, orderId).reduce((a, i) => a + i.price, 0);
export const paidFor = (d: Data, customerId: string, batchId: string) =>
  d.payments
    .filter((p) => p.customerId === customerId && p.batchId === batchId)
    .reduce((a, p) => a + p.amount, 0);
export const batchBalance = (d: Data, customerId: string, batchId: string) => {
  const o = d.orders.find(
    (x) => x.customerId === customerId && x.batchId === batchId,
  );
  const total = o ? orderTotal(d, o.id) : 0;
  return total - paidFor(d, customerId, batchId);
};
export const customerUtang = (d: Data, customerId: string) =>
  d.batches.reduce(
    (a, b) => a + Math.max(0, batchBalance(d, customerId, b.id)),
    0,
  );

export type PayStatus = "paid" | "partial" | "unpaid";
export function orderInfo(d: Data, o: Order) {
  const total = orderTotal(d, o.id);
  const paid = paidFor(d, o.customerId, o.batchId);
  const owed = Math.max(0, total - paid);
  const all = orderItems(d, o.id);
  const cancelled =
    o.cancelled ||
    (all.length > 0 && all.every((i) => i.status === "cancelled"));
  const pay: PayStatus = owed <= 0 ? "paid" : paid > 0 ? "partial" : "unpaid";
  const status: "done" | "unpaid" | "cancelled" | "pending" = cancelled
    ? "cancelled"
    : owed > 0
      ? "unpaid"
      : o.delivered
        ? "done"
        : "pending";
  return {
    total,
    paid,
    owed,
    pay,
    cancelled,
    status,
    count: activeItems(d, o.id).length,
  };
}

export function batchStats(d: Data, b: Batch) {
  const orders = d.orders.filter((o) => o.batchId === b.id);
  let possible = 0,
    collected = 0,
    unpaid = 0,
    cancelled = 0,
    done = 0;
  for (const o of orders) {
    const i = orderInfo(d, o);
    possible += i.total;
    if (i.status === "unpaid") unpaid++;
    if (i.status === "cancelled") cancelled++;
    if (i.status === "done") done++;
  }
  collected = d.payments
    .filter((p) => p.batchId === b.id)
    .reduce((a, p) => a + p.amount, 0);
  return {
    possible,
    collected,
    outstanding: Math.max(0, possible - collected),
    expected: possible - b.bundleCost,
    actual: collected - b.bundleCost,
    orders: orders.length,
    unpaid,
    cancelled,
    done,
  };
}

export const zoneFee = (s: Settings, z: Zone) =>
  z === "inside_city" ? s.feeInside : s.feeOutside;
export const zoneLabel = (z: Zone) =>
  z === "inside_city" ? "Inside city" : "Outside city";

export function groupByPrice(items: Item[]) {
  const m = new Map<number, number>();
  items.forEach((i) => m.set(i.price, (m.get(i.price) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[0] - a[0]);
}

/** Pending delivery data for a customer: undelivered active items + outstanding from delivered orders. */
export function customerDelivery(
  d: Data,
  prep: Record<string, RunPrep>,
  customerId: string,
) {
  const cu = d.customers.find((c) => c.id === customerId)!;
  const pendingOrders = d.orders.filter(
    (o) =>
      o.customerId === customerId && !o.delivered && orderInfo(d, o).total > 0,
  );
  const newItems = pendingOrders.flatMap((o) => activeItems(d, o.id));
  // payments made against pending orders reduce "new items"
  const newTotal = pendingOrders.reduce((a, o) => a + orderInfo(d, o).owed, 0);
  const outstanding = d.orders
    .filter((o) => o.customerId === customerId && o.delivered)
    .map((o) => ({
      batch: d.batches.find((b) => b.id === o.batchId)!,
      owed: orderInfo(d, o).owed,
    }))
    .filter((x) => x.owed > 0);
  const outTotal = outstanding.reduce((a, x) => a + x.owed, 0);
  const p = prep[customerId] ?? { waived: false, confirmed: false };
  const fee = p.waived ? 0 : (p.fee ?? zoneFee(d.settings, cu.zone));
  return {
    cu,
    pendingOrders,
    newItems,
    newTotal,
    outstanding,
    outTotal,
    fee,
    prep: p,
    toCollect: newTotal + outTotal + fee,
  };
}

export function invoiceText(
  d: Data,
  prep: Record<string, RunPrep>,
  customerId: string,
) {
  const x = customerDelivery(d, prep, customerId);
  const first = x.cu.name.split(" ")[0];
  const L: string[] = [`Hi ${first}! Here are your items for delivery:`, ""];
  if (x.newItems.length) {
    L.push("NEW ITEMS");
    groupByPrice(x.newItems).forEach(([p, q]) =>
      L.push(`• ${peso(p)} x ${q} = ${peso(p * q)}`),
    );
    const gross = x.newItems.reduce((a, i) => a + i.price, 0);
    if (gross !== x.newTotal)
      L.push(`• Less payments: -${peso(gross - x.newTotal)}`);
    L.push(`NEW ITEMS TOTAL: ${peso(x.newTotal)}`, "");
  }
  if (x.outTotal > 0) {
    L.push("OUTSTANDING BALANCE (unpaid)");
    x.outstanding.forEach((o) =>
      L.push(
        `• ${o.batch.name || fmtDate(o.batch.dateOpened)}: ${peso(o.owed)}`,
      ),
    );
    L.push(`OUTSTANDING TOTAL: ${peso(x.outTotal)}`, "");
  }
  if (x.fee > 0) L.push(`DELIVERY FEE: ${peso(x.fee)}`, "");
  L.push(
    "──────────────",
    `TOTAL TO PAY: ${peso(x.toCollect)}`,
    "",
    "Payment options:",
  );
  if (d.settings.gcash) L.push(`• GCash: ${d.settings.gcash}`);
  d.settings.paymentText
    .split("\n")
    .filter(Boolean)
    .forEach((t) => L.push(`• ${t}`));
  L.push(
    "",
    `Delivery date: ${d.settings.deliveryDate || "to be announced"}`,
    "Please confirm if you agree to this delivery. Thank you!",
  );
  return L.join("\n");
}

export function utangReminder(d: Data, customerId: string) {
  const cu = d.customers.find((c) => c.id === customerId)!;
  const rows = d.batches
    .map((b) => ({ b, bal: batchBalance(d, customerId, b.id) }))
    .filter((r) => r.bal > 0);
  const L = [
    `Hi ${cu.name.split(" ")[0]}! Friendly reminder of your remaining balance:`,
    "",
  ];
  rows.forEach((r) =>
    L.push(`• ${r.b.name || fmtDate(r.b.dateOpened)}: ${peso(r.bal)}`),
  );
  L.push("", `TOTAL: ${peso(customerUtang(d, customerId))}`, "");
  if (d.settings.gcash) L.push(`GCash: ${d.settings.gcash}`);
  L.push("Thank you so much! 💚");
  return L.join("\n");
}

export const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};
export { now };
