import { Link, useRouterState } from "@tanstack/react-router";
import { Package, Users, Truck, Wallet, BarChart3, Settings as Cog } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

type ChipKind = "paid" | "unpaid" | "partial" | "pending" | "delivered" | "cancelled" | "open" | "closed";
const chipStyle: Record<ChipKind, string> = {
  paid: "bg-success/15 text-success",
  unpaid: "bg-destructive/12 text-destructive",
  partial: "bg-warning/20 text-foreground",
  pending: "bg-warning/20 text-foreground",
  delivered: "bg-info/12 text-info",
  cancelled: "bg-neutral/20 text-muted-foreground line-through",
  open: "bg-primary-soft text-primary",
  closed: "bg-muted text-muted-foreground",
};
const chipLabel: Record<ChipKind, string> = {
  paid: "Paid", unpaid: "Unpaid", partial: "Partial", pending: "To Deliver",
  delivered: "Delivered", cancelled: "Cancelled", open: "Open", closed: "Closed",
};
export function Chip({ kind, label }: { kind: ChipKind; label?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold", chipStyle[kind])}>
      {label ?? chipLabel[kind]}
    </span>
  );
}

export function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" | "teal" }) {
  return (
    <div className="rounded-2xl bg-card p-3 shadow-soft">
      <div className="text-xs font-semibold text-muted-foreground">{label}</div>
      <div
        className={cn(
          "mt-0.5 text-lg font-extrabold tabular-nums",
          tone === "good" && "text-success",
          tone === "bad" && "text-destructive",
          tone === "teal" && "text-primary",
        )}
      >
        {value}
      </div>
    </div>
  );
}

export function Card({ children, className, onClick }: { children: ReactNode; className?: string | undefined; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={cn("rounded-2xl bg-card p-4 shadow-soft", onClick && "cursor-pointer active:scale-[0.99] transition", className)}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, back, right }: { title: string; back?: ReactNode; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 bg-header px-4 pb-4 pt-5 text-primary-foreground">
      <div className="mx-auto flex max-w-md items-center gap-2">
        {back}
        <h1 className="flex-1 truncate text-xl font-extrabold">{title}</h1>
        {right}
        <Link to="/settings" aria-label="Settings" className="rounded-full p-2 hover:bg-primary-foreground/15">
          <Cog className="h-5 w-5" />
        </Link>
      </div>
    </header>
  );
}

export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="flex gap-1 rounded-2xl bg-card p-1 shadow-soft">
      {options.map(([v, l]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={cn(
            "flex-1 rounded-xl px-2 py-2 text-sm font-bold transition",
            value === v ? "bg-primary text-primary-foreground" : "text-muted-foreground",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function BottomSheet({ open, onOpenChange, title, children }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; children: ReactNode }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[92vh] max-w-md overflow-y-auto rounded-t-3xl pb-8">
        <SheetHeader className="px-0">
          <SheetTitle className="text-lg font-extrabold">{title}</SheetTitle>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  );
}

const tabs = [
  { to: "/", label: "Batches", icon: Package },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/delivery", label: "Delivery", icon: Truck },
  { to: "/payments", label: "Payments", icon: Wallet },
  { to: "/dashboard", label: "Dashboard", icon: BarChart3 },
] as const;

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-safe print:hidden">
      <div className="mx-auto flex max-w-md">
        {tabs.map((t) => {
          const active = t.to === "/" ? path === "/" || path.startsWith("/batches") : path.startsWith(t.to);
          const Icon = t.icon;
          return (
            <Link
              key={t.to}
              to={t.to}
              className={cn("flex flex-1 flex-col items-center gap-0.5 pt-2 text-[11px] font-bold", active ? "text-primary" : "text-muted-foreground")}
            >
              <span className={cn("rounded-full px-4 py-1", active && "bg-primary-soft")}>
                <Icon className="h-5 w-5" />
              </span>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>;
}
