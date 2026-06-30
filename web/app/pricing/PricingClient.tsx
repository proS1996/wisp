"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";

export default function PricingClient() {
  const [annual, setAnnual] = useState(true);
  const [loading, setLoading] = useState<string | null>(null);
  const { isSignedIn } = useUser();
  const router = useRouter();

  async function handleUpgrade(plan: "monthly" | "annual") {
    if (!isSignedIn) {
      router.push("/sign-up");
      return;
    }
    setLoading(plan);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priceId: plan === "annual"
            ? process.env.NEXT_PUBLIC_STRIPE_PRO_ANNUAL_PRICE_ID
            : process.env.NEXT_PUBLIC_STRIPE_PRO_MONTHLY_PRICE_ID,
          plan,
        }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-[#e2e8f0]">
      {/* Nav */}
      <nav className="border-b border-[#1e1e2e] py-4 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-xl tracking-tight">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.svg" alt="Wisp" width={28} height={28} className="select-none" />
            <span>Wisp</span>
          </Link>
          <Link href="/dashboard" className="text-sm text-[#64748b] hover:text-[#e2e8f0]">Dashboard →</Link>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-24">
        <h1 className="text-4xl font-extrabold text-center mb-4">Simple, transparent pricing</h1>
        <p className="text-center text-[#64748b] mb-10 text-lg">Start free. Upgrade when you&apos;re ready to level up.</p>

        {/* Toggle */}
        <div className="flex items-center justify-center gap-4 mb-14">
          <span className={`text-sm ${!annual ? "text-[#e2e8f0]" : "text-[#64748b]"}`}>Monthly</span>
          <button
            onClick={() => setAnnual(!annual)}
            className={`relative w-14 h-7 rounded-full transition-colors ${annual ? "bg-[#8b5cf6]" : "bg-[#1e1e2e]"}`}
          >
            <div className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${annual ? "left-8" : "left-1"}`} />
          </button>
          <span className={`text-sm ${annual ? "text-[#e2e8f0]" : "text-[#64748b]"}`}>
            Annual <span className="text-[#8b5cf6] text-xs font-semibold ml-1">Save 27%</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
          {/* Free */}
          <div className="bg-[#111118] border border-[#1e1e2e] rounded-2xl p-8">
            <div className="text-sm text-[#64748b] mb-2">FREE FOREVER</div>
            <div className="text-4xl font-extrabold mb-1">$0</div>
            <div className="text-[#64748b] text-sm mb-8">No credit card needed</div>
            <ul className="space-y-3 mb-8 text-sm">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-3 text-[#94a3b8]">
                  <span className="text-[#8b5cf6] shrink-0">✓</span>{f}
                </li>
              ))}
              {FREE_NOT.map((f) => (
                <li key={f} className="flex items-center gap-3 text-[#475569]">
                  <span className="shrink-0">✗</span>{f}
                </li>
              ))}
            </ul>
            <Link
              href="/sign-up"
              className="block w-full text-center border border-[#1e1e2e] py-3 rounded-xl font-semibold hover:border-[#8b5cf6]/40 transition-colors"
            >
              Get started free
            </Link>
          </div>

          {/* Pro */}
          <div className="bg-[#0a0a0f] border-2 border-[#8b5cf6]/40 rounded-2xl p-8 relative">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#8b5cf6] text-[#0a0a0f] text-xs font-bold px-4 py-1.5 rounded-full">
              MOST POPULAR
            </div>
            <div className="text-sm text-[#8b5cf6] mb-2">PRO</div>
            <div className="text-4xl font-extrabold mb-1">
              {annual ? "$6.58" : "$9"}
              <span className="text-lg font-normal text-[#64748b]">/mo</span>
            </div>
            <div className="text-[#64748b] text-sm mb-8">
              {annual ? "Billed as $79/year — save $29" : "Billed monthly, cancel anytime"}
            </div>
            <ul className="space-y-3 mb-8 text-sm">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-3 text-[#94a3b8]">
                  <span className="text-[#8b5cf6] shrink-0">✓</span>{f}
                </li>
              ))}
            </ul>
            <button
              onClick={() => handleUpgrade(annual ? "annual" : "monthly")}
              disabled={loading !== null}
              className="w-full bg-[#8b5cf6] text-[#0a0a0f] py-3 rounded-xl font-bold hover:bg-[#7c3aed] transition-colors glow disabled:opacity-60"
            >
              {loading ? "Redirecting..." : `Upgrade to Pro ${annual ? "— $79/yr" : "— $9/mo"}`}
            </button>
            <p className="text-xs text-center text-[#475569] mt-3">Cancel anytime. No lock-in.</p>
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-24 max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-10">Frequently asked questions</h2>
          <div className="space-y-6">
            {FAQ.map((q) => (
              <div key={q.q} className="border-b border-[#1e1e2e] pb-6">
                <h3 className="font-semibold text-[#e2e8f0] mb-2">{q.q}</h3>
                <p className="text-sm text-[#64748b] leading-relaxed">{q.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const FREE_FEATURES = [
  "5 analyses per day",
  "Bring your own Gemini API key",
  "Full solution + Hints mode",
  "Python, JS, Java, C++",
  "Web + Desktop app",
];

const FREE_NOT = [
  "Unlimited analyses",
  "Solution history",
  "Voice input",
  "All prompt presets",
];

const PRO_FEATURES = [
  "Unlimited analyses per day",
  "Bring your own Gemini API key",
  "Full solution history (cloud)",
  "All 6 prompt presets",
  "Voice input",
  "Cloud sync across devices",
  "Priority email support",
  "Early access to new features",
];

const FAQ = [
  {
    q: "Do I need a Gemini API key?",
    a: "Yes — you bring your own free Google Gemini API key from aistudio.google.com. This keeps your costs at zero and your data private. Wisp never touches your API key except to make requests from your browser.",
  },
  {
    q: "How is this invisible to interviewers?",
    a: "The Electron desktop app uses macOS content protection APIs that prevent the window from appearing in any screen recording or sharing software. On the web app, it's your regular browser — just make sure you're sharing a specific app window, not your full screen.",
  },
  {
    q: "What's the difference between free and Pro?",
    a: "Free gives you 5 analyses per day with basic modes. Pro gives you unlimited analyses, saves your history to the cloud, unlocks voice input and all prompt presets, and syncs your settings across devices.",
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes, absolutely. You can cancel from the billing portal in your dashboard at any time. You keep Pro access until the end of your billing period.",
  },
  {
    q: "Is there a student discount?",
    a: "The annual plan at $79/year works out to $6.58/month — already a great student price. Email us at support@aceprep.ai with your .edu address and we'll apply an additional discount.",
  },
];
