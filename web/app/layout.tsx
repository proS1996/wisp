export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wisp — Your Invisible Interview Co-Pilot",
  description:
    "Wisp is the invisible AI overlay that whispers FAANG-level solutions during live coding interviews. Unseen by screen recorders. Free tier available, Pro at $9/month.",
  keywords: ["interview assistant", "coding interview", "AI", "FAANG", "LeetCode", "Gemini", "Wisp"],
  openGraph: {
    title: "Wisp — Your Invisible Interview Co-Pilot",
    description: "Instant FAANG-level solutions during live coding interviews. Unseen. Unbeatable.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  // During build, key may not be present — render without Clerk to allow static pages to prerender.
  // At runtime in production, the key is always embedded in the bundle from Vercel env vars.
  if (!publishableKey) {
    return (
      <html lang="en">
        <body>{children}</body>
      </html>
    );
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <html lang="en">
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
