import { createClient } from "@supabase/supabase-js";

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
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
        Insert: Omit<Database["public"]["Tables"]["users"]["Row"], "id" | "created_at" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["users"]["Insert"]>;
      };
      daily_usage: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          analyses_count: number;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["daily_usage"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["daily_usage"]["Insert"]>;
      };
      analyses: {
        Row: {
          id: string;
          user_id: string;
          problem_text: string | null;
          solution: string;
          language: string;
          mode: string;
          model: string | null;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["analyses"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["analyses"]["Insert"]>;
      };
    };
  };
};

export const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function getOrCreateUser(clerkUserId: string, email: string) {
  const { data: existing } = await supabase
    .from("users")
    .select("*")
    .eq("clerk_user_id", clerkUserId)
    .single();

  if (existing) return existing;

  const { data: created, error } = await supabase
    .from("users")
    .insert({ clerk_user_id: clerkUserId, email, subscription_status: "free" })
    .select()
    .single();

  if (error) throw new Error(`Failed to create user: ${error.message}`);
  return created;
}

export async function getUserByClerkId(clerkUserId: string) {
  const { data } = await supabase
    .from("users")
    .select("*")
    .eq("clerk_user_id", clerkUserId)
    .single();
  return data;
}

export async function getUserByStripeCustomerId(stripeCustomerId: string) {
  const { data } = await supabase
    .from("users")
    .select("*")
    .eq("stripe_customer_id", stripeCustomerId)
    .single();
  return data;
}

export async function getTodayUsage(userId: string): Promise<number> {
  const today = new Date().toISOString().split("T")[0];
  const { data } = await supabase
    .from("daily_usage")
    .select("analyses_count")
    .eq("user_id", userId)
    .eq("date", today)
    .single();
  return data?.analyses_count ?? 0;
}

export async function incrementUsage(userId: string): Promise<void> {
  const today = new Date().toISOString().split("T")[0];
  await supabase.rpc("increment_usage", { p_user_id: userId, p_date: today });
}

export async function saveAnalysis(
  userId: string,
  data: { problem_text?: string; solution: string; language: string; mode: string; model?: string }
) {
  await supabase.from("analyses").insert({ user_id: userId, ...data });
}

export async function getAnalysisHistory(userId: string, limit = 20) {
  const { data } = await supabase
    .from("analyses")
    .select("id, problem_text, solution, language, mode, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}
