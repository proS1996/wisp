import Link from "next/link";

export default function NotFound() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#0a0a0f", color: "#e2e8f0", fontFamily: "system-ui, sans-serif", gap: "1rem" }}>
      <div style={{ color: "#8b5cf6", fontSize: "4rem", fontWeight: 800 }}>404</div>
      <p style={{ color: "#64748b", margin: 0 }}>Page not found</p>
      <Link href="/" style={{ color: "#8b5cf6", textDecoration: "none", fontSize: "0.9rem" }}>← Back to home</Link>
    </div>
  );
}
