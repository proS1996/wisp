import Stripe from "stripe";

// ── Lazy client (never initializes during build) ──────────────────────────────

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2025-02-24.acacia",
    });
  }
  return _stripe;
}

// ── Plans ─────────────────────────────────────────────────────────────────────

export const PLANS = {
  free: {
    name: "Free",
    price: 0,
    analyses_per_day: 5,
    features: [
      "5 analyses per day",
      "Bring your own Gemini API key",
      "2 prompt presets",
      "Python, JS, Java, C++",
    ],
  },
  pro_monthly: {
    name: "Pro",
    price: 9,
    analyses_per_day: -1,
    features: [
      "Unlimited analyses",
      "All 6 prompt presets",
      "Full solution history",
      "Cloud sync across devices",
      "Voice input",
      "Priority support",
      "Early access to new features",
    ],
  },
  pro_annual: {
    name: "Pro (Annual)",
    price: 79,
    analyses_per_day: -1,
    features: [
      "Everything in Pro Monthly",
      "Save 27% vs monthly",
      "2 months free",
    ],
  },
};
