"use client";

import dynamic from "next/dynamic";

// Clerk hooks (useUser/useClerk) must run client-only so the build never
// prerenders them without a ClerkProvider — same pattern as the dashboard.
const AccountClient = dynamic(() => import("./AccountClient"), {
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

export default function AccountPage() {
  return <AccountClient />;
}
