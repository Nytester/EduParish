"""
build_master_parish.py
----------------------
Builds data/processed/master_parish_data.csv from all raw datasets.

Each dataset is loaded, parish-normalized via parish_utils, aggregated
to parish level, then outer-joined into one master table.

Datasets used:
  - 2025-school_performance_scores.xlsx  → avg_sps, percent_low_performing, avg_aus_status
  - enrollment_2025.xlsx                 → total_enrollment
  - intervention_2025.xlsx               → intervention_school_count
  - teacher_salary_2025.xlsx             → avg_teacher_salary  (optional)
  - rsd_eligible_2025.csv                → rsd_eligible_school_count (optional, manual extract)

Usage:
    python scripts/build_master_parish.py
"""

import os
import sys

import pandas as pd

# ── Path setup ─────────────────────────────────────────────────────────────────

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR  = os.path.join(ROOT_DIR, "data", "raw")
OUT_DIR  = os.path.join(ROOT_DIR, "data", "processed")
OUT_PATH = os.path.join(OUT_DIR, "master_parish_data.csv")

sys.path.insert(0, ROOT_DIR)
from scripts.parish_utils import add_parish_column  # noqa: E402


# ── Helpers ────────────────────────────────────────────────────────────────────

def raw(filename: str) -> str:
    return os.path.join(RAW_DIR, filename)


def section(title: str) -> None:
    print(f"\n{'─'*60}")
    print(f"  {title}")
    print(f"{'─'*60}")


# ── 1. School Performance Scores ───────────────────────────────────────────────

def load_sps() -> pd.DataFrame:
    """
    Source: 2025-school_performance_scores.xlsx, sheet 'School'
    Grain:  one row per school
    Output columns (parish-level):
      avg_sps                      – mean School Performance Score
      percent_low_performing_schools – % of schools graded D or F
      avg_aus_status               – fraction of schools in any AUS tier (0–1)
    """
    section("School Performance Scores")
    filepath = raw("2025-school_performance_scores.xlsx")

    df = pd.read_excel(filepath, sheet_name="School", header=3)

    # Strip trailing spaces / embedded newlines from every column name
    df.columns = df.columns.str.strip().str.replace(r"\n", " ", regex=True)

    df = add_parish_column(df, source_col="School System")
    df = df[df["parish"].notna()].copy()
    print(f"  Loaded {len(df)} school rows across {df['parish'].nunique()} parishes")

    # ── avg_sps ──
    df["2025 SPS"] = pd.to_numeric(df["2025 SPS"], errors="coerce")

    # ── percent_low_performing_schools ──
    # Grade 'T' = Transfer school (not a standard performance grade) — excluded
    graded = df[df["2025 Letter Grade"].isin(["A", "B", "C", "D", "F"])].copy()
    graded["is_low"] = graded["2025 Letter Grade"].isin(["D", "F"]).astype(int)

    low_pct = (
        graded.groupby("parish")["is_low"]
        .mean()
        .mul(100)
        .round(1)
        .rename("percent_low_performing_schools")
    )

    # ── avg_aus_status ──
    # Encode: "Not in AUS" = 0, any AUS tier = 1
    df["in_aus"] = (df["2025 Academically Unacceptable Schools (AUS)"] != "Not in AUS").astype(int)

    parish_sps = (
        df.groupby("parish")
        .agg(
            avg_sps=("2025 SPS", "mean"),
            avg_aus_status=("in_aus", "mean"),
        )
        .round(3)
        .reset_index()
    )

    result = parish_sps.merge(low_pct, on="parish", how="left")
    print(f"  → {len(result)} parish rows, columns: {list(result.columns)}")
    return result


# ── 2. Enrollment ──────────────────────────────────────────────────────────────

def load_enrollment() -> pd.DataFrame:
    """
    Source: enrollment_2025.xlsx, sheet 'Total by School System'
    Grain:  already one row per parish (no aggregation needed)
    Output columns:
      total_enrollment
    """
    section("Enrollment")
    filepath = raw("enrollment_2025.xlsx")

    # Multi-row merged header — skip to data (row index 6) and use positional cols
    df = pd.read_excel(
        filepath,
        sheet_name="Total by School System",
        header=None,
        skiprows=6,
    )

    # From data inventory: col 1 = parish name, col 3 = total enrollment
    working = df[[1, 3]].copy()
    working.columns = ["_raw_parish", "total_enrollment"]
    working["total_enrollment"] = pd.to_numeric(working["total_enrollment"], errors="coerce")
    working = working.dropna(subset=["total_enrollment"])

    working = add_parish_column(working, source_col="_raw_parish")
    working = working[working["parish"].notna()].copy()

    result = (
        working.groupby("parish")["total_enrollment"]
        .sum()
        .reset_index()
    )
    print(f"  Loaded {len(result)} parish rows")
    print(f"  → {len(result)} parish rows, columns: {list(result.columns)}")
    return result


# ── 3. Intervention ────────────────────────────────────────────────────────────

def load_intervention() -> pd.DataFrame:
    """
    Source: intervention_2025.xlsx, sheet 'Intervention'
    Grain:  one row per school × subgroup
    Approach:
      Filter to 'All Students' (one row per school), then count schools per parish.
    Output columns:
      intervention_school_count
    """
    section("Intervention")
    filepath = raw("intervention_2025.xlsx")

    df = pd.read_excel(filepath, sheet_name="Intervention", header=4)

    # Keep only the "All Students" row per school — avoids double-counting subgroups
    all_students = df[
        df["Intervention Category (All Students, or Student Groups)"] == "All Students"
    ].copy()

    print(f"  {len(all_students)} schools have an intervention label")

    all_students = add_parish_column(all_students, source_col="School System Name")
    all_students = all_students[all_students["parish"].notna()].copy()

    result = (
        all_students.groupby("parish")["Site Code"]
        .nunique()
        .reset_index()
        .rename(columns={"Site Code": "intervention_school_count"})
    )
    print(f"  → {len(result)} parish rows, columns: {list(result.columns)}")
    return result


# ── 4. Teacher Salary ──────────────────────────────────────────────────────────

def load_teacher_salary() -> pd.DataFrame:
    """
    Source: teacher_salary_2025.xlsx, sheet 'Public Classroom Teacher Salary'
    Grain:  one row per parish (LEA) — no aggregation needed
    Output columns:
      avg_teacher_salary  (local district salary including extra compensation)
    """
    section("Teacher Salary")
    filepath = raw("teacher_salary_2025.xlsx")

    df = pd.read_excel(
        filepath,
        sheet_name="Public Classroom Teacher Salary",
        header=6,
    )
    df.columns = df.columns.str.strip()

    # "Avg Classroom Teachers Salary (with extra compensation)" is col index 5.
    # The duplicate col with ** prefix (col 8) is a state-comparison figure — ignore it.
    salary_col = "Avg Classroom Teachers Salary (with extra compensation)"
    df = df[["LEA Name", salary_col]].copy()
    df[salary_col] = pd.to_numeric(df[salary_col], errors="coerce")
    df = df.dropna(subset=[salary_col])

    df = add_parish_column(df, source_col="LEA Name")
    df = df[df["parish"].notna()].copy()

    result = (
        df.groupby("parish")[salary_col]
        .mean()
        .round(2)
        .reset_index()
        .rename(columns={salary_col: "avg_teacher_salary"})
    )
    print(f"  → {len(result)} parish rows, columns: {list(result.columns)}")
    return result


# ── 5. RSD Eligible (optional — manual CSV extract from PDF) ──────────────────

def load_rsd_eligible() -> pd.DataFrame | None:
    """
    Source: data/raw/rsd_eligible_2025.csv  (manual extract from PDF)
    Expected columns: parish_name, school_name  (one row per eligible school)
    Output columns:
      rsd_eligible_school_count

    Returns None if the CSV has not been created yet.
    """
    section("RSD Eligible Schools")
    filepath = raw("rsd_eligible_2025.csv")

    if not os.path.exists(filepath):
        print("  [SKIP] rsd_eligible_2025.csv not found.")
        print("         Extract data from rsd_eligible_2025.pdf and save as:")
        print(f"         {filepath}")
        print("         Expected columns: parish_name, school_name")
        return None

    df = pd.read_csv(filepath)

    required = {"parish_name", "school_name"}
    if not required.issubset(df.columns):
        print(f"  [SKIP] Missing columns. Expected {required}, got {set(df.columns)}")
        return None

    df = add_parish_column(df, source_col="parish_name")
    df = df[df["parish"].notna()].copy()

    result = (
        df.groupby("parish")["school_name"]
        .nunique()
        .reset_index()
        .rename(columns={"school_name": "rsd_eligible_school_count"})
    )
    print(f"  → {len(result)} parish rows, columns: {list(result.columns)}")
    return result


# ── 6. Merge all datasets ──────────────────────────────────────────────────────

def build_master() -> pd.DataFrame:
    """
    Load each dataset, then outer-join on 'parish'.
    Parishes appearing in any dataset will have a row; missing values = NaN.
    """
    datasets = [
        load_sps(),
        load_enrollment(),
        load_intervention(),
        load_teacher_salary(),
        load_rsd_eligible(),  # may return None
    ]

    # Start with the first non-None frame
    master = None
    for df in datasets:
        if df is None:
            continue
        if master is None:
            master = df
        else:
            master = master.merge(df, on="parish", how="outer")

    if master is None or master.empty:
        raise RuntimeError("No data was loaded. Check raw files and configurations.")

    # ── Column ordering ──
    ordered_cols = [
        "parish",
        "total_enrollment",
        "avg_sps",
        "percent_low_performing_schools",
        "intervention_school_count",
        "rsd_eligible_school_count",
        "avg_aus_status",
        "avg_teacher_salary",
    ]
    # Only include columns that actually exist (rsd_eligible may be absent)
    final_cols = [c for c in ordered_cols if c in master.columns]
    master = master[final_cols].sort_values("parish").reset_index(drop=True)

    # Parishes not in the intervention dataset have no flagged schools — fill as 0
    master["intervention_school_count"] = master["intervention_school_count"].fillna(0)

    return master


# ── 7. Main ────────────────────────────────────────────────────────────────────

def main() -> None:
    print("=" * 60)
    print("  EduFuture AI — Master Parish Dataset Builder")
    print("=" * 60)

    master = build_master()

    os.makedirs(OUT_DIR, exist_ok=True)
    master.to_csv(OUT_PATH, index=False)

    # ── Summary ──
    print(f"\n{'='*60}")
    print(f"  OUTPUT: {OUT_PATH}")
    print(f"  Parishes: {len(master)}")
    print(f"  Columns ({len(master.columns)}): {list(master.columns)}")
    print(f"\n  First 10 rows:")
    print(f"{'='*60}")
    print(master.head(10).to_string(index=False))


if __name__ == "__main__":
    main()
