export const dynamic = "force-dynamic";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getSupabase, getUserByClerkId } from "@/lib/supabase";

// Permanently deletes the signed-in user: cancels any Stripe subscription,
// removes all their rows from Supabase, then deletes the Clerk account.
export async function DELETE() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await getUserByClerkId(userId);

  // Cancel billing first so they stop being charged.
  if (user?.subscription_id) {
    try {
      await getStripe().subscriptions.cancel(user.subscription_id);
    } catch (err) {
      // Already cancelled / not found — safe to continue with deletion.
      console.error("Subscription cancel during account deletion:", err);
    }
  }

  // Remove all application data.
  if (user) {
    const db = getSupabase();
    await db.from("analyses").delete().eq("user_id", user.id);
    await db.from("daily_usage").delete().eq("user_id", user.id);
    await db.from("users").delete().eq("id", user.id);
  }

  // Finally remove the auth identity.
  try {
    const client = await clerkClient();
    await client.users.deleteUser(userId);
  } catch (err) {
    console.error("Clerk user deletion failed:", err);
    return NextResponse.json(
      { error: "Account data removed, but auth deletion failed. Contact support." },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
