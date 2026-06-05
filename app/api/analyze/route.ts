import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import { supabase } from "@/lib/supabase";
import type { AnalyzeRequest, ClaudeAnalysisResult, PMAction } from "@/lib/types";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM_PROMPT = `You are a senior product manager analyst. Analyze user feedback and internal tickets to extract actionable insights.

Return ONLY valid JSON (no markdown, no code fences, no explanation) in this exact structure:
{
  "summary": {
    "total": <number of external reviews + internal signals>,
    "positive_pct": <0-100 number>,
    "negative_pct": <0-100 number>,
    "neutral_pct": <0-100 number>
  },
  "themes": [
    {
      "name": "<short theme name>",
      "sentiment": "good" | "bad" | "mixed",
      "insight": "<one-line actionable insight>",
      "helpfulness_weighted_count": <number, weighted by helpfulness votes where available>
    }
  ],
  "actions": [
    {
      "title": "<concise action title under 60 chars>",
      "description": "<2-3 sentence description with user impact>",
      "category": "feature_request" | "usability_bug",
      "external_count": <signals from external reviews>,
      "internal_count": <signals from internal tickets>
    }
  ]
}

Rules:
- themes: identify 3-5 most significant themes
- sentiment percentages must sum to 100
- Weight external review sentiment by helpfulness vote count where provided (format: "review text [X helpful votes]")
- Internal signals are counted separately and may overlap with external (intentional double-counting)
- actions: extract concrete feature requests and usability bugs worth tracking
- Return ONLY the JSON object, nothing else`;

function fuzzyMatch(a: string, b: string): boolean {
  const normalize = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();
  const na = normalize(a);
  const nb = normalize(b);
  if (na === nb) return true;
  if (na.length > 5 && nb.includes(na)) return true;
  if (nb.length > 5 && na.includes(nb)) return true;
  const wordsA = new Set(na.split(" ").filter((w) => w.length > 3));
  const wordsB = new Set(nb.split(" ").filter((w) => w.length > 3));
  const intersection = [...wordsA].filter((w) => wordsB.has(w)).length;
  const union = new Set([...wordsA, ...wordsB]).size;
  return union > 0 && intersection / union >= 0.6;
}

export async function POST(req: NextRequest) {
  try {
    const body: AnalyzeRequest = await req.json();
    const { external_reviews, internal_tickets, week_label } = body;

    if (!external_reviews.trim() && !internal_tickets.trim()) {
      return NextResponse.json({ error: "No feedback provided" }, { status: 400 });
    }

    const userMessage = `Week: ${week_label}

=== EXTERNAL REVIEWS (App Store, Play Store, Google Reviews) ===
${external_reviews.trim() || "(none provided)"}

=== INTERNAL TICKETS / NPS SIGNALS ===
${internal_tickets.trim() || "(none provided)"}

Analyze the above feedback and return ONLY the JSON result.`;

    // Call Groq
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userMessage },
      ],
      temperature: 0.3,
      max_tokens: 4096,
    });

    let rawText = completion.choices[0]?.message?.content?.trim() || "";

    // Strip markdown code fences if model adds them
    rawText = rawText.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();

    let analysis: ClaudeAnalysisResult;
    try {
      analysis = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { error: "Failed to parse AI response", raw: rawText },
        { status: 500 }
      );
    }

    // Save weekly analysis
    const { data: weekData, error: weekError } = await supabase
      .from("weekly_analyses")
      .insert({
        week_label,
        total_reviews: analysis.summary.total,
        positive_pct: analysis.summary.positive_pct,
        negative_pct: analysis.summary.negative_pct,
        neutral_pct: analysis.summary.neutral_pct,
        themes: analysis.themes,
      })
      .select()
      .single();

    if (weekError) throw weekError;

    // Merge PM actions
    const { data: existingActions } = await supabase
      .from("pm_actions")
      .select("*")
      .neq("status", "resolved");

    const existing: PMAction[] = existingActions || [];

    for (const action of analysis.actions) {
      const match = existing.find((e) => fuzzyMatch(e.title, action.title));

      if (match) {
        await supabase
          .from("pm_actions")
          .update({
            external_count: match.external_count + action.external_count,
            internal_count: match.internal_count + action.internal_count,
            last_seen_week: week_label,
            description: action.description,
          })
          .eq("id", match.id);
      } else {
        await supabase.from("pm_actions").insert({
          title: action.title,
          description: action.description,
          category: action.category,
          external_count: action.external_count,
          internal_count: action.internal_count,
          status: "open",
          first_seen_week: week_label,
          last_seen_week: week_label,
        });
      }
    }

    return NextResponse.json({ success: true, analysis, weekId: weekData.id });
  } catch (err) {
    console.error("Analyze error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
