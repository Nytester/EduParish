import React from "react";

export default function ParishSelector({ parishes, selected, onChange }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
      <label htmlFor="parish-select" className="text-sm font-semibold text-slate-600 whitespace-nowrap">
        Select Parish
      </label>
      <div className="relative">
        <select
          id="parish-select"
          value={selected}
          onChange={(e) => onChange(e.target.value)}
          className="appearance-none bg-white border border-slate-200 rounded-xl pl-4 pr-10 py-2.5 text-sm font-medium text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 cursor-pointer min-w-[220px]"
        >
          {parishes.map((p) => (
            <option key={p} value={p}>{p} Parish</option>
          ))}
        </select>
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-400">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </div>
      <span className="text-xs text-slate-400">{parishes.length} parishes loaded</span>
    </div>
  );
}
