import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-01-27.acacia",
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
