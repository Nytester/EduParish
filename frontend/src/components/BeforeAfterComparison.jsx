import React from "react";

// Estimate projected improvements based on recommendation type
function projectOutcomes(parish) {
  const action = parish?.best_action ?? "";
  const improvementScore = parish?.improvement_score ?? 0;
  const boost = Math.min(improvementScore * 2, 20); // cap at 20 pts

  const base = {
    sps: parish?.avg_sps ?? 0,
    lowPerforming: parish?.percent_low_performing_schools ?? 0,
    interventionCount: parish?.intervention_school_count ?? 0,
    needScore: parish?.need_score ?? 0,
  };

  const actionBoosts = {
    improve_existing_schools: {
      sps: boost * 1.5,
      lowPerforming: -(boost * 0.8),
      interventionCount: -(Math.floor(boost / 5)),
      needScore: -(boost * 0.6),
    },
    build_new_school: {
      sps: boost * 0.8,
      lowPerforming: -(boost * 0.4),
      interventionCount: 0,
      needScore: -(boost * 0.4),
    },
    expand_programs: {
      sps: boost * 1.2,
      lowPerforming: -(boost * 0.5),
      interventionCount: -(Math.floor(boost / 8)),
      needScore: -(boost * 0.5),
    },
  };

  const deltas = actionBoosts[action] ?? actionBoosts["improve_existing_schools"];

  return {
    before: base,
    after: {
      sps: Math.min(150, base.sps + deltas.sps),
      lowPerforming: Math.max(0, base.lowPerforming + deltas.lowPerforming),
      interventionCount: Math.max(0, base.interventionCount + deltas.interventionCount),
      needScore: Math.max(0, base.needScore + deltas.needScore),
    },
  };
}

function ComparisonBar({ label, before, after, max, higherIsBad, unit = "" }) {
  const beforePct = Math.min(100, (before / max) * 100);
  const afterPct = Math.min(100, (after / max) * 100);
  const improved = higherIsBad ? after < before : after > before;
  const diff = after - before;
  const diffLabel =
    diff === 0 ? "No change" : `${diff > 0 ? "+" : ""}${diff.toFixed(1)}${unit}`;

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs font-medium text-slate-600">
        <span>{label}</span>
        <span
          className={`font-semibold ${
            improved ? "text-emerald-600" : diff === 0 ? "text-slate-400" : "text-red-500"
          }`}
        >
          {diffLabel}
        </span>
      </div>
      {/* Before bar */}
      <div>
        <p className="text-xs text-slate-400 mb-1">Now: {before.toFixed(1)}{unit}</p>
        <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-slate-300 rounded-full transition-all duration-700"
            style={{ width: `${beforePct}%` }}
          />
        </div>
      </div>
      {/* After bar */}
      <div>
        <p className="text-xs text-emerald-600 mb-1">Projected: {after.toFixed(1)}{unit}</p>
        <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              improved ? "bg-emerald-400" : "bg-amber-400"
            }`}
            style={{ width: `${afterPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function BeforeAfterComparison({ parish }) {
  if (!parish) return null;
  const { before, after } = projectOutcomes(parish);

  const ACTION_LABELS = {
    improve_existing_schools: "Improve Existing Schools",
    build_new_school: "Build New School",
    expand_programs: "Expand Career Programs",
  };

  const actionLabel =
    ACTION_LABELS[parish.best_action] ??
    (parish.best_action ?? "Recommended Action").replace(/_/g, " ");

  return (
    <div className="bg-white rounded-2xl shadow-sm ring-1 ring-slate-100">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
        <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
        <h2 className="text-sm font-semibold text-slate-700">
          Before vs After — <span className="text-indigo-600">{actionLabel}</span>
        </h2>
        <span className="ml-auto text-xs text-slate-400 bg-amber-50 px-2 py-0.5 rounded-full ring-1 ring-amber-100">
          Projected
        </span>
      </div>

      <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
        <ComparisonBar
          label="Avg School Performance Score"
          before={before.sps}
          after={after.sps}
          max={150}
          higherIsBad={false}
        />
        <ComparisonBar
          label="Low-Performing Schools"
          before={before.lowPerforming}
          after={after.lowPerforming}
          max={100}
          higherIsBad={true}
          unit="%"
        />
        <ComparisonBar
          label="Intervention School Count"
          before={before.interventionCount}
          after={after.interventionCount}
          max={Math.max(before.interventionCount * 2, 10)}
          higherIsBad={true}
        />
        <ComparisonBar
          label="Need Score"
          before={before.needScore}
          after={after.needScore}
          max={100}
          higherIsBad={true}
        />
      </div>

      <div className="px-6 pb-4">
        <p className="text-xs text-slate-400 italic">
          * Projected values are model estimates based on historical intervention outcomes and may vary.
        </p>
      </div>
    </div>
  );
}
