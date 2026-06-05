export interface Theme {
  name: string;
  sentiment: "good" | "bad" | "mixed";
  insight: string;
  helpfulness_weighted_count: number;
}

export interface WeeklyAnalysis {
  id: string;
  week_label: string;
  created_at: string;
  total_reviews: number;
  positive_pct: number;
  negative_pct: number;
  neutral_pct: number;
  themes: Theme[];
}

export interface PMAction {
  id: string;
  title: string;
  description: string;
  category: "feature_request" | "usability_bug";
  external_count: number;
  internal_count: number;
  status: "open" | "in_progress" | "resolved";
  first_seen_week: string;
  last_seen_week: string;
  total_signals: number;
  created_at: string;
  updated_at: string;
}

export interface AnalyzeRequest {
  external_reviews: string;
  internal_tickets: string;
  week_label: string;
}

export interface ClaudeAnalysisResult {
  summary: {
    total: number;
    positive_pct: number;
    negative_pct: number;
    neutral_pct: number;
  };
  themes: Theme[];
  actions: {
    title: string;
    description: string;
    category: "feature_request" | "usability_bug";
    external_count: number;
    internal_count: number;
  }[];
}
