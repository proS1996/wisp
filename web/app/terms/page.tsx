import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — Wisp",
  description: "The terms governing your use of Wisp.",
};

const EFFECTIVE = "June 30, 2026";

export default function TermsPage() {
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
        <h1 className="text-4xl font-extrabold tracking-tight mb-2">Terms of Service</h1>
        <p className="text-sm text-[#64748b] mb-10">Effective {EFFECTIVE}</p>

        <h2>1. Agreement</h2>
        <p>
          These Terms of Service (&quot;Terms&quot;) govern your access to and use of Wisp (the
          &quot;Service&quot;), provided by Wisp (&quot;we&quot;, &quot;us&quot;). By creating an
          account or using the Service, you agree to these Terms. If you do not agree, do not use
          the Service.
        </p>

        <h2>2. Eligibility &amp; accounts</h2>
        <p>
          You must be at least 16 years old to use Wisp. You are responsible for safeguarding your
          account credentials and for all activity under your account.
        </p>

        <h2>3. The Service</h2>
        <p>
          Wisp is an AI assistant that helps you prepare for and work through technical problems.
          You bring your own Google Gemini API key (&quot;BYOK&quot;); the AI responses are generated
          by Google&apos;s models using your key. We do not guarantee the accuracy, completeness, or
          suitability of any AI-generated output.
        </p>

        <h2>4. Acceptable use &amp; honesty</h2>
        <p>
          You agree not to misuse the Service, including by violating any law or the rules,
          honor codes, or terms of any third party. <strong>You are solely responsible for how you
          use Wisp.</strong> Using Wisp to gain an unfair advantage in an interview, assessment, or
          examination may violate the policies of the organization administering it; you accept all
          risk and responsibility for such use.
        </p>

        <h2>5. Plans, billing &amp; cancellation</h2>
        <p>
          Wisp offers a free tier and paid &quot;Pro&quot; subscriptions billed monthly or annually
          through our payment processor, Stripe. Paid plans renew automatically until cancelled. You
          may cancel at any time from your account&apos;s billing portal; access continues until the
          end of the current billing period. Except where required by law, payments are
          non-refundable.
        </p>

        <h2>6. Your API key &amp; costs</h2>
        <p>
          You are responsible for any usage costs charged by Google for your Gemini API key. Your key
          is transmitted to our servers only to relay your request to Google&apos;s API and is not
          stored on our servers (see our <Link href="/privacy">Privacy Policy</Link>).
        </p>

        <h2>7. Intellectual property</h2>
        <p>
          The Service, including its software, design, and branding, is owned by Wisp and protected
          by law. These Terms grant you a limited, non-exclusive, non-transferable license to use the
          Service. You may not copy, modify, distribute, reverse-engineer, or create derivative or
          competing products from it.
        </p>

        <h2>8. Disclaimers</h2>
        <p>
          The Service is provided &quot;as is&quot; and &quot;as available&quot; without warranties
          of any kind, express or implied. We do not warrant that the Service will be uninterrupted,
          error-free, or secure.
        </p>

        <h2>9. Limitation of liability</h2>
        <p>
          To the maximum extent permitted by law, Wisp will not be liable for any indirect,
          incidental, special, consequential, or punitive damages, or any loss of data, opportunity,
          or profits, arising from your use of the Service. Our total liability for any claim is
          limited to the amount you paid us in the twelve months preceding the claim.
        </p>

        <h2>10. Termination</h2>
        <p>
          You may stop using the Service and delete your account at any time. We may suspend or
          terminate your access if you breach these Terms.
        </p>

        <h2>11. Changes</h2>
        <p>
          We may update these Terms from time to time. Material changes will be communicated through
          the Service or by email. Continued use after changes take effect constitutes acceptance.
        </p>

        <h2>12. Contact</h2>
        <p>
          Questions about these Terms? Email <a href="mailto:support@wisp.ai">support@wisp.ai</a>.
        </p>

        <p className="mt-10 text-sm text-[#475569]">
          ← Back to <Link href="/">home</Link>
        </p>
      </article>
    </div>
  );
}
