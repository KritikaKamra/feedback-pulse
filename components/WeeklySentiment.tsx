"use client";

import { useEffect, useState } from "react";
import type { WeeklyAnalysis } from "@/lib/types";
import { useToast } from "@/lib/toast-context";
import { WeeklySkeleton } from "@/components/Skeleton";
import SentimentChart from "@/components/SentimentChart";

const SENTIMENT_COLORS = {
  good: "bg-emerald-100 text-emerald-700 border-emerald-200",
  bad: "bg-red-100 text-red-700 border-red-200",
  mixed: "bg-amber-100 text-amber-700 border-amber-200",
};

const SENTIMENT_ICONS = {
  good: "↑",
  bad: "↓",
  mixed: "~",
};

function TrendBadge({
  current,
  previous,
  label,
}: {
  current: number;
  previous?: number;
  label: string;
}) {
  if (previous === undefined) return <span className="text-xs text-gray-400 ml-1">first week</span>;
  const diff = current - previous;
  const arrow = diff > 0 ? "↑" : diff < 0 ? "↓" : "→";
  const color =
    label === "Positive"
      ? diff > 0 ? "text-emerald-600" : diff < 0 ? "text-red-500" : "text-gray-400"
      : diff < 0 ? "text-emerald-600" : diff > 0 ? "text-red-500" : "text-gray-400";
  return (
    <span className={`text-xs font-medium ml-1 ${color}`}>
      {arrow} {Math.abs(diff).toFixed(0)}% vs last week
    </span>
  );
}

interface Props {
  refreshKey?: number;
}

export default function WeeklySentiment({ refreshKey }: Props) {
  const [weeks, setWeeks] = useState<WeeklyAnalysis[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setLoading(true);
    fetch("/api/weekly")
      .then((r) => r.json())
      .then(({ data }) => {
        setWeeks(data || []);
        if (data?.length) setSelectedId(data[0].id);
      })
      .catch(() => toast("Failed to load weekly data", "error"))
      .finally(() => setLoading(false));
  }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleDelete(id: string) {
    if (!confirm("Delete this week's analysis? This cannot be undone.")) return;
    setDeleting(id);
    try {
      const res = await fetch(`/api/weekly/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      const updated = weeks.filter((w) => w.id !== id);
      setWeeks(updated);
      setSelectedId(updated[0]?.id || null);
      toast("Week deleted", "success");
    } catch {
      toast("Failed to delete week", "error");
    } finally {
      setDeleting(null);
    }
  }

  if (loading) return <WeeklySkeleton />;

  if (!weeks.length) {
    return (
      <div className="card p-12 text-center text-gray-400">
        <div className="text-4xl mb-3">📊</div>
        <p className="text-base font-medium mb-1">No analyses yet</p>
        <p className="text-sm">Submit your first week of feedback above to get started.</p>
      </div>
    );
  }

  const selected = weeks.find((w) => w.id === selectedId) || weeks[0];
  const selectedIdx = weeks.findIndex((w) => w.id === selected.id);
  const previous = weeks[selectedIdx + 1];

  return (
    <div className="space-y-5">
      {/* Week selector */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide mr-1">Week</span>
        {weeks.map((w) => (
          <button
            key={w.id}
            onClick={() => setSelectedId(w.id)}
            className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
              w.id === selected.id
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white text-gray-600 border-gray-300 hover:border-indigo-400"
            }`}
          >
            {w.week_label}
          </button>
        ))}
      </div>

      {/* Trend chart */}
      <SentimentChart weeks={weeks} />

      {/* Selected week detail */}
      <div className="card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900">{selected.week_label}</h3>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400">
              {new Date(selected.created_at).toLocaleDateString()}
            </span>
            <button
              onClick={() => handleDelete(selected.id)}
              disabled={deleting === selected.id}
              title="Delete this week"
              className="text-xs text-red-400 hover:text-red-600 border border-red-200 hover:border-red-400 px-2 py-1 rounded-md transition-colors disabled:opacity-40"
            >
              {deleting === selected.id ? "Deleting…" : "🗑 Delete"}
            </button>
          </div>
        </div>

        {/* Sentiment stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-lg bg-gray-50 border border-gray-200 p-4">
            <p className="text-xs font-medium text-gray-500 mb-1">Total Reviews</p>
            <p className="text-2xl font-bold text-gray-900">{selected.total_reviews}</p>
          </div>
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4">
            <p className="text-xs font-medium text-emerald-600 mb-1">Positive</p>
            <p className="text-2xl font-bold text-emerald-700">{selected.positive_pct.toFixed(0)}%</p>
            <TrendBadge current={selected.positive_pct} previous={previous?.positive_pct} label="Positive" />
          </div>
          <div className="rounded-lg bg-red-50 border border-red-200 p-4">
            <p className="text-xs font-medium text-red-600 mb-1">Negative</p>
            <p className="text-2xl font-bold text-red-700">{selected.negative_pct.toFixed(0)}%</p>
            <TrendBadge current={selected.negative_pct} previous={previous?.negative_pct} label="Negative" />
          </div>
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-4">
            <p className="text-xs font-medium text-amber-600 mb-1">Neutral</p>
            <p className="text-2xl font-bold text-amber-700">{selected.neutral_pct.toFixed(0)}%</p>
            <TrendBadge current={selected.neutral_pct} previous={previous?.neutral_pct} label="Neutral" />
          </div>
        </div>

        {/* Sentiment bar */}
        <div className="h-2 rounded-full overflow-hidden flex">
          <div className="bg-emerald-500 transition-all" style={{ width: `${selected.positive_pct}%` }} />
          <div className="bg-amber-400 transition-all" style={{ width: `${selected.neutral_pct}%` }} />
          <div className="bg-red-400 transition-all" style={{ width: `${selected.negative_pct}%` }} />
        </div>

        {/* Themes */}
        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Top Themes</h4>
          <div className="space-y-2">
            {selected.themes.map((theme, i) => (
              <div
                key={i}
                className={`rounded-lg border px-4 py-3 flex items-start gap-3 ${SENTIMENT_COLORS[theme.sentiment]}`}
              >
                <span className="text-lg font-bold leading-none mt-0.5">
                  {SENTIMENT_ICONS[theme.sentiment]}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold">{theme.name}</span>
                    <span className={`badge border ${SENTIMENT_COLORS[theme.sentiment]} capitalize`}>
                      {theme.sentiment}
                    </span>
                    <span className="text-xs opacity-70">~{theme.helpfulness_weighted_count} signals</span>
                  </div>
                  <p className="text-xs mt-0.5 opacity-80">{theme.insight}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
