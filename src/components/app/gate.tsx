import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useStore } from "@/lib/store";
import { hydrateStore } from "@/lib/store";
import { supabase } from "@/integration/client";
import { BottomNav } from "./ui";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AppGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] =
    useState<
      Awaited<ReturnType<typeof supabase.auth.getSession>>["data"]["session"]
    >(null);
  const [unlocked, setUnlocked] = useState(false);
  const pin = useStore((s) => s.settings.pin);
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      const alreadyUnlocked = sessionStorage.getItem("thrift-unlocked") === "1";
      setUnlocked(alreadyUnlocked);
      if (data.session && alreadyUnlocked) void hydrateStore();
      setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        if (!nextSession) {
          sessionStorage.removeItem("thrift-unlocked");
          setUnlocked(false);
        }
      },
    );
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (!ready) return <div className="min-h-screen bg-background" />;
  if (!session) return <AuthScreen />;
  if (!unlocked)
    return (
      <PinScreen
        pin={pin}
        onOk={() => {
          sessionStorage.setItem("thrift-unlocked", "1");
          setUnlocked(true);
        }}
      />
    );
  const printing = path.startsWith("/waybill");
  return (
    <div className={cn("min-h-screen bg-background", !printing && "pb-24")}>
      {children}
      {!printing && <BottomNav />}
    </div>
  );
}

function AuthScreen() {
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const result =
      mode === "signIn"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (result.error) {
      setError(result.error.message);
    } else if (mode === "signUp" && !result.data.session) {
      setError(
        "Account created. Check your email to confirm it, then sign in.",
      );
      setMode("signIn");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-header px-6 text-primary-foreground">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <div className="text-center">
          <Lock className="mx-auto h-10 w-10" />
          <h1 className="mt-3 text-2xl font-extrabold">Thrift Manager</h1>
          <p className="text-sm opacity-80">
            {mode === "signIn"
              ? "Sign in to continue"
              : "Create your store account"}
          </p>
        </div>
        <Input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="h-12 rounded-xl bg-background text-foreground"
        />
        <Input
          type="password"
          required
          minLength={6}
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="h-12 rounded-xl bg-background text-foreground"
        />
        {error && <p className="text-sm text-red-200">{error}</p>}
        <Button
          type="submit"
          disabled={loading}
          className="h-12 w-full rounded-xl font-bold"
        >
          {loading
            ? "Please wait..."
            : mode === "signIn"
              ? "Sign in"
              : "Create account"}
        </Button>
        <button
          type="button"
          onClick={() => {
            setMode(mode === "signIn" ? "signUp" : "signIn");
            setError("");
          }}
          className="w-full text-sm underline opacity-90"
        >
          {mode === "signIn"
            ? "Create a new account"
            : "I already have an account"}
        </button>
      </form>
    </div>
  );
}

function PinScreen({ pin, onOk }: { pin: string; onOk: () => void }) {
  const [v, setV] = useState("");
  const [err, setErr] = useState(false);
  const press = (d: string) => {
    const n = (v + d).slice(0, pin.length);
    setV(n);
    setErr(false);
    if (n.length === pin.length) {
      if (n === pin) {
        void hydrateStore();
        onOk();
      } else {
        setErr(true);
        setTimeout(() => setV(""), 300);
      }
    }
  };
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-header px-6 text-primary-foreground">
      <Lock className="h-10 w-10" />
      <h1 className="mt-3 text-2xl font-extrabold">Thrift Manager</h1>
      <p className="text-sm opacity-80">
        Enter your PIN {pin === "1234" && "(default 1234)"}
      </p>
      <div className="my-6 flex gap-3">
        {Array.from({ length: pin.length }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-4 w-4 rounded-full border-2 border-primary-foreground",
              i < v.length && "bg-primary-foreground",
              err && "border-destructive bg-destructive",
            )}
          />
        ))}
      </div>
      <div className="grid w-full max-w-xs grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map(
          (d, i) =>
            d === "" ? (
              <span key={i} />
            ) : (
              <button
                key={i}
                onClick={() => (d === "⌫" ? setV(v.slice(0, -1)) : press(d))}
                className="h-16 rounded-2xl bg-primary-foreground/15 text-2xl font-bold active:bg-primary-foreground/30"
              >
                {d}
              </button>
            ),
        )}
      </div>
    </div>
  );
}
