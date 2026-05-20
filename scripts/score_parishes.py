"""
score_parishes.py
-----------------
Reads data/processed/master_parish_data.csv and produces
data/processed/parish_scores.csv with four 0–100 scores per parish.

Scores
------
need_score
    How urgently a parish needs educational intervention.

    Formula (with economic disadvantage data present):
        need = 0.35 * scale(percent_low_performing_schools)
             + 0.25 * scale(percent_economically_disadvantaged)
             + 0.20 * scale(avg_aus_status)
             + 0.20 * scale(intervention_school_count)

    Fallback formula (economic disadvantage NOT available — current state):
        need = (1/3) * scale(percent_low_performing_schools)
             + (1/3) * scale(avg_aus_status)
             + (1/3) * scale(intervention_school_count)

    The fallback is used because no usable parish-level economic disadvantage
    rate was found in the 2025 raw datasets:
      - LEAP 2025: contains an "Economically Disadvantaged" subgroup, but only
        stores assessment participation rates, not the fraction of students who
        ARE economically disadvantaged.
      - Enrollment 2025: total counts by system — no economic breakout.
      - School Performance Scores 2025: no economic disadvantage column.
    When a `percent_economically_disadvantaged` column is added to
    master_parish_data.csv, this script will automatically switch to the
    full weighted formula.

performance_score
    Overall academic performance.  Input: avg_sps (higher → better).

capacity_pressure_score
    Operational scale / enrollment pressure.  Input: total_enrollment.

system_strength_score
    Proxy for teacher retention and system investment.  Input: avg_teacher_salary.

Scaling
-------
Every input is min-max scaled to [0, 1] across all parishes before weighting:

    scaled = (x − min) / (max − min)

Usage
-----
    python scripts/score_parishes.py
"""

import os
import sys

import pandas as pd

# ── Paths ──────────────────────────────────────────────────────────────────────

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IN_PATH  = os.path.join(ROOT_DIR, "data", "processed", "master_parish_data.csv")
OUT_DIR  = os.path.join(ROOT_DIR, "data", "processed")
OUT_PATH = os.path.join(OUT_DIR, "parish_scores.csv")

# Column name expected in master_parish_data.csv if economic disadvantage
# data is ever added (0–100, percent of students who are economically
# disadvantaged).
ECON_DIS_COL = "percent_economically_disadvantaged"


# ── Scaling helpers ────────────────────────────────────────────────────────────

def minmax(series: pd.Series) -> pd.Series:
    """
    Scale a Series to [0, 1] using min-max normalization.
    Returns 0.5 for every row if all values are identical (avoids NaN).
    """
    lo, hi = series.min(), series.max()
    if hi == lo:
        return pd.Series(0.5, index=series.index)
    return (series - lo) / (hi - lo)


def to_score(scaled: pd.Series) -> pd.Series:
    """Multiply a [0,1] scaled series by 100 and round to 1 decimal place."""
    return (scaled * 100).round(1)


# ── Scoring functions ──────────────────────────────────────────────────────────

def compute_need_score(df: pd.DataFrame) -> tuple[pd.Series, bool]:
    """
    Compute need_score using the best available formula.

    Returns (need_score_series, used_econ_disadvantage).
    The boolean flag is used by main() to report which formula was applied.

    Full formula (requires percent_economically_disadvantaged):
        need = 0.35 * s_low_perf
             + 0.25 * s_econ_dis
             + 0.20 * s_aus
             + 0.20 * s_intervention

    Fallback (equal-weight, 3 inputs):
        need = (1/3) * s_low_perf
             + (1/3) * s_aus
             + (1/3) * s_intervention
    """
    intervention = df["intervention_school_count"].fillna(0)

    s_low_perf    = minmax(df["percent_low_performing_schools"])
    s_aus         = minmax(df["avg_aus_status"])
    s_intervention = minmax(intervention)

    has_econ = ECON_DIS_COL in df.columns and df[ECON_DIS_COL].notna().any()

    if has_econ:
        s_econ = minmax(df[ECON_DIS_COL].fillna(0))
        combined = (
            0.35 * s_low_perf
            + 0.25 * s_econ
            + 0.20 * s_aus
            + 0.20 * s_intervention
        )
        return to_score(combined), True
    else:
        combined = (s_low_perf + s_aus + s_intervention) / 3
        return to_score(combined), False


def compute_performance_score(df: pd.DataFrame) -> pd.Series:
    """performance_score = scale(avg_sps) × 100.  Higher SPS → higher score."""
    return to_score(minmax(df["avg_sps"]))


def compute_capacity_pressure_score(df: pd.DataFrame) -> pd.Series:
    """capacity_pressure_score = scale(total_enrollment) × 100."""
    return to_score(minmax(df["total_enrollment"]))


def compute_system_strength_score(df: pd.DataFrame) -> pd.Series:
    """system_strength_score = scale(avg_teacher_salary) × 100."""
    return to_score(minmax(df["avg_teacher_salary"]))


# ── Main ───────────────────────────────────────────────────────────────────────

def main() -> None:
    print("=" * 60)
    print("  EduFuture AI — Parish Scoring Engine")
    print("=" * 60)

    if not os.path.exists(IN_PATH):
        print(f"\n[ERROR] Input file not found:\n  {IN_PATH}")
        print("  Run build_master_parish.py first.")
        sys.exit(1)

    df = pd.read_csv(IN_PATH)
    print(f"\n  Loaded {len(df)} parishes from master dataset")
    print(f"  Columns: {list(df.columns)}")

    scores = pd.DataFrame()
    scores["parish"] = df["parish"]

    need, used_econ = compute_need_score(df)
    scores["need_score"]              = need
    scores["performance_score"]       = compute_performance_score(df)
    scores["capacity_pressure_score"] = compute_capacity_pressure_score(df)
    scores["system_strength_score"]   = compute_system_strength_score(df)

    scores = scores.sort_values("need_score", ascending=False).reset_index(drop=True)

    os.makedirs(OUT_DIR, exist_ok=True)
    scores.to_csv(OUT_PATH, index=False)

    # ── Report ──
    formula_note = (
        "FULL formula (with economic disadvantage)" if used_econ
        else "FALLBACK formula (economic disadvantage not available — equal-weight 3-factor)"
    )
    print(f"\n  Need score formula: {formula_note}")

    print(f"\n  Score ranges:")
    for col in ["need_score", "performance_score", "capacity_pressure_score", "system_strength_score"]:
        lo  = scores[col].min()
        hi  = scores[col].max()
        med = scores[col].median()
        print(f"    {col:<32} min={lo:5.1f}  median={med:5.1f}  max={hi:5.1f}")

    print(f"\n  Top 10 by need_score:")
    print(f"{'─' * 70}")
    print(scores.head(10)[["parish", "need_score", "performance_score"]].to_string(index=False))
    print(f"\n  Output → {OUT_PATH}")


if __name__ == "__main__":
    main()
