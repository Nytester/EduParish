import { useState, useMemo } from "react";

// ── Planning assumptions ────────────────────────────────────────────────────
const COST_PER_SCHOOL_IMPROVEMENT = 500_000;   // $500K per school intervention
const COST_PER_NEW_SCHOOL         = 25_000_000; // $25M per new school
const STUDENTS_PER_NEW_SCHOOL     = 500;        // assumed student capacity
const COST_PER_PROGRAM            = 1_000_000;  // $1M per program expansion
const MAX_EFFECTIVE_PROGRAMS      = 10;         // diminishing returns above this

// ── Action definitions ──────────────────────────────────────────────────────
const ACTIONS = [
  {
    key:               "improve_existing_schools",
    label:             "Improve Schools",
    desc:              "Targeted support and resources for underperforming schools",
    costBasis:         "$500K per school intervention",
    defaultInvestment: 2_500_000,
    sliderMax:         10_000_000,
    sliderStep:        100_000,
    active: "bg-indigo-600 text-white ring-indigo-600",
    bar:    "bg-indigo-400",
    thumb:  "#4f46e5",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    ),
  },
  {
    key:               "build_new_school",
    label:             "Build New School",
    desc:              "Expand infrastructure to relieve enrollment pressure",
    costBasis:         "$25M per new school (500 student capacity)",
    defaultInvestment: 25_000_000,
    sliderMax:         100_000_000,
    sliderStep:        1_000_000,
    active: "bg-emerald-600 text-white ring-emerald-600",
    bar:    "bg-emerald-400",
    thumb:  "#059669",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16M3 21h18M9 21V9m6 12V9M3 9l9-6 9 6" />
      </svg>
    ),
  },
  {
    key:               "expand_programs",
    label:             "Expand Programs",
    desc:              "Add career and academic programs to strengthen the system",
    costBasis:         "$1M per program expansion",
    defaultInvestment: 3_000_000,
    sliderMax:         20_000_000,
    sliderStep:        250_000,
    active: "bg-violet-600 text-white ring-violet-600",
    bar:    "bg-violet-400",
    thumb:  "#7c3aed",
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
];

const METRICS = [
  { key: "need_score",              label: "Need Score",        higherIsBad: true  },
  { key: "performance_score",       label: "Performance",       higherIsBad: false },
  { key: "capacity_pressure_score", label: "Capacity Pressure", higherIsBad: true  },
  { key: "system_strength_score",   label: "System Strength",   higherIsBad: false },
];

// ── Cost-based simulation logic ─────────────────────────────────────────────

function clamp(v) { return Math.max(0, Math.min(100, v)); }

function simulateScores(parish, action, investment) {
  const need       = parish.need_score              ?? 0;
  const perf       = parish.performance_score       ?? 0;
  const cap        = parish.capacity_pressure_score ?? 0;
  const sys        = parish.system_strength_score   ?? 0;
  const enrollment = Math.max(parish.total_enrollment ?? 1000, 1);
  const interventionCount = Math.max(parish.intervention_school_count ?? 1, 1);

  let n = need, p = perf, c = cap, s = sys;

  if (action === "improve_existing_schools") {
    const schoolsSupported = investment / COST_PER_SCHOOL_IMPROVEMENT;
    // What fraction of this parish's flagged schools does the investment cover
    const coverage = Math.min(schoolsSupported / interventionCount, 1.0);
    // Need drops by up to 30% when all intervention schools are covered
    n = clamp(need * (1 - 0.30 * coverage));
    // Performance gain is amplified when current performance is lower (more room to improve)
    const perfGainRate = 0.15 + 0.10 * (1 - perf / 100);
    p = clamp(perf * (1 + perfGainRate * coverage));

  } else if (action === "build_new_school") {
    const schoolsBuilt  = investment / COST_PER_NEW_SCHOOL;
    const studentsAdded = schoolsBuilt * STUDENTS_PER_NEW_SCHOOL;
    // Fraction of total enrollment offset by new seats (capped at 35%)
    const capacityFraction = Math.min(studentsAdded / enrollment, 0.35);
    // New schools also redistribute load from existing ones — 1.2× on capacity relief
    c = clamp(cap * (1 - capacityFraction * 1.2));
    // Minor need reduction from infrastructure investment
    n = clamp(need * (1 - capacityFraction * 0.15));

  } else if (action === "expand_programs") {
    const programsAdded  = investment / COST_PER_PROGRAM;
    // Healthy systems (high performance, low need) capture more value from expansion
    const health         = (perf / 100) * (1 - need / 100);
    const effectiveCount = Math.min(programsAdded, MAX_EFFECTIVE_PROGRAMS);
    p = clamp(perf * (1 + effectiveCount * (0.02 + 0.01 * health)));
    s = clamp(sys  * (1 + effectiveCount * (0.015 + 0.005 * health)));
  }

  return { need_score: n, performance_score: p, capacity_pressure_score: c, system_strength_score: s };
}

function computeImpact(before, after) {
  return (
    (before.need_score              - after.need_score)              * 0.40 +
    (after.performance_score        - before.performance_score)      * 0.30 +
    (before.capacity_pressure_score - after.capacity_pressure_score) * 0.20 +
    (after.system_strength_score    - before.system_strength_score)  * 0.10
  );
}

// ── Derived output stats ────────────────────────────────────────────────────

function getDerivedStats(action, investment, parish) {
  if (action === "improve_existing_schools") {
    const supported = Math.floor(investment / COST_PER_SCHOOL_IMPROVEMENT);
    const total     = parish.intervention_school_count ?? 0;
    const coverage  = total > 0
      ? Math.min(Math.round((supported / total) * 100), 100)
      : null;
    return [
      {
        label: "Schools supported",
        value: supported,
        unit:  "schools",
      },
      {
        label: "Intervention coverage",
        value: coverage != null ? `${coverage}%` : "N/A",
        unit:  total > 0 ? `of ${total} flagged` : "no flagged schools",
      },
    ];
  }

  if (action === "build_new_school") {
    const built    = investment / COST_PER_NEW_SCHOOL;
    const students = Math.round(built * STUDENTS_PER_NEW_SCHOOL);
    return [
      {
        label: "Schools built",
        value: built.toFixed(2),
        unit:  "schools",
      },
      {
        label: "New student capacity",
        value: students.toLocaleString(),
        unit:  "students",
      },
    ];
  }

  // expand_programs
  const programs  = Math.floor(investment / COST_PER_PROGRAM);
  const effective = Math.min(programs, MAX_EFFECTIVE_PROGRAMS);
  return [
    {
      label: "Programs added",
      value: programs,
      unit:  "programs",
    },
    {
      label: "Effective toward impact",
      value: effective,
      unit:  `of ${MAX_EFFECTIVE_PROGRAMS} max`,
    },
  ];
}

// ── Formatting ──────────────────────────────────────────────────────────────

function fmtDollar(v) {
  if (v === 0) return "$0";
  if (v >= 1_000_000) {
    const m = v / 1_000_000;
    return `$${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  return `$${(v / 1_000).toFixed(0)}K`;
}

// ── Sub-components ──────────────────────────────────────────────────────────

function MetricRow({ metric, before, after, barClass }) {
  const bv      = before ?? 0;
  const av      = after  ?? 0;
  const delta   = av - bv;
  const changed  = Math.abs(delta) > 0.05;
  const improved = metric.higherIsBad ? delta < 0 : delta > 0;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
          {metric.label}
        </span>
        <div className="flex items-center gap-1.5 text-sm">
          <span className="text-slate-400">{bv.toFixed(1)}</span>
          <svg className="w-3 h-3 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
          <span className="font-bold text-slate-800">{av.toFixed(1)}</span>
          {changed && (
            <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
              improved ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"
            }`}>
              {delta > 0 ? "+" : ""}{delta.toFixed(1)}
            </span>
          )}
        </div>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full bg-slate-300 rounded-full" style={{ width: `${Math.min(100, bv)}%` }} />
      </div>
      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            !changed ? "bg-slate-200" : improved ? barClass : "bg-red-300"
          }`}
          style={{ width: `${Math.min(100, av)}%` }}
        />
      </div>
    </div>
  );
}

// ── Main component ──────────────────────────────────────────────────────────

export default function ScenarioSimulator({ parish }) {
  const [action, setAction]         = useState("improve_existing_schools");
  const [investment, setInvestment] = useState(2_500_000);

  const sel = ACTIONS.find((a) => a.key === action);

  function handleActionChange(key) {
    setAction(key);
    setInvestment(ACTIONS.find((a) => a.key === key).defaultInvestment);
  }

  const after = useMemo(
    () => (parish ? simulateScores(parish, action, investment) : null),
    [parish, action, investment]
  );

  const impact = useMemo(
    () => (parish && after ? computeImpact(parish, after) : 0),
    [parish, after]
  );

  const derivedStats = useMemo(
    () => (parish ? getDerivedStats(action, investment, parish) : []),
    [action, investment, parish]
  );

  if (!parish) return null;

  const sliderPct = (investment / sel.sliderMax) * 100;

  return (
    <div className="bg-white rounded-2xl shadow-sm ring-1 ring-slate-100 overflow-hidden">

      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
        <svg className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        <h2 className="text-sm font-semibold text-slate-700">Strategic Scenario Planner</h2>
        <span className="ml-auto flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 ring-1 ring-emerald-200 px-2.5 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Live
        </span>
      </div>

      <div className="p-6 space-y-6">

        {/* ── Action selector ── */}
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
            Choose Intervention
          </p>
          <div className="grid grid-cols-3 gap-2">
            {ACTIONS.map((a) => (
              <button
                key={a.key}
                onClick={() => handleActionChange(a.key)}
                className={`flex flex-col items-center gap-2 px-2 py-3 rounded-xl text-xs font-medium ring-1 transition-all duration-150 ${
                  action === a.key
                    ? a.active
                    : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300"
                }`}
              >
                {a.icon}
                <span className="text-center leading-tight">{a.label}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-2 text-center">{sel.desc}</p>
        </div>

        {/* ── Planning assumptions panel ── */}
        <div className="bg-slate-50 rounded-xl p-4 ring-1 ring-slate-100">
          <div className="flex items-start gap-2.5">
            <svg className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-0.5">Planning Assumption</p>
              <p className="text-xs text-slate-500">{sel.costBasis}</p>
              <p className="text-[10px] text-slate-400 mt-1.5 italic leading-relaxed">
                Estimated planning figures for scenario comparison only — not exact forecasts.
              </p>
            </div>
          </div>
        </div>

        {/* ── Investment slider ── */}
        <div>
          <div className="flex items-baseline justify-between mb-3">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Investment Level
            </p>
            <span className="text-xl font-extrabold text-slate-900">
              {fmtDollar(investment)}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={sel.sliderMax}
            step={sel.sliderStep}
            value={investment}
            onChange={(e) => setInvestment(Number(e.target.value))}
            className="w-full h-2 rounded-full appearance-none cursor-pointer
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-5
              [&::-webkit-slider-thumb]:h-5
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:cursor-pointer
              [&::-webkit-slider-thumb]:shadow-md
              [&::-webkit-slider-thumb]:border-2
              [&::-webkit-slider-thumb]:border-white
              [&::-moz-range-thumb]:w-5
              [&::-moz-range-thumb]:h-5
              [&::-moz-range-thumb]:rounded-full
              [&::-moz-range-thumb]:border-2
              [&::-moz-range-thumb]:border-white
              [&::-moz-range-thumb]:cursor-pointer"
            style={{
              background: `linear-gradient(to right, ${sel.thumb} ${sliderPct}%, #e2e8f0 ${sliderPct}%)`,
            }}
          />

          {/* Thumb color must be set via inline style — Tailwind can't do runtime colors */}
          <style>{`
            input[type=range]::-webkit-slider-thumb { background-color: ${sel.thumb}; }
            input[type=range]::-moz-range-thumb     { background-color: ${sel.thumb}; }
          `}</style>

          <div className="flex justify-between text-xs text-slate-400 mt-1.5">
            <span>$0</span>
            <span>{fmtDollar(sel.sliderMax)}</span>
          </div>
        </div>

        {/* ── Derived outputs ── */}
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            What This Buys
          </p>
          <div className="grid grid-cols-2 gap-3">
            {derivedStats.map((stat) => (
              <div key={stat.label} className="bg-slate-50 rounded-xl px-4 py-3 ring-1 ring-slate-100">
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  {stat.label}
                </p>
                <p className="text-2xl font-extrabold text-slate-800 tabular-nums leading-none">
                  {stat.value}
                </p>
                <p className="text-xs text-slate-400 mt-1">{stat.unit}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Projected impact score ── */}
        <div className={`flex items-center gap-4 rounded-2xl px-5 py-4 ring-1 transition-colors ${
          investment === 0
            ? "bg-slate-50 ring-slate-100"
            : impact > 0
            ? "bg-emerald-50 ring-emerald-100"
            : "bg-slate-50 ring-slate-100"
        }`}>
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold uppercase tracking-wider ${
              impact > 0 && investment > 0 ? "text-emerald-600" : "text-slate-400"
            }`}>
              Projected Impact Score
            </p>
            <p className="text-xs text-slate-400 mt-0.5 truncate">
              Weighted improvement across all four metrics
            </p>
          </div>
          <p className={`text-4xl font-extrabold shrink-0 tabular-nums ${
            impact > 0 && investment > 0 ? "text-emerald-700" : "text-slate-300"
          }`}>
            {investment === 0
              ? "—"
              : `${impact > 0 ? "+" : ""}${impact.toFixed(2)}`}
          </p>
        </div>

        {/* ── Score changes ── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Score Changes
            </p>
            <div className="flex items-center gap-3 text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <span className="inline-block w-3 h-1.5 rounded-full bg-slate-300" /> Before
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block w-3 h-2 rounded-full bg-emerald-400" /> After
              </span>
            </div>
          </div>

          <div className="space-y-5">
            {METRICS.map((m) => (
              <MetricRow
                key={m.key}
                metric={m}
                before={parish[m.key]}
                after={after?.[m.key]}
                barClass={sel.bar}
              />
            ))}
          </div>
        </div>

        {/* Disclaimer */}
        <p className="text-xs text-slate-400 pt-1 border-t border-slate-50 leading-relaxed">
          Impact is computed from cost-based planning assumptions, not regression-derived predictions.
          Use for relative comparison across scenarios, not as an absolute forecast.
        </p>

      </div>
    </div>
  );
}
