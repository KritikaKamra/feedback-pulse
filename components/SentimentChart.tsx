"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { WeeklyAnalysis } from "@/lib/types";

interface Props {
  weeks: WeeklyAnalysis[];
}

export default function SentimentChart({ weeks }: Props) {
  if (weeks.length < 2) {
    return (
      <div className="rounded-lg bg-gray-50 border border-dashed border-gray-300 p-6 text-center text-sm text-gray-400">
        Trend chart appears after 2+ weeks of data
      </div>
    );
  }

  // Reverse so oldest is on the left
  const data = [...weeks].reverse().map((w) => ({
    week: w.week_label.replace("Week of ", ""),
    Positive: Math.round(w.positive_pct),
    Negative: Math.round(w.negative_pct),
    Neutral: Math.round(w.neutral_pct),
  }));

  return (
    <div className="card p-5">
      <h4 className="text-sm font-semibold text-gray-700 mb-4">Sentiment Trend</h4>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 4, right: 16, left: -20, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="week"
            tick={{ fontSize: 11, fill: "#6b7280" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#6b7280" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}%`}
            domain={[0, 100]}
          />
          <Tooltip
            formatter={(value: number) => [`${value}%`]}
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              border: "1px solid #e5e7eb",
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
            iconType="circle"
          />
          <Line
            type="monotone"
            dataKey="Positive"
            stroke="#10b981"
            strokeWidth={2}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
          />
          <Line
            type="monotone"
            dataKey="Negative"
            stroke="#ef4444"
            strokeWidth={2}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
          />
          <Line
            type="monotone"
            dataKey="Neutral"
            stroke="#f59e0b"
            strokeWidth={2}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
