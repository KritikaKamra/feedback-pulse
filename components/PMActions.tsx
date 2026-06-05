"use client";

import { useEffect, useState } from "react";
import type { PMAction } from "@/lib/types";
import { useToast } from "@/lib/toast-context";
import { ActionsSkeleton } from "@/components/Skeleton";

const STATUS_CONFIG = {
  open: {
    label: "Open",
    classes: "bg-gray-100 text-gray-700 border-gray-300",
    next: "in_progress",
    nextLabel: "→ In Progress",
  },
  in_progress: {
    label: "In Progress",
    classes: "bg-blue-100 text-blue-700 border-blue-300",
    next: "resolved",
    nextLabel: "→ Resolved",
  },
  resolved: {
    label: "Resolved",
    classes: "bg-emerald-100 text-emerald-700 border-emerald-300",
    next: "open",
    nextLabel: "↩ Reopen",
  },
};

const CATEGORY_CONFIG = {
  feature_request: {
    label: "Feature Request",
    classes: "bg-violet-100 text-violet-700 border-violet-300",
  },
  usability_bug: {
    label: "Usability Bug",
    classes: "bg-orange-100 text-orange-700 border-orange-300",
  },
};

function exportCSV(actions: PMAction[]) {
  const headers = [
    "Title",
    "Category",
    "Status",
    "Total Signals",
    "External",
    "Internal",
    "First Seen",
    "Last Seen",
    "Description",
  ];

  const rows = actions.map((a) => [
    `"${a.title.replace(/"/g, '""')}"`,
    a.category,
    a.status,
    a.total_signals,
    a.external_count,
    a.internal_count,
    a.first_seen_week,
    a.last_seen_week,
    `"${a.description.replace(/"/g, '""')}"`,
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `feedbackpulse-actions-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportPDF(actions: PMAction[]) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  const rows = actions
    .map(
      (a) => `
    <tr>
      <td>${a.title}</td>
      <td>${a.category === "feature_request" ? "Feature" : "Bug"}</td>
      <td>${a.status}</td>
      <td style="text-align:center">${a.total_signals}</td>
      <td style="text-align:center">${a.external_count}+${a.internal_count}</td>
      <td>${a.first_seen_week}</td>
      <td>${a.description}</td>
    </tr>`
    )
    .join("");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>FeedbackPulse — PM Actions</title>
      <style>
        body { font-family: system-ui, sans-serif; font-size: 12px; padding: 24px; color: #111; }
        h1 { font-size: 18px; margin-bottom: 4px; }
        p { color: #666; margin-bottom: 16px; font-size: 11px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #f3f4f6; text-align: left; padding: 8px 10px; font-size: 11px; border-bottom: 2px solid #e5e7eb; }
        td { padding: 8px 10px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
        tr:last-child td { border-bottom: none; }
      </style>
    </head>
    <body>
      <h1>FeedbackPulse — PM Actions</h1>
      <p>Exported on ${new Date().toLocaleDateString()} · ${actions.length} items</p>
      <table>
        <thead>
          <tr>
            <th>Title</th><th>Type</th><th>Status</th><th>Signals</th>
            <th>Ext+Int</th><th>First Seen</th><th>Description</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.print();
}

function copyJiraMarkdown(action: PMAction) {
  const md = `## ${action.title}

**Type:** ${action.category === "feature_request" ? "Feature Request" : "Usability Bug"}
**Signals:** ${action.total_signals} total (${action.external_count} external + ${action.internal_count} internal)
**First Seen:** ${action.first_seen_week}
**Last Seen:** ${action.last_seen_week}

### Description

${action.description}
`;
  navigator.clipboard.writeText(md).catch(console.error);
}

interface Props {
  refreshKey?: number;
}

export default function PMActions({ refreshKey }: Props) {
  const [actions, setActions] = useState<PMAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "feature_request" | "usability_bug">("all");
  const { toast } = useToast();

  useEffect(() => {
    setLoading(true);
    fetch("/api/actions")
      .then((r) => r.json())
      .then(({ data }) => setActions(data || []))
      .catch(() => toast("Failed to load actions", "error"))
      .finally(() => setLoading(false));
  }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  async function toggleStatus(action: PMAction) {
    const res = await fetch("/api/actions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: action.id, status: action.status }),
    });
    const json = await res.json();
    if (res.ok) {
      setActions((prev) => prev.map((a) => (a.id === action.id ? json.data : a)));
      toast(`Moved to ${STATUS_CONFIG[json.data.status as keyof typeof STATUS_CONFIG].label}`, "success");
    } else {
      toast("Failed to update status", "error");
    }
  }

  function handleCopy(action: PMAction) {
    copyJiraMarkdown(action);
    setCopied(action.id);
    toast("Copied as Jira ticket!", "success");
    setTimeout(() => setCopied(null), 2000);
  }

  function handleCSV() {
    exportCSV(filtered);
    toast("CSV downloaded!", "success");
  }

  function handlePDF() {
    exportPDF(filtered);
  }

  if (loading) return <ActionsSkeleton />;

  if (!actions.length) {
    return (
      <div className="card p-12 text-center text-gray-400">
        <div className="text-4xl mb-3">🎯</div>
        <p className="text-base font-medium mb-1">No actions yet</p>
        <p className="text-sm">Analyze feedback to automatically extract feature requests and bugs.</p>
      </div>
    );
  }

  const sorted = [...actions].sort((a, b) => {
    const aResolved = a.status === "resolved" ? 1 : 0;
    const bResolved = b.status === "resolved" ? 1 : 0;
    if (aResolved !== bResolved) return aResolved - bResolved;
    return b.total_signals - a.total_signals;
  });

  const filtered =
    filter === "all" ? sorted : sorted.filter((a) => a.category === filter);

  const featureCount = actions.filter((a) => a.category === "feature_request").length;
  const bugCount = actions.filter((a) => a.category === "usability_bug").length;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        {/* Filter tabs */}
        <div className="flex items-center gap-2">
          {(
            [
              { key: "all", label: `All (${actions.length})` },
              { key: "feature_request", label: `Features (${featureCount})` },
              { key: "usability_bug", label: `Bugs (${bugCount})` },
            ] as const
          ).map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                filter === key
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-gray-600 border-gray-300 hover:border-indigo-400"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Export buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleCSV}
            className="btn-secondary bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export CSV
          </button>
          <button
            onClick={handlePDF}
            className="btn-secondary bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Print / PDF
          </button>
        </div>
      </div>

      {/* Actions list */}
      <div className="space-y-3">
        {filtered.map((action) => {
          const statusCfg = STATUS_CONFIG[action.status];
          const categoryCfg = CATEGORY_CONFIG[action.category];

          return (
            <div
              key={action.id}
              className={`card p-4 transition-opacity ${action.status === "resolved" ? "opacity-55" : ""}`}
            >
              <div className="flex items-start gap-3">
                {/* Signal count */}
                <div className="flex flex-col items-center pt-0.5 shrink-0">
                  <div className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                    <span className="text-xs font-bold text-indigo-700">{action.total_signals}</span>
                  </div>
                  <span className="text-[10px] text-gray-400 mt-0.5">signals</span>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  {/* Title + badges */}
                  <div className="flex items-start gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-gray-900 flex-1 min-w-0">{action.title}</h3>
                    <span className={`badge border ${categoryCfg.classes} shrink-0`}>{categoryCfg.label}</span>
                    <span className={`badge border ${statusCfg.classes} shrink-0`}>{statusCfg.label}</span>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-gray-500 leading-relaxed">{action.description}</p>

                  {/* Meta */}
                  <div className="flex items-center gap-3 flex-wrap text-xs text-gray-400">
                    <span>
                      <span className="font-medium text-gray-600">{action.external_count}</span> ext
                      {" + "}
                      <span className="font-medium text-gray-600">{action.internal_count}</span> int
                    </span>
                    <span>·</span>
                    <span>First: {action.first_seen_week}</span>
                    {action.first_seen_week !== action.last_seen_week && (
                      <>
                        <span>·</span>
                        <span>Last: {action.last_seen_week}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleCopy(action)}
                    title="Copy as Jira ticket"
                    className="btn-secondary bg-white text-gray-500 border-gray-300 hover:bg-gray-50"
                  >
                    {copied === action.id ? (
                      <span className="text-emerald-600">✓ Copied</span>
                    ) : (
                      <>
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        Jira
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => toggleStatus(action)}
                    className="btn-secondary bg-white text-gray-500 border-gray-300 hover:bg-gray-50"
                  >
                    {statusCfg.nextLabel}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
