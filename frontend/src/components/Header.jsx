import React from "react";

export default function Header() {
  return (
    <header className="bg-gradient-to-r from-indigo-900 to-indigo-700 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-6 py-5 flex items-center gap-4">
        <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 ring-1 ring-white/20 shrink-0">
          <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">EduFuture AI</h1>
          <p className="text-indigo-200 text-sm mt-0.5">
            A decision-support platform for Louisiana education investment and intervention planning
          </p>
        </div>
        <div className="ml-auto hidden sm:flex items-center gap-2 text-xs text-indigo-300 bg-white/10 rounded-full px-3 py-1.5 ring-1 ring-white/10">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Live Demo
        </div>
      </div>
    </header>
  );
}
