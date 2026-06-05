"use client";

import { useState } from "react";
import type { ClaudeAnalysisResult } from "@/lib/types";
import { useToast } from "@/lib/toast-context";

function getCurrentWeekLabel() {
  const now = new Date();
  const month = now.toLocaleString("default", { month: "long" });
  const day = now.getDate();
  return `Week of ${month} ${day}`;
}

interface Props {
  onAnalysisComplete: (result: ClaudeAnalysisResult, weekLabel: string) => void;
}

export default function FeedbackForm({ onAnalysisComplete }: Props) {
  const [externalReviews, setExternalReviews] = useState("");
  const [internalTickets, setInternalTickets] = useState("");
  const [weekLabel, setWeekLabel] = useState(getCurrentWeekLabel);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!externalReviews.trim() && !internalTickets.trim()) {
      toast("Please add some feedback before analyzing", "error");
      return;
    }
    setLoading(true);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          external_reviews: externalReviews,
          internal_tickets: internalTickets,
          week_label: weekLabel,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Analysis failed");

      onAnalysisComplete(json.analysis, weekLabel);
      setExternalReviews("");
      setInternalTickets("");
      toast(`Analysis complete for "${weekLabel}"!`, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Analysis failed", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-lg font-semibold text-gray-900">Submit Weekly Feedback</h2>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500 whitespace-nowrap">Period label</label>
          <input
            type="text"
            value={weekLabel}
            onChange={(e) => setWeekLabel(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none w-52"
            placeholder="e.g. June Week 1, Sprint 42, May 2025"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-gray-700">
            External Reviews
            <span className="ml-1.5 text-xs font-normal text-gray-400">
              App Store, Play Store, Google Reviews
            </span>
          </label>
          <p className="text-xs text-gray-400">
            Optionally add helpfulness votes: &ldquo;Great app! [12 helpful votes]&rdquo;
          </p>
          <textarea
            value={externalReviews}
            onChange={(e) => setExternalReviews(e.target.value)}
            rows={10}
            className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none placeholder:text-gray-300"
            placeholder={"★★★☆☆ Crashes on login [24 helpful votes]\n★★★★★ Love the new dashboard!\n★★☆☆☆ Can't export to PDF [8 helpful votes]"}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-gray-700">
            Internal Signals
            <span className="ml-1.5 text-xs font-normal text-gray-400">
              Tickets, NPS comments, support notes
            </span>
          </label>
          <p className="text-xs text-gray-400">
            Counted separately — intentional double-counting across sources
          </p>
          <textarea
            value={internalTickets}
            onChange={(e) => setInternalTickets(e.target.value)}
            rows={10}
            className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none placeholder:text-gray-300"
            placeholder={"TICKET-421: PDF export broken for enterprise users\nNPS Detractor: 'Onboarding took 3 hours'\nSupport: 5 tickets about login loop\nNPS Promoter: 'Best analytics tool'"}
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={loading} className="btn-primary px-6 py-2.5">
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Analyzing…
            </>
          ) : (
            <>
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.347.347a3.75 3.75 0 01-5.303 0l-.347-.347z" />
              </svg>
              Analyze Feedback
            </>
          )}
        </button>
      </div>
    </form>
  );
}
