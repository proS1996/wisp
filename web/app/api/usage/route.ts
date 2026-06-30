export const dynamic = "force-dynamic";

import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getOrCreateUser, getTodayUsage, type UserRow } from "@/lib/supabase";

const FREE_DAILY_LIMIT = 5;

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const clerkUser = await currentUser();
  if (!clerkUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const email = clerkUser.emailAddresses[0]?.emailAddress ?? "";
  const user: UserRow = await getOrCreateUser(userId, email);
  const usage = await getTodayUsage(user.id);

  return NextResponse.json({
    subscription: user.subscription_status,
    usage,
    limit: user.subscription_status === "pro" ? -1 : FREE_DAILY_LIMIT,
    remaining:
      user.subscription_status === "pro"
        ? -1
        : Math.max(0, FREE_DAILY_LIMIT - usage),
    current_period_end: user.current_period_end,
  });
}
