"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import Link from "next/link";

type UsageData = {
  subscription: "free" | "pro" | "cancelled";
  usage: number;
  limit: number;
  remaining: number;
};

type HistoryItem = {
  id: string;
  problem_text: string | null;
  solution: string;
  language: string;
  mode: string;
  created_at: string;
};

const LANGUAGES = ["Python", "JavaScript", "Java", "C++", "Go", "TypeScript"];
const MODES = [
  { id: "full", label: "Full Solution", proOnly: false },
  { id: "hints", label: "Hints Only", proOnly: false },
  { id: "oneliner", label: "One-liner", proOnly: true },
  { id: "code_only", label: "Code Only", proOnly: true },
  { id: "explain", label: "Explain", proOnly: true },
  { id: "debug", label: "Debug", proOnly: true },
];
const MODELS = [
  "gemini-2.5-flash-preview-05-20",
  "gemini-2.0-flash-001",
  "gemini-1.5-flash",
  "gemini-1.5-pro",
];

export default function DashboardClient() {
  const { user } = useUser();
  const searchParams = useSearchParams();
  const justUpgraded = searchParams.get("upgraded") === "true";

  const [apiKey, setApiKey] = useState("");
  const [language, setLanguage] = useState("Python");
  const [mode, setMode] = useState("full");
  const [model, setModel] = useState(MODELS[0]);
  const [problemText, setProblemText] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [solution, setSolution] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"screenshot" | "text">("text");
  const fileRef = useRef<HTMLInputElement>(null);

  // Load API key from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("aceprep_api_key");
    if (saved) setApiKey(saved);
  }, []);

  useEffect(() => {
    if (apiKey) localStorage.setItem("aceprep_api_key", apiKey);
  }, [apiKey]);

  // Fetch usage on mount
  useEffect(() => {
    fetchUsage();
  }, []);

  async function fetchUsage() {
    try {
      const res = await fetch("/api/usage");
      if (res.ok) setUsage(await res.json());
    } catch {
      // ignore
    }
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setImageBase64(result);
      setImagePreview(result);
    };
    reader.readAsDataURL(file);
  }

  function handlePaste(e: React.ClipboardEvent) {
    const items = e.clipboardData.items;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (!file) continue;
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          setImageBase64(result);
          setImagePreview(result);
        };
        reader.readAsDataURL(file);
        e.preventDefault();
        return;
      }
    }
  }

  async function analyze() {
    if (!apiKey) { setError("Please enter your Gemini API key first."); return; }
    if (!problemText && !imageBase64) { setError("Please provide a problem (text or screenshot)."); return; }

    setLoading(true);
    setError(null);
    setSolution("");

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, model, language, mode, problemText, imageBase64 }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.error === "daily_limit_reached") {
          setError(`You've used all ${data.limit} free analyses today. Upgrade to Pro for unlimited.`);
        } else {
          setError(data.message || data.error || "Analysis failed");
        }
        return;
      }

      setSolution(data.solution);
      fetchUsage();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function loadHistory() {
    setHistoryLoading(true);
    try {
      const res = await fetch("/api/history");
      const data = await res.json();
      if (res.ok) setHistory(data.history);
      else setError(data.error);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleManageBilling() {
    const res = await fetch("/api/stripe/portal", { method: "POST" });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
  }

  const isPro = usage?.subscription === "pro";

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-[#e2e8f0]">
      {/* Header */}
      <header className="border-b border-[#1e1e2e] px-6 h-14 flex items-center justify-between sticky top-0 z-40 bg-[#0a0a0f]/95 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2 font-bold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.svg" alt="Wisp" width={24} height={24} className="select-none" />
            <span className="tracking-tight">Wisp</span>
          </Link>
          {isPro && (
            <span className="text-xs bg-[#8b5cf6]/10 text-[#8b5cf6] px-2 py-0.5 rounded-full border border-[#8b5cf6]/20 font-semibold">PRO</span>
          )}
        </div>
        <div className="flex items-center gap-4">
          {/* Usage indicator */}
          {usage && !isPro && (
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#64748b]">
              <div className="w-20 h-1.5 bg-[#1e1e2e] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#8b5cf6] transition-all"
                  style={{ width: `${Math.min(100, (usage.usage / usage.limit) * 100)}%` }}
                />
              </div>
              <span>{usage.remaining} left today</span>
            </div>
          )}
          {isPro ? (
            <button onClick={handleManageBilling} className="text-xs text-[#64748b] hover:text-[#e2e8f0] transition-colors">
              Manage billing
            </button>
          ) : (
            <Link href="/pricing" className="text-xs bg-[#8b5cf6] text-[#0a0a0f] px-3 py-1.5 rounded-lg font-bold hover:bg-[#7c3aed] transition-colors">
              Upgrade Pro
            </Link>
          )}
          <UserButton />
        </div>
      </header>

      {/* Upgrade banner */}
      {justUpgraded && (
        <div className="bg-[#8b5cf6]/10 border-b border-[#8b5cf6]/20 px-6 py-3 text-center text-sm text-[#8b5cf6] font-medium">
          🎉 Welcome to Pro! Unlimited analyses, history, and all presets are now active.
        </div>
      )}

      <div className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* LEFT: Input */}
        <div className="space-y-5">
          <div>
            <label className="block text-xs text-[#64748b] mb-2 font-medium uppercase tracking-wide">Gemini API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza..."
              className="w-full bg-[#111118] border border-[#1e1e2e] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#8b5cf6]/40 transition-colors font-mono"
            />
            <p className="text-xs text-[#475569] mt-1">
              Free at{" "}
              <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-[#8b5cf6] hover:underline">
                aistudio.google.com
              </a>
              {" "}— stored locally, never sent to our servers
            </p>
          </div>

          {/* Language + Mode */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#64748b] mb-2 font-medium uppercase tracking-wide">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-[#111118] border border-[#1e1e2e] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#8b5cf6]/40"
              >
                {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#64748b] mb-2 font-medium uppercase tracking-wide">Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="w-full bg-[#111118] border border-[#1e1e2e] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#8b5cf6]/40"
              >
                {MODES.map((m) => (
                  <option key={m.id} value={m.id} disabled={m.proOnly && !isPro}>
                    {m.label}{m.proOnly && !isPro ? " (Pro)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Model */}
          <div>
            <label className="block text-xs text-[#64748b] mb-2 font-medium uppercase tracking-wide">Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full bg-[#111118] border border-[#1e1e2e] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#8b5cf6]/40"
            >
              {MODELS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>

          {/* Input tabs */}
          <div>
            <div className="flex gap-1 mb-3">
              {["text", "screenshot"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as "text" | "screenshot")}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${
                    activeTab === tab
                      ? "bg-[#8b5cf6]/10 text-[#8b5cf6] border border-[#8b5cf6]/20"
                      : "text-[#64748b] hover:text-[#e2e8f0]"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {activeTab === "text" ? (
              <textarea
                value={problemText}
                onChange={(e) => setProblemText(e.target.value)}
                onPaste={handlePaste}
                placeholder="Paste the problem statement here... or paste a screenshot (Ctrl+V)"
                rows={8}
                className="w-full bg-[#111118] border border-[#1e1e2e] rounded-lg px-4 py-3 text-sm resize-none focus:outline-none focus:border-[#8b5cf6]/40 font-mono leading-relaxed"
              />
            ) : (
              <div
                onClick={() => fileRef.current?.click()}
                onPaste={handlePaste}
                className="border-2 border-dashed border-[#1e1e2e] rounded-lg p-8 text-center cursor-pointer hover:border-[#8b5cf6]/30 transition-colors"
              >
                {imagePreview ? (
                  <div className="space-y-3">
                    <img src={imagePreview} alt="Problem" className="max-h-48 mx-auto rounded-lg object-contain" />
                    <button onClick={(e) => { e.stopPropagation(); setImageBase64(null); setImagePreview(null); }} className="text-xs text-red-400 hover:text-red-300">
                      Remove image
                    </button>
                  </div>
                ) : (
                  <div className="text-[#64748b]">
                    <div className="text-2xl mb-2">📸</div>
                    <div className="text-sm">Click to upload or paste screenshot (Ctrl+V)</div>
                    <div className="text-xs mt-1">PNG, JPG, or WEBP</div>
                  </div>
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              </div>
            )}
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-sm text-red-400">
              {error}
              {error.includes("Upgrade to Pro") && (
                <Link href="/pricing" className="ml-2 text-[#8b5cf6] hover:underline font-semibold">
                  Upgrade →
                </Link>
              )}
            </div>
          )}

          <button
            onClick={analyze}
            disabled={loading}
            className="w-full bg-[#8b5cf6] text-[#0a0a0f] py-3.5 rounded-xl font-bold text-base hover:bg-[#7c3aed] transition-all disabled:opacity-60 glow"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Analyzing...
              </span>
            ) : "Analyze Problem ⚡"}
          </button>

          {/* History (Pro) */}
          {isPro && (
            <div>
              <button
                onClick={() => { setShowHistory(!showHistory); if (!showHistory) loadHistory(); }}
                className="text-sm text-[#64748b] hover:text-[#e2e8f0] transition-colors flex items-center gap-1"
              >
                {showHistory ? "▼" : "▶"} Solution History
              </button>
              {showHistory && (
                <div className="mt-3 space-y-2 max-h-60 overflow-y-auto">
                  {historyLoading ? (
                    <div className="text-xs text-[#64748b] py-4 text-center">Loading...</div>
                  ) : history.length === 0 ? (
                    <div className="text-xs text-[#64748b] py-4 text-center">No history yet</div>
                  ) : (
                    history.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setSolution(item.solution)}
                        className="w-full text-left bg-[#111118] border border-[#1e1e2e] rounded-lg px-3 py-2 text-xs hover:border-[#8b5cf6]/30 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[#8b5cf6] font-mono">{item.language} · {item.mode}</span>
                          <span className="text-[#475569]">{new Date(item.created_at).toLocaleDateString()}</span>
                        </div>
                        <div className="text-[#64748b] truncate">{item.problem_text || "(screenshot)"}</div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: Output */}
        <div>
          <div className="bg-[#111118] border border-[#1e1e2e] rounded-xl min-h-[500px] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e1e2e]">
              <span className="text-xs text-[#64748b] font-medium uppercase tracking-wide">Solution</span>
              {solution && (
                <button
                  onClick={() => navigator.clipboard.writeText(solution)}
                  className="text-xs text-[#64748b] hover:text-[#8b5cf6] transition-colors"
                >
                  Copy
                </button>
              )}
            </div>
            <div className="p-5">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-3">
                  <svg className="animate-spin w-8 h-8 text-[#8b5cf6]" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span className="text-sm text-[#64748b]">Generating solution...</span>
                </div>
              ) : solution ? (
                <MarkdownRenderer content={solution} />
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-[#475569] text-sm text-center">
                  <div className="text-3xl mb-3">⚡</div>
                  <div>Enter a problem and click Analyze</div>
                  <div className="text-xs mt-1 text-[#374151]">
                    {usage && !isPro ? `${usage.remaining} free analyses remaining today` : "Unlimited analyses"}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Simple markdown renderer (no extra deps)
function MarkdownRenderer({ content }: { content: string }) {
  const html = content
    .replace(/```(\w+)?\n([\s\S]*?)```/g, (_, lang, code) =>
      `<pre><code class="language-${lang || "text"}">${escapeHtml(code.trim())}</code></pre>`
    )
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>[\s\S]*<\/li>)/, "<ul>$1</ul>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/^(?!<[huplo])/gm, "<p>")
    .replace(/(?<![>])$/gm, "</p>")
    .replace(/<p><\/p>/g, "");

  return (
    <div
      className="prose-dark text-sm leading-relaxed"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
