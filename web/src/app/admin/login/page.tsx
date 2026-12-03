"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { Button } from "@/components/ui/button";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (!url || !key) return setError("Supabase is not configured for this deployment.");
    setBusy(true);
    setError(null);
    const supabase = createBrowserClient(url, key);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) return setError("Email or password is incorrect.");
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="page max-w-md py-24">
      <h1 className="text-4xl">Researcher sign-in</h1>
      <p className="mt-3 text-ink-soft">Restricted to the research team.</p>
      <form onSubmit={signIn} className="mt-10 space-y-5">
        <label className="block text-sm">
          Email
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 h-11 w-full border border-rule bg-card px-3 text-base" />
        </label>
        <label className="block text-sm">
          Password
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 h-11 w-full border border-rule bg-card px-3 text-base" />
        </label>
        {error && <p role="alert" className="text-sm text-burgundy-light">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </form>
    </div>
  );
}
