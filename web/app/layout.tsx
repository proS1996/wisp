export const dynamic = "force-dynamic";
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
  return (
    <ClerkProvider>
      <html lang="en">
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
