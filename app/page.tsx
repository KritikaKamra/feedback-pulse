"use client";

import { useState } from "react";
import FeedbackForm from "@/components/FeedbackForm";
import WeeklySentiment from "@/components/WeeklySentiment";
import PMActions from "@/components/PMActions";
import type { ClaudeAnalysisResult } from "@/lib/types";

type Tab = "sentiment" | "actions";

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("sentiment");
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastWeek, setLastWeek] = useState<string | null>(null);

  function handleAnalysisComplete(result: ClaudeAnalysisResult, weekLabel: string) {
    setLastWeek(weekLabel);
    setRefreshKey((k) => k + 1);
    // Switch to the relevant tab to show results
    setActiveTab("sentiment");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold text-gray-900">FeedbackPulse</h1>
              <p className="text-xs text-gray-500">Weekly PM insight tool</p>
            </div>
          </div>
          {lastWeek && (
            <span className="text-xs text-gray-400">
              Last analyzed: <span className="font-medium text-gray-600">{lastWeek}</span>
            </span>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Feedback input */}
        <FeedbackForm onAnalysisComplete={handleAnalysisComplete} />

        {/* Tabs */}
        <div>
          <div className="border-b border-gray-200 mb-6">
            <nav className="-mb-px flex gap-6">
              {(
                [
                  { key: "sentiment", label: "Weekly Sentiment" },
                  { key: "actions", label: "PM Actions" },
                ] as const
              ).map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === key
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>

          {activeTab === "sentiment" && (
            <WeeklySentiment refreshKey={refreshKey} />
          )}
          {activeTab === "actions" && (
            <PMActions refreshKey={refreshKey} />
          )}
        </div>
      </main>
    </div>
  );
}
