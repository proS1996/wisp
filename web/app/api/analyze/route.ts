export const dynamic = "force-dynamic";

import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import {
  getOrCreateUser,
  getTodayUsage,
  incrementUsage,
  saveAnalysis,
  type UserRow,
} from "@/lib/supabase";

const FREE_DAILY_LIMIT = 5;

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const clerkUser = await currentUser();
  if (!clerkUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const email = clerkUser.emailAddresses[0]?.emailAddress ?? "";
  const user: UserRow = await getOrCreateUser(userId, email);

  // Enforce free tier limit
  if (user.subscription_status !== "pro") {
    const usage = await getTodayUsage(user.id);
    if (usage >= FREE_DAILY_LIMIT) {
      return NextResponse.json(
        {
          error: "daily_limit_reached",
          message: `Free plan allows ${FREE_DAILY_LIMIT} analyses per day. Upgrade to Pro for unlimited.`,
          usage,
          limit: FREE_DAILY_LIMIT,
        },
        { status: 429 }
      );
    }
  }

  const body = await req.json();
  const { apiKey, model, language, mode, prompt, imageBase64, problemText } = body;

  if (!apiKey) {
    return NextResponse.json({ error: "Gemini API key is required" }, { status: 400 });
  }

  // Build the Gemini request
  const systemPrompt = buildSystemPrompt(language, mode, prompt);
  const parts: object[] = [{ text: systemPrompt }];

  if (imageBase64) {
    parts.push({
      inline_data: {
        mime_type: "image/png",
        data: imageBase64.replace(/^data:image\/[a-z]+;base64,/, ""),
      },
    });
  }

  if (problemText) {
    parts.push({ text: `Problem:\n${problemText}` });
  }

  const geminiModel = model || "gemini-2.5-flash-preview-05-20";
  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`;

  const geminiRes = await fetch(geminiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 8192 },
    }),
  });

  if (!geminiRes.ok) {
    const err = await geminiRes.json();
    return NextResponse.json(
      { error: "Gemini API error", details: err },
      { status: geminiRes.status }
    );
  }

  const geminiData = await geminiRes.json();
  const solution = geminiData.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

  // Track usage and save history in parallel
  await Promise.all([
    incrementUsage(user.id),
    user.subscription_status === "pro"
      ? saveAnalysis(user.id, {
          problem_text: problemText,
          solution,
          language: language ?? "python",
          mode: mode ?? "full",
          model: geminiModel,
        })
      : Promise.resolve(),
  ]);

  return NextResponse.json({ solution });
}

function buildSystemPrompt(language: string, mode: string, customPrompt?: string): string {
  if (customPrompt) return customPrompt;

  const lang = language || "Python";
  const base = `You are an expert software engineer helping with a coding interview. The language is ${lang}.`;

  if (mode === "hints") {
    return `${base}
Give 3 progressive hints only. Do NOT give the full solution.
Format:
**Hint 1 (Observation):** ...
**Hint 2 (Approach):** ...
**Hint 3 (Key Insight):** ...`;
  }

  return `${base}
Provide a complete FAANG-style interview response with:
## Understanding
Brief problem summary in 1-2 sentences.
## Approach
Chain-of-thought reasoning. Explain why this approach is optimal.
## Solution
\`\`\`${lang.toLowerCase()}
// Full working code here
\`\`\`
## Complexity
- Time: O(?) — explanation
- Space: O(?) — explanation
## Edge Cases
List key edge cases handled.`;
}
