"use client";

import { useEffect, useState } from "react";
import { useUser, useClerk, UserButton } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import Link from "next/link";

type UsageData = {
  subscription: "free" | "pro" | "cancelled";
  usage: number;
  limit: number;
  remaining: number;
  current_period_end: string | null;
};

export default function AccountClient() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();

  const [data, setData] = useState<UsageData | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    fetch("/api/usage")
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => {});
  }, []);

  const isPro = data?.subscription === "pro";
  const email = user?.primaryEmailAddress?.emailAddress ?? "";

  async function manageBilling() {
    setBusy("billing");
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const json = await res.json();
      if (json.url) window.location.href = json.url;
      else setBusy(null);
    } catch {
      setBusy(null);
    }
  }

  async function deleteAccount() {
    setBusy("delete");
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      if (res.ok) {
        await signOut();
        router.push("/");
      } else {
        const json = await res.json().catch(() => ({}));
        alert(json.error || "Could not delete account. Please contact support.");
        setBusy(null);
      }
    } catch {
      alert("Network error. Please try again.");
      setBusy(null);
    }
  }

  const renewalDate = data?.current_period_end
    ? new Date(data.current_period_end).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-[#e2e8f0]">
      {/* Header */}
      <header className="border-b border-[#1e1e2e] px-6 h-14 flex items-center justify-between sticky top-0 z-40 bg-[#0a0a0f]/95 backdrop-blur-sm">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="Wisp" width={24} height={24} className="select-none" />
          <span className="tracking-tight">Wisp</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-sm text-[#64748b] hover:text-[#e2e8f0] transition-colors">
            ← Dashboard
          </Link>
          <UserButton />
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-6 py-12 space-y-8">
        <h1 className="text-3xl font-extrabold tracking-tight">Account</h1>

        {/* Profile */}
        <section className="bg-[#111118] border border-[#1e1e2e] rounded-2xl p-6">
          <h2 className="text-xs uppercase tracking-wide text-[#64748b] mb-4 font-medium">Profile</h2>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">{user?.fullName || "—"}</div>
              <div className="text-sm text-[#64748b]">{email}</div>
            </div>
            <UserButton />
          </div>
        </section>

        {/* Plan */}
        <section className="bg-[#111118] border border-[#1e1e2e] rounded-2xl p-6">
          <h2 className="text-xs uppercase tracking-wide text-[#64748b] mb-4 font-medium">Plan</h2>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl font-extrabold">{isPro ? "Pro" : "Free"}</span>
              {isPro && (
                <span className="text-xs bg-[#8b5cf6]/10 text-[#8b5cf6] px-2 py-0.5 rounded-full border border-[#8b5cf6]/20 font-semibold">
                  ACTIVE
                </span>
              )}
            </div>
            <span className="text-sm text-[#64748b]">
              {isPro ? "Unlimited analyses" : `${data ? data.remaining : 5} of 5 left today`}
            </span>
          </div>

          {isPro && renewalDate && (
            <p className="text-sm text-[#64748b] mb-4">
              {data?.subscription === "cancelled"
                ? `Access ends on ${renewalDate}`
                : `Renews on ${renewalDate}`}
            </p>
          )}

          {isPro ? (
            <button
              onClick={manageBilling}
              disabled={busy === "billing"}
              className="w-full bg-[#8b5cf6] text-[#0a0a0f] py-2.5 rounded-xl font-bold hover:bg-[#7c3aed] transition-colors disabled:opacity-60"
            >
              {busy === "billing" ? "Opening…" : "Manage billing"}
            </button>
          ) : (
            <Link
              href="/pricing"
              className="block w-full text-center bg-[#8b5cf6] text-[#0a0a0f] py-2.5 rounded-xl font-bold hover:bg-[#7c3aed] transition-colors glow"
            >
              Upgrade to Pro
            </Link>
          )}
        </section>

        {/* Danger zone */}
        <section className="bg-[#111118] border border-red-500/20 rounded-2xl p-6">
          <h2 className="text-xs uppercase tracking-wide text-red-400/80 mb-2 font-medium">Danger zone</h2>
          <p className="text-sm text-[#64748b] mb-4">
            Permanently delete your account, cancel any subscription, and erase all your saved
            history. This cannot be undone.
          </p>

          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="text-sm border border-red-500/30 text-red-400 px-4 py-2 rounded-lg hover:bg-red-500/10 transition-colors"
            >
              Delete account
            </button>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={deleteAccount}
                disabled={busy === "delete"}
                className="text-sm bg-red-500/90 text-white px-4 py-2 rounded-lg hover:bg-red-500 transition-colors disabled:opacity-60"
              >
                {busy === "delete" ? "Deleting…" : "Yes, permanently delete"}
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                disabled={busy === "delete"}
                className="text-sm border border-[#1e1e2e] px-4 py-2 rounded-lg hover:border-[#475569] transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </section>

        <button
          onClick={() => signOut(() => router.push("/"))}
          className="text-sm text-[#64748b] hover:text-[#e2e8f0] transition-colors"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
