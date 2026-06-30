import Stripe from "stripe";

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2025-02-24.acacia",
    });
  }
  return _stripe;
}

// Keep named export for backward compat — lazily initialized
export const stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    return getStripe()[prop as keyof Stripe];
  },
});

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
    stripePriceId: process.env.STRIPE_PRO_MONTHLY_PRICE_ID!,
    analyses_per_day: -1, // unlimited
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
    stripePriceId: process.env.STRIPE_PRO_ANNUAL_PRICE_ID!,
    analyses_per_day: -1,
    features: [
      "Everything in Pro Monthly",
      "Save 27% vs monthly",
      "2 months free",
    ],
  },
};
