import { useState } from "react";

const ACTION_LABELS = {
  improve_existing_schools: "Improve Existing Schools",
  build_new_school:         "Build New School",
  expand_programs:          "Expand Career Programs",
};

const ACTION_ICONS = {
  improve_existing_schools: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  ),
  build_new_school: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16M3 21h18M9 21V9m6 12V9M3 9l9-6 9 6" />
    </svg>
  ),
  expand_programs: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  ),
};

const ACTION_ICON_SM = {
  improve_existing_schools: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  ),
  build_new_school: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16M3 21h18M9 21V9m6 12V9M3 9l9-6 9 6" />
    </svg>
  ),
  expand_programs: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  ),
};

function parseRanked(raw) {
  if (!raw) return [];
  try {
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return [];
  }
}

const RANK_COLORS = [
  { badge: "bg-indigo-600 text-white",        bar: "bg-indigo-500", text: "text-indigo-700" },
  { badge: "bg-slate-200 text-slate-600",      bar: "bg-slate-300",  text: "text-slate-500" },
  { badge: "bg-amber-100 text-amber-700",      bar: "bg-amber-300",  text: "text-amber-600" },
];

export default function RecommendationPanel({ parish }) {
  const [showAll, setShowAll] = useState(false);

  if (!parish) return null;

  const action = parish.best_action ?? "—";
  const label  = ACTION_LABELS[action] ?? action.replace(/_/g, " ");
  const score  = typeof parish.improvement_score === "number" ? parish.improvement_score : parseFloat(parish.improvement_score) || 0;
  const reason = parish.short_reason ?? "No recommendation data available.";
  const icon   = ACTION_ICONS[action] ?? ACTION_ICONS["improve_existing_schools"];
  const ranked = parseRanked(parish.ranked_actions_json);
  const maxScore = ranked.length > 0 ? ranked[0].improvement_score : score;

  return (
    <div className="bg-white rounded-2xl shadow-sm ring-1 ring-slate-100 overflow-hidden">

      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
        <svg className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
        <h2 className="text-sm font-semibold text-slate-700">Recommended Intervention</h2>
      </div>

      {/* Top recommendation */}
      <div className="p-6 flex flex-col sm:flex-row gap-6">
        <div className="flex-1 flex items-start gap-4">
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 shrink-0">
            {icon}
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">Best Action</p>
            <p className="text-xl font-bold text-slate-900">{label}</p>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">{reason}</p>
          </div>
        </div>

        <div className="sm:w-40 flex flex-row sm:flex-col items-center justify-between sm:justify-center bg-emerald-50 rounded-2xl px-5 py-4 ring-1 ring-emerald-100 text-center gap-3 sm:gap-1">
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Impact</p>
          <p className="text-4xl font-extrabold text-emerald-700">{score.toFixed(2)}</p>
          <p className="text-xs text-emerald-500">Projected Impact Score</p>
        </div>
      </div>

      {/* All ranked actions */}
      {ranked.length > 1 && (
        <div className="px-6 pb-2">
          <button
            onClick={() => setShowAll((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors mb-3"
          >
            <svg className={`w-3.5 h-3.5 transition-transform ${showAll ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
            {showAll ? "Hide" : "Show"} all {ranked.length} ranked options
          </button>

          {showAll && (
            <div className="space-y-3 pb-2">
              {ranked.map((item, i) => {
                const c     = RANK_COLORS[i] ?? RANK_COLORS[2];
                const lbl   = ACTION_LABELS[item.action] ?? item.action.replace(/_/g, " ");
                const pct   = maxScore > 0 ? (item.improvement_score / maxScore) * 100 : 0;
                const sm_icon = ACTION_ICON_SM[item.action] ?? ACTION_ICON_SM["improve_existing_schools"];

                return (
                  <div key={item.action} className="bg-slate-50 rounded-xl p-4 ring-1 ring-slate-100">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${c.badge}`}>
                        {i + 1}
                      </span>
                      <span className="flex items-center gap-1.5 text-slate-500">{sm_icon}</span>
                      <span className="text-sm font-semibold text-slate-800 flex-1">{lbl}</span>
                      <span className={`text-sm font-bold ${c.text}`}>
                        {item.improvement_score.toFixed(2)}
                      </span>
                    </div>

                    {/* Impact bar */}
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden mb-2">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${c.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed">{item.reason}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Methodology note */}
      <div className="px-6 pb-5">
        <p className="text-xs text-slate-400 leading-relaxed border-t border-slate-50 pt-4">
          <span className="font-medium text-slate-500">Methodology:</span> Recommendation is based on
          intervention count, low-performing school percentage, AUS status, enrollment pressure, and
          teacher salary. Action impacts are context-aware: school improvement is amplified in
          lower-performing systems; capacity relief scales with current enrollment pressure; program
          expansion yields more in high-performing, low-need districts.
        </p>
      </div>
    </div>
  );
}
