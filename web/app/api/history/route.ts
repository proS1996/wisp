export const dynamic = "force-dynamic";

import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getOrCreateUser, getAnalysisHistory, type UserRow } from "@/lib/supabase";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const clerkUser = await currentUser();
  if (!clerkUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const email = clerkUser.emailAddresses[0]?.emailAddress ?? "";
  const user: UserRow = await getOrCreateUser(userId, email);

  if (user.subscription_status !== "pro") {
    return NextResponse.json(
      { error: "History is a Pro feature. Upgrade to access your analysis history." },
      { status: 403 }
    );
  }

  const history = await getAnalysisHistory(user.id);
  return NextResponse.json({ history });
}
