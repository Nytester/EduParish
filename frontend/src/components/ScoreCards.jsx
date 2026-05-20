import React from "react";

const SCORE_CONFIG = [
  {
    key: "need_score",
    label: "Need Score",
    description: "Urgency of educational need",
    color: "red",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
    ),
    higherIsBad: true,
  },
  {
    key: "performance_score",
    label: "Performance Score",
    description: "Academic performance level",
    color: "emerald",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
    higherIsBad: false,
  },
  {
    key: "capacity_pressure_score",
    label: "Capacity Pressure",
    description: "System strain & overcrowding",
    color: "amber",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    higherIsBad: true,
  },
  {
    key: "system_strength_score",
    label: "System Strength",
    description: "Overall system resilience",
    color: "indigo",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    higherIsBad: false,
  },
];

const COLOR_MAP = {
  red: {
    bg: "bg-red-50",
    ring: "ring-red-100",
    icon: "bg-red-100 text-red-600",
    bar: "bg-red-400",
    text: "text-red-700",
    label: "text-red-500",
  },
  emerald: {
    bg: "bg-emerald-50",
    ring: "ring-emerald-100",
    icon: "bg-emerald-100 text-emerald-600",
    bar: "bg-emerald-400",
    text: "text-emerald-700",
    label: "text-emerald-500",
  },
  amber: {
    bg: "bg-amber-50",
    ring: "ring-amber-100",
    icon: "bg-amber-100 text-amber-600",
    bar: "bg-amber-400",
    text: "text-amber-700",
    label: "text-amber-500",
  },
  indigo: {
    bg: "bg-indigo-50",
    ring: "ring-indigo-100",
    icon: "bg-indigo-100 text-indigo-600",
    bar: "bg-indigo-400",
    text: "text-indigo-700",
    label: "text-indigo-500",
  },
};

function ScoreCard({ config, value }) {
  const c = COLOR_MAP[config.color];
  const score = value ?? 0;
  const pct = Math.min(100, Math.max(0, score));

  return (
    <div className={`rounded-2xl p-5 ring-1 ${c.bg} ${c.ring} flex flex-col gap-3`}>
      <div className="flex items-start justify-between">
        <div className={`rounded-xl p-2.5 ${c.icon}`}>{config.icon}</div>
        <span className={`text-3xl font-bold ${c.text}`}>
          {score.toFixed(1)}
        </span>
      </div>
      <div>
        <p className="font-semibold text-slate-800 text-sm">{config.label}</p>
        <p className="text-xs text-slate-500 mt-0.5">{config.description}</p>
      </div>
      <div className="mt-1">
        <div className="h-1.5 rounded-full bg-white/70 overflow-hidden">
          <div
            className={`h-full rounded-full ${c.bar} transition-all duration-700`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className={`text-xs mt-1 ${c.label}`}>
          {config.higherIsBad
            ? pct > 50 ? "High urgency" : "Moderate"
            : pct > 50 ? "Strong" : "Needs attention"}
        </p>
      </div>
    </div>
  );
}

export default function ScoreCards({ parish }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {SCORE_CONFIG.map((cfg) => (
        <ScoreCard key={cfg.key} config={cfg} value={parish?.[cfg.key]} />
      ))}
    </div>
  );
}
