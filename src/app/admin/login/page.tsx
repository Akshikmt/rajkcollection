"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ArrowLeft, ShieldCheck } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError || !data.user) {
        setError(signInError?.message || "Invalid administrator credentials.");
        setLoading(false);
        return;
      }

      if (data.user.app_metadata?.role !== "admin") {
        await supabase.auth.signOut();
        setError(
          "Access denied. This account is not authorized as an administrator."
        );
        setLoading(false);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in right now."
      );
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#FAF7F2] px-4 py-8 text-[#22211E]">
      <div className="mx-auto w-full max-w-6xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#6B665E] transition hover:text-[#9A5337]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Storefront
        </Link>
      </div>

      <main className="mx-auto my-auto w-full max-w-md rounded-2xl border border-[#22211E]/12 bg-white p-7 shadow-[0_14px_38px_rgba(34,24,14,0.08)] sm:p-9">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#C3934B]/40 bg-[#FAF7F2] text-[#9A5337]">
            <Lock className="h-4 w-4" />
          </div>
          <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#9A5337]">
            Raj K Collection · Atelier Portal
          </p>
          <h1 className="font-atelier mt-2 text-3xl font-normal text-[#22211E]">
            Administrator Sign In
          </h1>
          <p className="mt-1.5 text-xs text-[#6B665E]">
            Restricted access for catalog, banner, and storage management.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@rajkcollection.com"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3.5 py-2.5 text-sm text-[#22211E] focus:border-[#9A5337] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#4C4740]"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter administrator password"
              className="w-full rounded-lg border border-[#22211E]/20 bg-[#FAF7F2]/60 px-3.5 py-2.5 text-sm text-[#22211E] focus:border-[#9A5337] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#22211E] py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#FAF7F2] transition hover:bg-[#9A5337] disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {loading ? "Signing in..." : "Sign In to Dashboard"}
          </button>
        </form>
      </main>

      <p className="text-center text-[11px] text-[#8E877E]">
        Protected by Supabase Authentication &amp; Row Level Security
      </p>
    </div>
  );
}
