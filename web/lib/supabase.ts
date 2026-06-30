import { createClient, SupabaseClient } from "@supabase/supabase-js";

// ── Row types ────────────────────────────────────────────────────────────────

export type UserRow = {
  id: string;
  clerk_user_id: string;
  email: string;
  stripe_customer_id: string | null;
  subscription_status: "free" | "pro" | "cancelled";
  subscription_id: string | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
};

export type DailyUsageRow = {
  id: string;
  user_id: string;
  date: string;
  analyses_count: number;
  created_at: string;
};

export type AnalysisRow = {
  id: string;
  user_id: string;
  problem_text: string | null;
  solution: string;
  language: string;
  mode: string;
  model: string | null;
  created_at: string;
};

// ── Lazy client (never initializes during build) ──────────────────────────────

let _client: SupabaseClient | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function db(): any {
  if (!_client) {
    _client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
  }
  return _client;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

export async function getOrCreateUser(
  clerkUserId: string,
  email: string
): Promise<UserRow> {
  const { data: existing } = await db()
    .from("users")
    .select("*")
    .eq("clerk_user_id", clerkUserId)
    .single();

  if (existing) return existing as UserRow;

  const { data: created, error } = await db()
    .from("users")
    .insert({ clerk_user_id: clerkUserId, email, subscription_status: "free" })
    .select()
    .single();

  if (error) throw new Error(`Failed to create user: ${error.message}`);
  return created as UserRow;
}

export async function getUserByClerkId(
  clerkUserId: string
): Promise<UserRow | null> {
  const { data } = await db()
    .from("users")
    .select("*")
    .eq("clerk_user_id", clerkUserId)
    .single();
  return (data as UserRow) ?? null;
}

export async function getUserByStripeCustomerId(
  stripeCustomerId: string
): Promise<UserRow | null> {
  const { data } = await db()
    .from("users")
    .select("*")
    .eq("stripe_customer_id", stripeCustomerId)
    .single();
  return (data as UserRow) ?? null;
}

export async function getTodayUsage(userId: string): Promise<number> {
  const today = new Date().toISOString().split("T")[0];
  const { data } = await db()
    .from("daily_usage")
    .select("analyses_count")
    .eq("user_id", userId)
    .eq("date", today)
    .single();
  return (data as DailyUsageRow | null)?.analyses_count ?? 0;
}

export async function incrementUsage(userId: string): Promise<void> {
  const today = new Date().toISOString().split("T")[0];
  await db().rpc("increment_usage", { p_user_id: userId, p_date: today });
}

export async function saveAnalysis(
  userId: string,
  data: {
    problem_text?: string;
    solution: string;
    language: string;
    mode: string;
    model?: string;
  }
): Promise<void> {
  await db().from("analyses").insert({ user_id: userId, ...data });
}

export async function getAnalysisHistory(
  userId: string,
  limit = 20
): Promise<Pick<AnalysisRow, "id" | "problem_text" | "solution" | "language" | "mode" | "created_at">[]> {
  const { data } = await db()
    .from("analyses")
    .select("id, problem_text, solution, language, mode, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as Pick<AnalysisRow, "id" | "problem_text" | "solution" | "language" | "mode" | "created_at">[];
}

// Keep named export for direct use in webhook route
export function getSupabase() {
  return db();
}
