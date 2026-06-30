export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getSupabase } from "@/lib/supabase";
import Stripe from "stripe";

// Statuses that should retain Pro access. `past_due` is included so a single
// failed payment doesn't instantly revoke access — Stripe retries (dunning)
// for several days, and only emits `customer.subscription.deleted` once it
// truly gives up. That deletion is what downgrades the user.
const PRO_STATUSES = ["active", "trialing", "past_due"];

async function syncSubscription(sub: Stripe.Subscription) {
  const customerId = sub.customer as string;
  const isPro = PRO_STATUSES.includes(sub.status);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const periodEnd = (sub as any).current_period_end as number | undefined;

  await getSupabase()
    .from("users")
    .update({
      subscription_status: isPro ? "pro" : sub.status === "canceled" ? "cancelled" : "free",
      subscription_id: sub.id,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    })
    .eq("stripe_customer_id", customerId);
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return NextResponse.json({ error: "Webhook signature verification failed" }, { status: 400 });
  }

  try {
    switch (event.type) {
      // Fires the moment checkout succeeds — the canonical "they paid" signal.
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "subscription" && session.subscription) {
          const sub = await getStripe().subscriptions.retrieve(
            session.subscription as string
          );
          await syncSubscription(sub);
        }
        break;
      }

      // Keeps our DB in lockstep with Stripe through renewals, plan changes,
      // cancel-at-period-end, and recovery from past_due.
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        await syncSubscription(event.data.object as Stripe.Subscription);
        break;
      }

      // Stripe has fully given up / the period ended — drop to free.
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await getSupabase()
          .from("users")
          .update({
            subscription_status: "cancelled",
            subscription_id: null,
            current_period_end: null,
          })
          .eq("stripe_customer_id", sub.customer as string);
        break;
      }

      // A recovered payment re-activates the subscription; re-sync to be safe.
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const subId = (invoice as any).subscription as string | undefined;
        if (subId) {
          const sub = await getStripe().subscriptions.retrieve(subId);
          await syncSubscription(sub);
        }
        break;
      }

      // Intentionally NOT downgrading here — Stripe moves the subscription to
      // `past_due` and retries. We keep Pro during the grace window and only
      // downgrade when `customer.subscription.deleted` arrives.
      case "invoice.payment_failed":
        break;
    }
  } catch (err) {
    // Returning 500 tells Stripe to retry delivery later.
    console.error("Webhook handler error:", err);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
