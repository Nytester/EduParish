"""
simulate_parishes.py
--------------------
Reads data/processed/parish_scores.csv and produces
data/processed/parish_recommendations.csv.

For each parish, all three actions are simulated with context-aware impact
multipliers. The output includes every action ranked by improvement score,
not just the winner.

Actions and their context-aware effects
-----------------------------------------
improve_existing_schools
    need_score        × 0.80   (−20%)
    performance_score × (1.15 + 0.10 × (1 − perf/100))
        → ranges from ×1.15 (perf=100) to ×1.25 (perf=0)
        Rationale: lower-performing systems have more room to improve,
        so the same intervention produces a larger academic gain.

build_new_school
    capacity_pressure_score × (0.80 − 0.15 × capacity/100)
        → ranges from ×0.80 (capacity=0) to ×0.65 (capacity=100)
        Rationale: building new infrastructure relieves more pressure when
        the system is already overcrowded (higher existing pressure → bigger
        relief per unit investment).
    need_score × 0.95  (−5%)

expand_programs
    health_factor = (perf/100) × (1 − need/100)
    performance_score     × (1.10 + 0.10 × health_factor)
    system_strength_score × (1.10 + 0.05 × health_factor)
        Rationale: program expansion yields the most benefit in healthy
        systems — high performance and low need signal that the district
        has the administrative capacity to implement and sustain new programs.

Overall improvement formula
---------------------------
improvement =
    (need_reduction    × 0.40)
  + (performance_gain  × 0.30)
  + (capacity_relief   × 0.20)
  + (system_gain       × 0.10)

Priority decision rules (applied before final selection)
---------------------------------------------------------
Rules fire in order. A PRIORITY_BIAS bonus is added to that action's
biased score before comparison, without changing the reported improvement.

  Rule 1: need_score > 50            → prioritize improve_existing_schools
  Rule 2: capacity_pressure > 60     → prioritize build_new_school
  Rule 3: need < 20 AND perf > 70    → prioritize expand_programs

Output columns
--------------
parish, best_action, improvement_score, short_reason, ranked_actions_json

ranked_actions_json — JSON array of all three actions sorted by improvement
    descending. Each element: {action, improvement_score, reason}

Usage
-----
    python scripts/simulate_parishes.py
"""

import json
import os
import sys

import pandas as pd

# ── Paths ──────────────────────────────────────────────────────────────────────

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IN_PATH  = os.path.join(ROOT_DIR, "data", "processed", "parish_scores.csv")
OUT_DIR  = os.path.join(ROOT_DIR, "data", "processed")
OUT_PATH = os.path.join(OUT_DIR, "parish_recommendations.csv")

# ── Score thresholds ───────────────────────────────────────────────────────────

NEED_HIGH     = 30.0
NEED_MODERATE = 10.0
PERF_LOW      = 40.0
PERF_MODERATE = 70.0
CAPACITY_HIGH = 40.0
SYSTEM_STRONG = 65.0

# ── Priority rules ─────────────────────────────────────────────────────────────

PRIORITY_NEED_THRESHOLD     = 50.0
PRIORITY_CAPACITY_THRESHOLD = 60.0
PRIORITY_LOW_NEED_CEILING   = 20.0
PRIORITY_HIGH_PERF_FLOOR    = 70.0
PRIORITY_BIAS               = 2.0

SCORE_COLS = ["need_score", "performance_score", "capacity_pressure_score", "system_strength_score"]


# ── Helpers ────────────────────────────────────────────────────────────────────

def clamp(value: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, value))


# ── Context-aware action application ──────────────────────────────────────────

def apply_action(row: pd.Series, action: str) -> pd.Series:
    """
    Apply one action to a score row using context-aware multipliers.
    Returns a new Series with updated scores (original is untouched).

    All multipliers scale linearly with the current score context so that
    the model remains fully explainable — no black-box logic.
    """
    updated = row.copy()
    perf     = row["performance_score"]
    capacity = row["capacity_pressure_score"]
    need     = row["need_score"]

    if action == "improve_existing_schools":
        # Larger performance gain when performance is currently low
        perf_mult = 1.15 + 0.10 * (1.0 - perf / 100.0)
        updated["need_score"]        = clamp(need * 0.80)
        updated["performance_score"] = clamp(perf * perf_mult)

    elif action == "build_new_school":
        # Greater capacity relief when pressure is already high
        cap_mult = 0.80 - 0.15 * (capacity / 100.0)
        updated["capacity_pressure_score"] = clamp(capacity * cap_mult)
        updated["need_score"]              = clamp(need * 0.95)

    elif action == "expand_programs":
        # More benefit in high-performance, low-need (healthy) systems
        health_factor  = (perf / 100.0) * (1.0 - need / 100.0)
        perf_mult      = 1.10 + 0.10 * health_factor
        sys_mult       = 1.10 + 0.05 * health_factor
        updated["performance_score"]     = clamp(perf * perf_mult)
        updated["system_strength_score"] = clamp(row["system_strength_score"] * sys_mult)

    return updated


# ── Improvement scoring ────────────────────────────────────────────────────────

def compute_improvement(before: pd.Series, after: pd.Series) -> float:
    need_reduction   = before["need_score"]              - after["need_score"]
    performance_gain = after["performance_score"]        - before["performance_score"]
    capacity_relief  = before["capacity_pressure_score"] - after["capacity_pressure_score"]
    system_gain      = after["system_strength_score"]    - before["system_strength_score"]

    return round(
        need_reduction   * 0.40
        + performance_gain * 0.30
        + capacity_relief  * 0.20
        + system_gain      * 0.10,
        2,
    )


# ── Priority rules ─────────────────────────────────────────────────────────────

def get_priority_action(row: pd.Series) -> str | None:
    if row["need_score"]              > PRIORITY_NEED_THRESHOLD:     return "improve_existing_schools"
    if row["capacity_pressure_score"] > PRIORITY_CAPACITY_THRESHOLD: return "build_new_school"
    if row["need_score"] < PRIORITY_LOW_NEED_CEILING and row["performance_score"] > PRIORITY_HIGH_PERF_FLOOR:
        return "expand_programs"
    return None


# ── Reason generation ──────────────────────────────────────────────────────────

def generate_reason(row: pd.Series, action: str) -> str:
    """Plain-English explanation of why an action is (or is not) the top pick."""
    need     = row["need_score"]
    perf     = row["performance_score"]
    capacity = row["capacity_pressure_score"]
    system   = row["system_strength_score"]
    priority = get_priority_action(row)

    if action == "improve_existing_schools":
        if need > PRIORITY_NEED_THRESHOLD:
            return (f"Priority rule: need score {need:.0f}/100 exceeds crisis threshold — "
                    f"urgent school improvement required")
        elif need >= NEED_HIGH and perf < PERF_LOW:
            return (f"Critical: need {need:.0f}/100 with very low performance ({perf:.0f}/100) — "
                    f"existing schools require urgent support")
        elif need >= NEED_HIGH:
            return f"High need ({need:.0f}/100) signals systemic underperformance across existing schools"
        elif perf < PERF_LOW:
            return (f"Low performance ({perf:.0f}/100) with elevated need — "
                    f"improving existing schools yields the most impact")
        else:
            return (f"Moderate need ({need:.0f}/100) and below-average performance ({perf:.0f}/100) — "
                    f"school improvement offers the best return")

    elif action == "build_new_school":
        if capacity > PRIORITY_CAPACITY_THRESHOLD:
            return (f"Priority rule: enrollment pressure {capacity:.0f}/100 exceeds capacity threshold — "
                    f"new infrastructure needed before quality investments")
        elif capacity >= CAPACITY_HIGH:
            return (f"High enrollment pressure ({capacity:.0f}/100) — "
                    f"new infrastructure is the priority before quality improvements")
        elif capacity >= CAPACITY_HIGH * 0.5:
            return (f"Growing enrollment pressure ({capacity:.0f}/100) with moderate need ({need:.0f}/100) — "
                    f"capacity investment recommended")
        else:
            return (f"Building new capacity provides need reduction and some capacity relief "
                    f"({capacity:.0f}/100) — strongest combined improvement available")

    elif action == "expand_programs":
        rule_drove = (priority == action)
        if rule_drove and need < PRIORITY_LOW_NEED_CEILING and perf > PRIORITY_HIGH_PERF_FLOOR:
            return (f"Priority rule: low need ({need:.0f}/100) and strong performance ({perf:.0f}/100) — "
                    f"program expansion leverages a healthy system")
        elif need < NEED_MODERATE and perf >= PERF_MODERATE:
            return (f"Low need ({need:.0f}/100) and strong performance ({perf:.0f}/100) — "
                    f"program expansion builds on an already solid foundation")
        elif system >= SYSTEM_STRONG:
            return (f"Strong system capacity ({system:.0f}/100) with manageable need ({need:.0f}/100) — "
                    f"best leveraged through program expansion")
        elif perf < PERF_MODERATE and need < NEED_HIGH:
            return (f"Moderate performance ({perf:.0f}/100) with contained need ({need:.0f}/100) — "
                    f"targeted program expansion offers best leverage")
        else:
            return (f"Balanced profile (need {need:.0f}, perf {perf:.0f}) — "
                    f"program expansion maximizes performance and system strength")

    return f"Best available improvement (need={need:.0f}, perf={perf:.0f}, capacity={capacity:.0f})"


# ── Core simulation ────────────────────────────────────────────────────────────

ACTIONS = ["improve_existing_schools", "build_new_school", "expand_programs"]


def simulate_parish(row: pd.Series) -> dict:
    """
    Simulate all three actions for one parish.

    Returns a dict with:
      best_action, improvement_score, short_reason, ranked_actions_json
    """
    scores = row[SCORE_COLS]

    # Raw improvement score for each action (no bias)
    raw: dict[str, float] = {}
    for action in ACTIONS:
        after = apply_action(scores, action)
        raw[action] = compute_improvement(scores, after)

    # Biased scores for selection (bias does NOT appear in output)
    biased = raw.copy()
    priority = get_priority_action(scores)
    if priority:
        biased[priority] += PRIORITY_BIAS

    best = max(biased, key=biased.get)

    # Build full ranked list (sorted by true improvement, descending)
    ranked = sorted(
        [
            {
                "action":            action,
                "improvement_score": raw[action],
                "reason":            generate_reason(scores, action),
            }
            for action in ACTIONS
        ],
        key=lambda x: x["improvement_score"],
        reverse=True,
    )

    return {
        "best_action":        best,
        "improvement_score":  raw[best],
        "short_reason":       generate_reason(scores, best),
        "ranked_actions_json": json.dumps(ranked),
    }


# ── Main ───────────────────────────────────────────────────────────────────────

def main() -> None:
    print("=" * 60)
    print("  EduFuture AI — Parish Simulation Engine")
    print("=" * 60)

    if not os.path.exists(IN_PATH):
        print(f"\n[ERROR] Input not found: {IN_PATH}")
        print("  Run score_parishes.py first.")
        sys.exit(1)

    scores = pd.read_csv(IN_PATH)
    print(f"\n  Loaded {len(scores)} parishes")

    records = []
    for _, row in scores.iterrows():
        result = simulate_parish(row)
        records.append({"parish": row["parish"], **result})

    recs = (
        pd.DataFrame(records)
        .sort_values("improvement_score", ascending=False)
        .reset_index(drop=True)
    )

    os.makedirs(OUT_DIR, exist_ok=True)
    recs.to_csv(OUT_PATH, index=False)

    # ── Summary ──
    print(f"\n  Action distribution:")
    for action, count in recs["best_action"].value_counts().items():
        print(f"    {action:<30} {count} parishes")

    print(f"\n  improvement_score range: "
          f"{recs['improvement_score'].min():.2f} – {recs['improvement_score'].max():.2f}")

    print(f"\n  Top 10 parishes by improvement_score:")
    print(f"{'─' * 110}")
    print(
        recs.head(10)[["parish", "best_action", "improvement_score", "short_reason"]]
        .to_string(index=False, max_colwidth=65)
    )
    print(f"\n  Output → {OUT_PATH}")
    print(f"  Columns: {list(recs.columns)}")


if __name__ == "__main__":
    main()
