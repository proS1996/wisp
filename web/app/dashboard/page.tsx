"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";

// Render the Clerk-dependent dashboard ONLY on the client. This prevents
// Next.js from attempting to prerender useUser() at build time (where no
// ClerkProvider / publishable key is present), which would crash the build.
const DashboardClient = dynamic(() => import("./DashboardClient"), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
      <svg className="animate-spin w-8 h-8 text-[#8b5cf6]" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    </div>
  ),
});

export default function DashboardPage() {
  return (
    <Suspense>
      <DashboardClient />
    </Suspense>
  );
}
