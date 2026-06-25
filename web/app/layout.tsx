import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "AcePrep AI — Invisible Interview Assistant",
  description:
    "The invisible AI overlay that helps you ace coding interviews. Get instant FAANG-level solutions during live interviews. Free tier available, Pro at $9/month.",
  keywords: ["interview assistant", "coding interview", "AI", "FAANG", "LeetCode", "Gemini"],
  openGraph: {
    title: "AcePrep AI — Invisible Interview Assistant",
    description: "Get instant FAANG-level solutions during live coding interviews. Invisible overlay, zero detection.",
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
