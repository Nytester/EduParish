from pathlib import Path

import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="EduFuture AI",
    description="Louisiana education decision-support platform",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ROOT = Path(__file__).resolve().parents[2]
MASTER_CSV = ROOT / "data" / "processed" / "master_parish_data.csv"

# ── Scoring ────────────────────────────────────────────────────────────────────

def _minmax(s: pd.Series) -> pd.Series:
    lo, hi = s.min(), s.max()
    if hi == lo:
        return pd.Series(0.5, index=s.index)
    return (s - lo) / (hi - lo)


def _score(s: pd.Series) -> pd.Series:
    return (_minmax(s) * 100).round(1)


def _compute_scores(df: pd.DataFrame) -> pd.DataFrame:
    out = pd.DataFrame()
    out["parish"] = df["parish"]
    out["need_score"] = _score(
        (
            _minmax(df["intervention_school_count"].fillna(0))
            + _minmax(df["percent_low_performing_schools"])
            + _minmax(df["avg_aus_status"])
        ) / 3 * 100
    )
    out["performance_score"] = _score(df["avg_sps"])
    out["capacity_pressure_score"] = _score(df["total_enrollment"])
    out["system_strength_score"] = _score(df["avg_teacher_salary"])
    return out


# ── Simulation ─────────────────────────────────────────────────────────────────

ACTIONS = {
    "improve_existing_schools": {"need_score": 0.80, "performance_score": 1.15},
    "build_new_school": {"capacity_pressure_score": 0.75, "need_score": 0.95},
    "expand_programs": {"performance_score": 1.10, "system_strength_score": 1.10},
}

SCORE_COLS = ["need_score", "performance_score", "capacity_pressure_score", "system_strength_score"]
PRIORITY_BIAS = 2.0


def _clamp(v: float) -> float:
    return max(0.0, min(100.0, v))


def _apply(row: dict, action: str) -> dict:
    updated = dict(row)
    for col, mult in ACTIONS[action].items():
        updated[col] = _clamp(row[col] * mult)
    return updated


def _improvement(before: dict, after: dict) -> float:
    return round(
        (before["need_score"] - after["need_score"]) * 0.4
        + (after["performance_score"] - before["performance_score"]) * 0.3
        + (before["capacity_pressure_score"] - after["capacity_pressure_score"]) * 0.2
        + (after["system_strength_score"] - before["system_strength_score"]) * 0.1,
        2,
    )


def _priority_action(row: dict) -> str | None:
    if row["need_score"] > 50:
        return "improve_existing_schools"
    if row["capacity_pressure_score"] > 60:
        return "build_new_school"
    if row["need_score"] < 20 and row["performance_score"] > 70:
        return "expand_programs"
    return None


def _reason(row: dict, action: str) -> str:
    need, perf, cap, sys = (
        row["need_score"], row["performance_score"],
        row["capacity_pressure_score"], row["system_strength_score"],
    )
    priority = _priority_action(row)

    if action == "improve_existing_schools":
        if need > 50:
            return f"Priority rule: need score {need:.0f}/100 exceeds crisis threshold — urgent school improvement required"
        elif need >= 30 and perf < 40:
            return f"Critical: need score {need:.0f}/100 with very low performance ({perf:.0f}/100) — existing schools require urgent support"
        elif need >= 30:
            return f"High need score ({need:.0f}/100) signals systemic underperformance across existing schools"
        elif perf < 40:
            return f"Low academic performance ({perf:.0f}/100) with elevated need — improving existing schools yields the most impact"
        else:
            return f"Moderate need ({need:.0f}/100) and below-average performance ({perf:.0f}/100) — school improvement offers the best return"

    elif action == "build_new_school":
        if cap > 60:
            return f"Priority rule: enrollment pressure {cap:.0f}/100 exceeds capacity threshold — new infrastructure needed before quality investments"
        elif cap >= 40:
            return f"High enrollment pressure ({cap:.0f}/100) — new infrastructure is the priority before quality improvements"
        else:
            return f"Need reduction and moderate capacity relief ({cap:.0f}/100) — building provides the strongest combined improvement"

    elif action == "expand_programs":
        if priority == action and need < 20 and perf > 70:
            return f"Priority rule: low need ({need:.0f}/100) and strong performance ({perf:.0f}/100) — program expansion leverages a healthy system"
        elif need < 10 and perf >= 70:
            return f"Low need ({need:.0f}/100) and strong performance ({perf:.0f}/100) — program expansion builds on an already solid foundation"
        elif sys >= 65:
            return f"Strong system capacity ({sys:.0f}/100) with manageable need ({need:.0f}/100) — best leveraged through program expansion"
        else:
            return f"Balanced profile (need {need:.0f}, performance {perf:.0f}) — program expansion maximizes both performance and system strength"

    return f"Best improvement score across all simulated actions (need={need:.0f}, perf={perf:.0f}, capacity={cap:.0f})"


def _recommend(row: dict) -> dict:
    raw = {a: _improvement(row, _apply(row, a)) for a in ACTIONS}
    biased = dict(raw)
    p = _priority_action(row)
    if p:
        biased[p] += PRIORITY_BIAS
    best = max(biased, key=biased.get)
    return {"best_action": best, "improvement_score": raw[best], "short_reason": _reason(row, best)}


# ── Data pipeline ──────────────────────────────────────────────────────────────

def _load_parishes() -> list[dict]:
    if not MASTER_CSV.exists():
        raise FileNotFoundError(f"Master CSV not found: {MASTER_CSV}")

    master = pd.read_csv(MASTER_CSV)
    scores = _compute_scores(master)

    merged = master.merge(scores.drop(columns=["parish"]), left_index=True, right_index=True)

    results = []
    for _, row in merged.iterrows():
        score_row = {c: row[c] for c in SCORE_COLS}
        rec = _recommend(score_row)
        results.append({**row.to_dict(), **rec})

    results.sort(key=lambda r: r["parish"])
    return results


# ── Routes ─────────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "ok", "message": "EduFuture AI API"}


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.get("/api/parishes")
def get_parishes():
    try:
        return _load_parishes()
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
