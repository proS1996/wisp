import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Wisp",
  description: "How Wisp collects, uses, and protects your data.",
};

const EFFECTIVE = "June 30, 2026";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-[#e2e8f0]">
      <nav className="border-b border-[#1e1e2e] py-4 px-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-xl tracking-tight">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.svg" alt="Wisp" width={28} height={28} className="select-none" />
            <span>Wisp</span>
          </Link>
          <Link href="/pricing" className="text-sm text-[#64748b] hover:text-[#e2e8f0]">Pricing →</Link>
        </div>
      </nav>

      <article className="max-w-3xl mx-auto px-6 py-16 legal">
        <h1 className="text-4xl font-extrabold tracking-tight mb-2">Privacy Policy</h1>
        <p className="text-sm text-[#64748b] mb-10">Effective {EFFECTIVE}</p>

        <p>
          This Privacy Policy explains what data Wisp (&quot;we&quot;, &quot;us&quot;) collects, why,
          and your choices. We designed Wisp to collect as little as possible.
        </p>

        <h2>1. What we collect</h2>
        <ul>
          <li>
            <strong>Account data:</strong> your email address and basic profile, managed by our
            authentication provider, Clerk.
          </li>
          <li>
            <strong>Usage counts:</strong> the number of analyses you run per day, to enforce free-tier
            limits.
          </li>
          <li>
            <strong>Solution history (Pro):</strong> if you are a Pro subscriber, the problems and
            generated solutions you create are saved to your account so you can review them. Free
            users&apos; analyses are not stored.
          </li>
          <li>
            <strong>Billing data:</strong> subscription status and a customer identifier from Stripe.
            We never receive or store your full card details — Stripe processes payments directly.
          </li>
        </ul>

        <h2>2. Your Gemini API key</h2>
        <p>
          Your Google Gemini API key is stored locally in your browser. When you run an analysis, the
          key is transmitted to our server <em>only</em> to relay that single request to Google&apos;s
          Gemini API on your behalf. <strong>We do not store, log, or retain your API key on our
          servers.</strong> The contents you submit (problem text or screenshots) are sent to Google
          to generate a response and are subject to Google&apos;s terms and privacy policy.
        </p>

        <h2>3. How we use data</h2>
        <ul>
          <li>To provide and operate the Service (authentication, usage limits, history).</li>
          <li>To process subscriptions and prevent abuse.</li>
          <li>To communicate important account, billing, or security information.</li>
        </ul>

        <h2>4. Sharing</h2>
        <p>
          We do not sell your personal data. We share data only with the service providers that make
          Wisp work: <strong>Clerk</strong> (authentication), <strong>Stripe</strong> (payments),
          <strong> Supabase</strong> (database hosting), <strong>Vercel</strong> (application hosting),
          and <strong>Google</strong> (AI generation via your API key). Each processes data only to
          provide its service.
        </p>

        <h2>5. Data retention</h2>
        <p>
          We retain your account data while your account is active. When you delete your account, we
          cancel any active subscription and permanently erase your account record, usage data, and
          saved history.
        </p>

        <h2>6. Your rights</h2>
        <p>
          You can access and update your profile, export or delete your saved history, and delete your
          account at any time from the <Link href="/account">Account</Link> page. Depending on your
          location, you may have additional rights under laws such as the GDPR or CCPA; contact us to
          exercise them.
        </p>

        <h2>7. Security</h2>
        <p>
          We use industry-standard measures to protect your data, including encryption in transit.
          No method of transmission or storage is completely secure, and we cannot guarantee absolute
          security.
        </p>

        <h2>8. Children</h2>
        <p>Wisp is not intended for anyone under 16, and we do not knowingly collect their data.</p>

        <h2>9. Changes</h2>
        <p>
          We may update this Policy. Material changes will be communicated through the Service or by
          email.
        </p>

        <h2>10. Contact</h2>
        <p>
          Privacy questions or requests? Email <a href="mailto:support@wisp.ai">support@wisp.ai</a>.
        </p>

        <p className="mt-10 text-sm text-[#475569]">
          ← Back to <Link href="/">home</Link>
        </p>
      </article>
    </div>
  );
}
