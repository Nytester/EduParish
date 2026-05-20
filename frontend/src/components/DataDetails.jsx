import React from "react";

const METRICS = [
  {
    key: "total_enrollment",
    label: "Total Enrollment",
    format: (v) => v?.toLocaleString() ?? "—",
    unit: "students",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    key: "avg_sps",
    label: "Avg School Performance",
    format: (v) => v?.toFixed(1) ?? "—",
    unit: "SPS score",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    key: "percent_low_performing_schools",
    label: "Low-Performing Schools",
    format: (v) => (v != null ? `${v.toFixed(1)}%` : "—"),
    unit: "of schools",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
    ),
  },
  {
    key: "intervention_school_count",
    label: "Intervention Schools",
    format: (v) => v ?? "—",
    unit: "schools",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    ),
  },
  {
    key: "avg_aus_status",
    label: "AUS Status (Avg)",
    format: (v) => (v != null ? v.toFixed(3) : "—"),
    unit: "index",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    key: "avg_teacher_salary",
    label: "Avg Teacher Salary",
    format: (v) => (v != null ? `$${Math.round(v).toLocaleString()}` : "—"),
    unit: "per year",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
];

function MetricRow({ metric, value }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-slate-50 last:border-0">
      <div className="flex items-center gap-2.5">
        <span className="text-slate-400">{metric.icon}</span>
        <span className="text-sm text-slate-600">{metric.label}</span>
      </div>
      <div className="text-right">
        <span className="text-sm font-semibold text-slate-900">{metric.format(value)}</span>
        <span className="text-xs text-slate-400 ml-1">{metric.unit}</span>
      </div>
    </div>
  );
}

export default function DataDetails({ parish }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm ring-1 ring-slate-100">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
        <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h10" />
        </svg>
        <h2 className="text-sm font-semibold text-slate-700">Raw Data Metrics</h2>
      </div>
      <div className="px-6 py-2">
        {METRICS.map((m) => (
          <MetricRow key={m.key} metric={m} value={parish?.[m.key]} />
        ))}
      </div>
    </div>
  );
}
