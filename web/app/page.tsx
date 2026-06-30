import Link from "next/link";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-[#e2e8f0]">
      {/* Nav */}
      <nav className="border-b border-[#1e1e2e] sticky top-0 z-50 backdrop-blur-sm bg-[#0a0a0f]/90">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.svg" alt="Wisp" width={30} height={30} className="select-none" />
            <span className="font-extrabold text-xl tracking-tight">Wisp</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="#features" className="text-sm text-[#64748b] hover:text-[#e2e8f0] transition-colors hidden sm:block">Features</Link>
            <Link href="/pricing" className="text-sm text-[#64748b] hover:text-[#e2e8f0] transition-colors hidden sm:block">Pricing</Link>
            <SignedOut>
              <Link href="/sign-in" className="text-sm text-[#64748b] hover:text-[#e2e8f0] transition-colors">Sign in</Link>
              <Link href="/sign-up" className="text-sm bg-[#8b5cf6] text-[#0a0a0f] px-4 py-2 rounded-lg font-semibold hover:bg-[#7c3aed] transition-colors">
                Get started free
              </Link>
            </SignedOut>
            <SignedIn>
              <Link href="/dashboard" className="text-sm bg-[#8b5cf6] text-[#0a0a0f] px-4 py-2 rounded-lg font-semibold hover:bg-[#7c3aed] transition-colors">
                Open App
              </Link>
              <UserButton />
            </SignedIn>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-[#8b5cf6]/10 text-[#8b5cf6] text-xs px-3 py-1.5 rounded-full border border-[#8b5cf6]/20 mb-8">
          <span className="w-1.5 h-1.5 bg-[#8b5cf6] rounded-full animate-pulse"></span>
          Invisible to screen recorders
        </div>

        <h1 className="text-5xl sm:text-7xl font-extrabold leading-tight mb-6 tracking-tight">
          Unseen.<br />
          <span className="gradient-text">Unbeatable.</span>
        </h1>

        <p className="text-xl text-[#64748b] max-w-2xl mx-auto mb-10 leading-relaxed">
          Wisp is the invisible AI co-pilot that sits on top of your screen during live interviews.
          Screenshot the problem, get instant FAANG-level solutions — completely undetectable.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6">
          <SignedOut>
            <Link
              href="/sign-up"
              className="w-full sm:w-auto bg-[#8b5cf6] text-[#0a0a0f] px-8 py-4 rounded-xl font-bold text-lg hover:bg-[#7c3aed] transition-all hover:scale-105 glow"
            >
              Start free — 5 analyses/day
            </Link>
            <Link
              href="/pricing"
              className="w-full sm:w-auto border border-[#1e1e2e] px-8 py-4 rounded-xl font-semibold text-[#94a3b8] hover:border-[#8b5cf6]/40 hover:text-[#e2e8f0] transition-all"
            >
              View pricing →
            </Link>
          </SignedOut>
          <SignedIn>
            <Link
              href="/dashboard"
              className="w-full sm:w-auto bg-[#8b5cf6] text-[#0a0a0f] px-8 py-4 rounded-xl font-bold text-lg hover:bg-[#7c3aed] transition-all hover:scale-105 glow"
            >
              Open Dashboard →
            </Link>
          </SignedIn>
        </div>

        <p className="text-sm text-[#64748b]">No credit card required &nbsp;·&nbsp; Bring your own free Gemini API key</p>

        {/* Terminal demo */}
        <div className="mt-16 max-w-3xl mx-auto bg-[#111118] border border-[#1e1e2e] rounded-2xl overflow-hidden shadow-2xl">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-[#1e1e2e] bg-[#0d0d14]">
            <div className="w-3 h-3 rounded-full bg-red-500/70"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500/70"></div>
            <div className="w-3 h-3 rounded-full bg-green-500/70"></div>
            <span className="ml-2 text-xs text-[#64748b] font-mono">Wisp — Overlay</span>
          </div>
          <div className="p-6 text-left space-y-4 font-mono text-sm">
            <div className="flex items-start gap-3">
              <span className="text-[#8b5cf6] shrink-0">▶</span>
              <span className="text-[#64748b]">Problem detected: &quot;Find the maximum subarray sum&quot;</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-[#a78bfa] shrink-0">●</span>
              <div>
                <div className="text-[#c4b5fd] mb-1">## Approach</div>
                <div className="text-[#94a3b8]">Kadane&apos;s Algorithm. Track current max sum and global max. O(n) time, O(1) space.</div>
              </div>
            </div>
            <div className="bg-[#0d1117] rounded-lg p-4 border border-[#1e1e2e]">
              <div className="text-[#a78bfa] text-xs mb-2">python</div>
              <div className="text-[#e2e8f0]">
                <div><span className="text-[#c792ea]">def</span> <span className="text-[#82aaff]">maxSubArray</span>(nums):</div>
                <div className="pl-4"><span className="text-[#c792ea]">max_sum</span> = cur = nums[0]</div>
                <div className="pl-4"><span className="text-[#c792ea]">for</span> n <span className="text-[#c792ea]">in</span> nums[1:]:</div>
                <div className="pl-8">cur = <span className="text-[#82aaff]">max</span>(n, cur + n)</div>
                <div className="pl-8">max_sum = <span className="text-[#82aaff]">max</span>(max_sum, cur)</div>
                <div className="pl-4"><span className="text-[#c792ea]">return</span> max_sum</div>
              </div>
            </div>
            <div className="text-xs text-[#8b5cf6]">✓ Complexity: Time O(n) · Space O(1) · 3 edge cases handled</div>
          </div>
        </div>
      </section>

      {/* Social proof */}
      <section className="border-y border-[#1e1e2e] py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-center gap-8 text-sm text-[#64748b]">
          <span>🎓 Used by students at <strong className="text-[#94a3b8]">MIT, Stanford, Carnegie Mellon</strong></span>
          <span>💼 Interviews at <strong className="text-[#94a3b8]">Google, Meta, Amazon, Apple</strong></span>
          <span>⭐ <strong className="text-[#94a3b8]">100% free tier</strong> available forever</span>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-24">
        <h2 className="text-3xl font-bold text-center mb-4">Everything you need to land the offer</h2>
        <p className="text-center text-[#64748b] mb-16 max-w-xl mx-auto">Built for the real interview environment — invisible, instant, and accurate.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-[#111118] border border-[#1e1e2e] rounded-xl p-6 hover:border-[#8b5cf6]/30 transition-colors">
              <div className="text-2xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-[#e2e8f0] mb-2">{f.title}</h3>
              <p className="text-sm text-[#64748b] leading-relaxed">{f.desc}</p>
              {f.pro && (
                <span className="mt-3 inline-block text-xs bg-[#8b5cf6]/10 text-[#8b5cf6] px-2 py-0.5 rounded-full border border-[#8b5cf6]/20">Pro</span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="bg-gradient-to-br from-[#111118] to-[#0d1117] border border-[#1e1e2e] rounded-2xl p-10 text-center">
          <h2 className="text-3xl font-bold mb-3">Simple, honest pricing</h2>
          <p className="text-[#64748b] mb-8">Start free. Upgrade when you need more.</p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center max-w-3xl mx-auto">
            {/* Free */}
            <div className="flex-1 bg-[#0a0a0f] border border-[#1e1e2e] rounded-xl p-6 text-left">
              <div className="text-lg font-bold mb-1">Free</div>
              <div className="text-3xl font-extrabold mb-4">$0</div>
              <ul className="space-y-2 text-sm text-[#64748b]">
                <li className="flex items-center gap-2"><span className="text-[#8b5cf6]">✓</span> 5 analyses / day</li>
                <li className="flex items-center gap-2"><span className="text-[#8b5cf6]">✓</span> Bring your own API key</li>
                <li className="flex items-center gap-2"><span className="text-[#8b5cf6]">✓</span> Full + Hints mode</li>
                <li className="flex items-center gap-2"><span className="text-[#8b5cf6]">✓</span> Python, JS, Java, C++</li>
              </ul>
              <Link href="/sign-up" className="mt-6 block w-full text-center border border-[#1e1e2e] py-2.5 rounded-lg text-sm font-semibold hover:border-[#8b5cf6]/40 transition-colors">
                Get started
              </Link>
            </div>

            {/* Pro */}
            <div className="flex-1 bg-[#0a0a0f] border-2 border-[#8b5cf6]/40 rounded-xl p-6 text-left relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#8b5cf6] text-[#0a0a0f] text-xs font-bold px-3 py-1 rounded-full">
                MOST POPULAR
              </div>
              <div className="text-lg font-bold mb-1">Pro</div>
              <div className="text-3xl font-extrabold mb-1">$9<span className="text-lg font-normal text-[#64748b]">/mo</span></div>
              <div className="text-xs text-[#8b5cf6] mb-4">or $79/year — save 27%</div>
              <ul className="space-y-2 text-sm text-[#94a3b8]">
                <li className="flex items-center gap-2"><span className="text-[#8b5cf6]">✓</span> <strong className="text-[#e2e8f0]">Unlimited</strong> analyses</li>
                <li className="flex items-center gap-2"><span className="text-[#8b5cf6]">✓</span> Full solution history</li>
                <li className="flex items-center gap-2"><span className="text-[#8b5cf6]">✓</span> All 6 prompt presets</li>
                <li className="flex items-center gap-2"><span className="text-[#8b5cf6]">✓</span> Voice input</li>
                <li className="flex items-center gap-2"><span className="text-[#8b5cf6]">✓</span> Cloud sync across devices</li>
                <li className="flex items-center gap-2"><span className="text-[#8b5cf6]">✓</span> Priority support</li>
              </ul>
              <Link href="/pricing" className="mt-6 block w-full text-center bg-[#8b5cf6] text-[#0a0a0f] py-2.5 rounded-lg text-sm font-bold hover:bg-[#7c3aed] transition-colors glow">
                Upgrade to Pro
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1e1e2e] py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-[#64748b] text-sm">© 2026 Wisp. Built for developers.</span>
          <div className="flex items-center gap-6 text-sm text-[#64748b]">
            <Link href="/pricing" className="hover:text-[#e2e8f0] transition-colors">Pricing</Link>
            <Link href="/terms" className="hover:text-[#e2e8f0] transition-colors">Terms</Link>
            <Link href="/privacy" className="hover:text-[#e2e8f0] transition-colors">Privacy</Link>
            <Link href="/dashboard" className="hover:text-[#e2e8f0] transition-colors">App</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

const FEATURES = [
  { icon: "🕵️", title: "Invisible overlay", desc: "Hidden from all screen recorders and interview software. Only you can see it.", pro: false },
  { icon: "⚡", title: "Instant solutions", desc: "Screenshot a problem and get a complete FAANG-quality solution in seconds.", pro: false },
  { icon: "🧠", title: "Chain-of-thought reasoning", desc: "Understand the approach, not just the answer. Build your intuition.", pro: false },
  { icon: "📝", title: "Solution history", desc: "Every analysis saved to the cloud. Review, search, and learn from past sessions.", pro: true },
  { icon: "🎙️", title: "Voice input", desc: "Describe the problem out loud and get solutions hands-free.", pro: true },
  { icon: "🎛️", title: "6 prompt presets", desc: "Full solution, hints only, one-liner, code only, explain, and debug modes.", pro: true },
  { icon: "🔑", title: "Your own API key", desc: "Use your free Google Gemini key. No hidden costs, no usage surprises.", pro: false },
  { icon: "🖥️", title: "Desktop + Web", desc: "Use the invisible Electron overlay or the web app — your choice.", pro: false },
  { icon: "☁️", title: "Cloud sync", desc: "Settings and history sync instantly across all your devices.", pro: true },
];
