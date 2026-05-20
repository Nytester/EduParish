import { useState, useMemo } from "react";
import { useParishData } from "./hooks/useParishData";
import Header from "./components/Header";
import LouisianaMap from "./components/LouisianaMap";
import ParishSelector from "./components/ParishSelector";
import ScoreCards from "./components/ScoreCards";
import RecommendationPanel from "./components/RecommendationPanel";
import ScenarioSimulator from "./components/ScenarioSimulator";
import DataDetails from "./components/DataDetails";

function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-slate-400">
      <svg className="w-8 h-8 animate-spin text-indigo-400" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
      </svg>
      <p className="text-sm">Loading parish data…</p>
    </div>
  );
}

function ErrorState({ error }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-red-500">
      <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
      <p className="text-sm font-medium">Failed to load data</p>
      <p className="text-xs text-red-400 max-w-sm text-center">
        {error?.message ?? "Unknown error. Make sure CSV files are in public/data/."}
      </p>
    </div>
  );
}

function TopPriorityCard({ data, selected, onSelect }) {
  const top5 = useMemo(
    () => [...(data ?? [])].sort((a, b) => (b.need_score ?? 0) - (a.need_score ?? 0)).slice(0, 5),
    [data]
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm ring-1 ring-slate-100 overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
        <svg className="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
        <h2 className="text-sm font-semibold text-slate-700">Top Priority Parishes</h2>
        <span className="ml-auto text-xs text-slate-400">by need score</span>
      </div>
      <div className="divide-y divide-slate-50">
        {top5.map((p, i) => {
          const isSelected = p.parish === selected;
          return (
            <button
              key={p.parish}
              onClick={() => onSelect(p.parish)}
              className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-colors ${
                isSelected
                  ? "bg-indigo-50"
                  : "hover:bg-slate-50"
              }`}
            >
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                i === 0 ? "bg-red-100 text-red-700"
                : i === 1 ? "bg-orange-100 text-orange-700"
                : "bg-amber-50 text-amber-700"
              }`}>
                {i + 1}
              </span>
              <span className={`text-sm font-medium flex-1 ${isSelected ? "text-indigo-700" : "text-slate-800"}`}>
                {p.parish} Parish
              </span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                (p.need_score ?? 0) >= 50
                  ? "bg-red-100 text-red-700"
                  : "bg-amber-100 text-amber-700"
              }`}>
                {(p.need_score ?? 0).toFixed(1)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[300px] gap-3 text-slate-400 p-8 text-center">
      <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5" />
      </svg>
      <p className="text-sm font-medium text-slate-500">Click a parish on the map</p>
      <p className="text-xs text-slate-400">Or use the dropdown to select a parish</p>
    </div>
  );
}

export default function App() {
  const { data, loading, error } = useParishData();
  const [selectedParish, setSelectedParish] = useState(null);

  const parishes     = data?.map((d) => d.parish) ?? [];
  const currentName  = selectedParish ?? null;
  const currentData  = data?.find((d) => d.parish === currentName) ?? null;

  return (
    <div className="min-h-screen bg-slate-50 font-sans flex flex-col">
      <Header />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6">
        {loading && <LoadingState />}
        {error   && <ErrorState error={error} />}

        {!loading && !error && data && (
          <div className="flex flex-col lg:flex-row gap-6 h-full">

            {/* ── Left column: map + selector ── */}
            <div className="lg:w-[52%] flex flex-col gap-4">
              <LouisianaMap
                data={data}
                selected={currentName}
                onSelect={setSelectedParish}
              />

              {/* Top priority parishes */}
              <TopPriorityCard data={data} selected={currentName} onSelect={setSelectedParish} />

              {/* Backup dropdown selector */}
              <div className="bg-white rounded-2xl shadow-sm ring-1 ring-slate-100 px-5 py-3.5">
                <ParishSelector
                  parishes={parishes}
                  selected={currentName ?? ""}
                  onChange={setSelectedParish}
                />
              </div>
            </div>

            {/* ── Right column: parish details ── */}
            <div className="lg:w-[48%] flex flex-col gap-5">
              {/* Parish name hero */}
              {currentData ? (
                <>
                  <div className="bg-white rounded-2xl shadow-sm ring-1 ring-slate-100 px-6 py-5 flex items-center gap-4">
                    <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-600 text-white shrink-0">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 leading-tight">
                        {currentName} Parish
                      </h2>
                      <p className="text-sm text-slate-500 mt-0.5">
                        Overview of education metrics and intervention recommendation
                      </p>
                    </div>
                  </div>

                  <ScoreCards parish={currentData} />
                  <RecommendationPanel parish={currentData} />
                  <ScenarioSimulator parish={currentData} />
                  <DataDetails parish={currentData} />
                </>
              ) : (
                <div className="bg-white rounded-2xl shadow-sm ring-1 ring-slate-100 flex-1">
                  <EmptyState />
                </div>
              )}
            </div>

          </div>
        )}
      </main>

      {!loading && !error && (
        <footer className="text-center text-xs text-slate-400 py-4">
          EduFuture AI · Built for Louisiana education stakeholders · Data sourced from Louisiana Department of Education
        </footer>
      )}
    </div>
  );
}
