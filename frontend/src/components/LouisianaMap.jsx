import { useState, useMemo } from "react";
import DeckGL from "@deck.gl/react";
import { GeoJsonLayer } from "@deck.gl/layers";

const GEO_URL = "/data/louisiana_parishes.geojson";

function normalizeName(raw) {
  return (raw ?? "").replace(/\s+Parish$/i, "").trim();
}

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

// Blue → Amber → Red based on 0–100 need score
function scoreToRgba(score) {
  const s = Math.max(0, Math.min(100, score ?? 0));
  if (s <= 40) {
    const t = s / 40;
    return [lerp(219, 251, t), lerp(234, 191, t), lerp(254, 36, t), 200];
  }
  const t = (s - 40) / 60;
  return [lerp(251, 185, t), lerp(191, 28, t), lerp(36, 28, t), 220];
}

const INITIAL_VIEW = {
  longitude: -91.8,
  latitude: 30.85,
  zoom: 6.3,
  pitch: 52,
  bearing: -8,
};

// Elevation scale: need_score 0–100 → 0–80,000m (visually dramatic at zoom 6)
const ELEVATION_MULTIPLIER = 800;

export default function LouisianaMap({ data, selected, onSelect }) {
  const [hoverInfo, setHoverInfo] = useState(null);

  const scoreMap = useMemo(
    () => Object.fromEntries((data ?? []).map((d) => [d.parish, d.need_score ?? 0])),
    [data]
  );

  const layers = useMemo(
    () => [
      new GeoJsonLayer({
        id: "la-parishes-3d",
        data: GEO_URL,
        extruded: true,
        wireframe: true,
        pickable: true,
        autoHighlight: true,
        highlightColor: [129, 140, 248, 220],

        getElevation: (f) => {
          const name = normalizeName(f.properties.NAME);
          return (scoreMap[name] ?? 0) * ELEVATION_MULTIPLIER;
        },

        getFillColor: (f) => {
          const name = normalizeName(f.properties.NAME);
          if (name === selected) return [79, 70, 229, 255];
          return scoreToRgba(scoreMap[name] ?? 0);
        },

        getLineColor: (f) => {
          const name = normalizeName(f.properties.NAME);
          return name === selected
            ? [199, 210, 254, 255]   // indigo-200
            : [255, 255, 255, 55];
        },

        lineWidthMinPixels: 0.5,

        updateTriggers: {
          getFillColor:  [scoreMap, selected],
          getLineColor:  [selected],
          getElevation:  [scoreMap],
        },

        onClick: (info) => {
          if (info.object) onSelect(normalizeName(info.object.properties.NAME));
        },

        onHover: (info) => {
          if (info.object) {
            const name = normalizeName(info.object.properties.NAME);
            setHoverInfo({ name, score: scoreMap[name] ?? 0, x: info.x, y: info.y });
          } else {
            setHoverInfo(null);
          }
        },
      }),
    ],
    [scoreMap, selected, onSelect]
  );

  return (
    <div className="bg-slate-900 rounded-2xl overflow-hidden flex flex-col shadow-xl ring-1 ring-slate-700/60">

      {/* Header */}
      <div className="px-5 py-3.5 border-b border-slate-800 flex items-center gap-2 shrink-0">
        <svg className="w-4 h-4 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
        </svg>
        <h2 className="text-sm font-semibold text-slate-200">Louisiana Parishes — 3D Need Map</h2>

        {hoverInfo ? (
          <span className="ml-auto text-xs font-medium text-indigo-200 bg-indigo-900/50 ring-1 ring-indigo-700/60 px-2.5 py-1 rounded-full whitespace-nowrap">
            {hoverInfo.name} Parish &nbsp;·&nbsp; Need {hoverInfo.score.toFixed(1)}
          </span>
        ) : (
          <span className="ml-auto text-xs text-slate-500 hidden sm:block">
            Drag to rotate · Scroll to zoom · Click to select
          </span>
        )}
      </div>

      {/* 3D Canvas */}
      <div className="relative w-full bg-slate-950" style={{ height: "440px" }}>
        <DeckGL
          initialViewState={INITIAL_VIEW}
          controller={{ doubleClickZoom: false, touchRotate: true }}
          layers={layers}
          getCursor={({ isDragging, isHovering }) =>
            isDragging ? "grabbing" : isHovering ? "pointer" : "grab"
          }
          style={{ background: "#020617" }}
        />

        {/* Floating tooltip */}
        {hoverInfo && (
          <div
            className="absolute pointer-events-none z-20 bg-slate-800/95 backdrop-blur-sm text-white text-xs px-3 py-2.5 rounded-xl ring-1 ring-white/10 shadow-2xl"
            style={{
              left: Math.min(hoverInfo.x + 14, 360),
              top:  Math.max(hoverInfo.y - 62, 8),
            }}
          >
            <p className="font-semibold text-white text-sm">{hoverInfo.name} Parish</p>
            <p className="text-slate-400 mt-1">
              Need Score:{" "}
              <span className={`font-bold ${
                hoverInfo.score >= 50 ? "text-red-400"
                : hoverInfo.score >= 25 ? "text-amber-400"
                : "text-sky-300"
              }`}>
                {hoverInfo.score.toFixed(1)}
              </span>
            </p>
            <p className="text-slate-500 mt-0.5 text-[10px]">Click to load dashboard</p>
          </div>
        )}

        {/* Selected badge overlay */}
        {selected && (
          <div className="absolute bottom-3 left-3 z-20 bg-indigo-600/90 backdrop-blur-sm text-white text-xs font-semibold px-3 py-1.5 rounded-full ring-1 ring-indigo-400/40 shadow-lg flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-300 animate-pulse" />
            {selected} Parish selected
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="px-5 py-3 border-t border-slate-800 flex items-center gap-3 shrink-0">
        <span className="text-xs text-slate-500 whitespace-nowrap">Low need</span>
        <div
          className="flex-1 h-2 rounded-full"
          style={{ background: "linear-gradient(to right, #dbeafe, #fbbf24, #b91c1c)" }}
        />
        <span className="text-xs text-slate-500 whitespace-nowrap">High need</span>
        <span className="text-xs text-slate-700 ml-2 hidden sm:block">Height = need score</span>
      </div>
    </div>
  );
}
