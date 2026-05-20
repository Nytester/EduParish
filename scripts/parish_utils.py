"""
parish_utils.py
---------------
Single source of truth for parish name normalization.

Every dataset in this project uses a different column name and spelling
for parishes. This module provides one function — normalize_parish() —
that maps any raw value to a clean canonical parish name (e.g. "East
Baton Rouge"), or returns None for statewide totals and unknown entities.

Usage:
    from scripts.parish_utils import normalize_parish, add_parish_column

    # Normalize a single value
    normalize_parish("East Baton Rouge Parish")  # → "East Baton Rouge"
    normalize_parish("City of Baker School District")  # → "East Baton Rouge"
    normalize_parish("State Totals")  # → None

    # Add a 'parish' column to a DataFrame in one call
    df = add_parish_column(df, source_col="School System")
"""

import pandas as pd

# ── 1. The 64 canonical Louisiana parish names ─────────────────────────────────
#
# These are the target values every raw name will be mapped to.
# Format: plain name, no " Parish" suffix.

CANONICAL_PARISHES: set[str] = {
    "Acadia", "Allen", "Ascension", "Assumption", "Avoyelles",
    "Beauregard", "Bienville", "Bossier", "Caddo", "Calcasieu",
    "Caldwell", "Cameron", "Catahoula", "Claiborne", "Concordia",
    "DeSoto", "East Baton Rouge", "East Carroll", "East Feliciana",
    "Evangeline", "Franklin", "Grant", "Iberia", "Iberville",
    "Jackson", "Jefferson", "Jefferson Davis", "LaSalle", "Lafayette",
    "Lafourche", "Lincoln", "Livingston", "Madison", "Morehouse",
    "Natchitoches", "Orleans", "Ouachita", "Plaquemines", "Pointe Coupee",
    "Rapides", "Red River", "Richland", "Sabine", "St. Bernard",
    "St. Charles", "St. Helena", "St. James", "St. John the Baptist",
    "St. Landry", "St. Martin", "St. Mary", "St. Tammany", "Tangipahoa",
    "Tensas", "Terrebonne", "Union", "Vermilion", "Vernon", "Washington",
    "Webster", "West Baton Rouge", "West Carroll", "West Feliciana", "Winn",
}


# ── 2. Direct lookup table ─────────────────────────────────────────────────────
#
# Maps every non-standard raw value → canonical parish name (or None).
#
# Rules used to build this table:
#   - City school districts → the parish they physically sit in
#   - Charter schools       → their host parish (based on school name/location)
#   - Statewide aggregates  → None (excluded from parish-level analysis)
#   - Truly unknown         → None
#
# Keys are stored lowercase so the lookup is case-insensitive.

_DIRECT_MAP: dict[str, str | None] = {

    # ── City / community school districts ──────────────────────────────────────
    "central community school district":    "East Baton Rouge",
    "city of baker school district":        "East Baton Rouge",
    "city of bogalusa school district":     "Washington",
    "city of monroe school district":       "Ouachita",
    "zachary community school district":    "East Baton Rouge",

    # ── Charter schools with clear parish affiliation ──────────────────────────
    "acadiana renaissance charter academy":                     "Lafayette",
    "advantage charter academy":                                "East Baton Rouge",
    "athlos academy of jefferson parish":                       "Jefferson",
    "avoyelles public charter school":                          "Avoyelles",
    "belle chasse academy":                                     "Plaquemines",
    "collegiate baton rouge":                                   "East Baton Rouge",
    "community school for apprenticeship learning, inc.":       "East Baton Rouge",
    "d'arbonne woods charter school":                           "Union",
    "delhi charter school":                                     "Richland",
    "delta charter group":                                      "Orleans",
    "discovery health sciences foundation":                     "East Baton Rouge",
    "ecole pointe-au-chien":                                    "Lafourche",
    "geo next generation high school":                          "East Baton Rouge",
    "geo prep academy of greater baton rouge":                  "East Baton Rouge",
    "geo prep mid-city of greater baton rouge":                 "Orleans",
    "howard school":                                            "Caddo",
    "iberville charter academy":                                "Iberville",
    "impact charter school":                                    "East Baton Rouge",
    "international school of louisiana":                        "Orleans",
    "jcfa lafayette":                                           "Lafayette",
    "jcfa-east":                                                "East Baton Rouge",
    "js clark leadership academy":                              "Orleans",
    "juvenile site":                                            None,
    "lafayette charter foundation":                             "Lafayette",
    "lake charles charter academy foundation, inc.":            "Calcasieu",
    "lake charles college prep":                                "Calcasieu",
    "lincoln preparatory school":                               "Lincoln",
    "louisiana key academy baton rouge":                        "East Baton Rouge",
    "louisiana key academy- caddo":                             "Caddo",
    "louisiana key academy- northshore":                        "St. Tammany",
    "louisiana school for math science & the arts":             "Natchitoches",
    "louisiana virtual charter academy":                        None,   # statewide online
    "lsu laboratory school":                                    "East Baton Rouge",
    "lycee francais de la nouvelle-orleans":                    "Orleans",
    "new harmony high institute":                               "Orleans",
    "new orleans center for creative arts":                     "Orleans",
    "new orleans military & maritime academy":                  "Orleans",
    "new vision learning academy":                              "East Baton Rouge",
    "northeast claiborne charter":                              "Claiborne",
    "pelican educational foundation- kenilworth science":       "East Baton Rouge",
    "recovery school district - baton rouge":                   "East Baton Rouge",
    "southern university lab school":                           "East Baton Rouge",
    "special school district":                                  None,   # statewide
    "st. landry primary school, incl.":                         "St. Landry",
    "the max charter school":                                   "East Baton Rouge",
    "third future schools - louisiana":                         None,
    "thrive academy":                                           "Orleans",
    "university view academy, inc. (frm la connections)":       None,
    "v. b. glencoe charter school":                             "Vermilion",
    "vermilion charter foundation, inc":                        "Vermilion",
    "willow charter academy":                                   "East Baton Rouge",

    # ── Statewide / aggregate rows (always excluded) ───────────────────────────
    "state of louisiana":   None,
    "state totals":         None,
    "type 2 charters":      None,
    "office of juvenile justice": None,
}


# ── 3. Core normalization function ────────────────────────────────────────────

def normalize_parish(raw: object) -> str | None:
    """
    Map any raw parish/district name to a canonical Louisiana parish name.

    Steps:
      1. Coerce to string, strip whitespace.
      2. Check _DIRECT_MAP (case-insensitive) for exact overrides.
      3. Strip common suffixes (" Parish", " Schools", etc.) and check
         against CANONICAL_PARISHES.
      4. Return None if no match found (statewide rows, unknown charters).

    Parameters
    ----------
    raw : any
        The raw value from a DataFrame cell (string, float NaN, etc.)

    Returns
    -------
    str | None
        Canonical parish name, or None if the value is not parish-level.

    Examples
    --------
    >>> normalize_parish("East Baton Rouge Parish")
    'East Baton Rouge'
    >>> normalize_parish("  ORLEANS PARISH  ")
    'Orleans'
    >>> normalize_parish("City of Baker School District")
    'East Baton Rouge'
    >>> normalize_parish("State Totals")
    None
    """
    if pd.isna(raw):
        return None

    cleaned = str(raw).strip()
    key = cleaned.lower()

    # Step 1: direct lookup (handles city districts, charters, statewide rows)
    if key in _DIRECT_MAP:
        return _DIRECT_MAP[key]

    # Step 2: strip known suffixes (case-insensitive), then check canonical set
    candidate = cleaned
    candidate_lower = cleaned.lower()
    for suffix in (
        " parish",
        " schools",
        " school district",
        " community school district",
        " city",
    ):
        if candidate_lower.endswith(suffix):
            candidate = candidate[: -len(suffix)].strip()
            break  # only strip one suffix

    if candidate in CANONICAL_PARISHES:
        return candidate

    # Step 3: case-insensitive fallback against canonical set
    candidate_lower = candidate.lower()
    for canon in CANONICAL_PARISHES:
        if canon.lower() == candidate_lower:
            return canon

    # No match — caller can decide how to handle (log, skip, etc.)
    return None


# ── 4. DataFrame helper ────────────────────────────────────────────────────────

def add_parish_column(df: pd.DataFrame, source_col: str) -> pd.DataFrame:
    """
    Add a 'parish' column to df by normalizing source_col.

    Rows that don't map to a known parish (statewide totals, unknown
    charters, etc.) get NaN in the 'parish' column. The original
    source_col is left untouched.

    Parameters
    ----------
    df : pd.DataFrame
    source_col : str
        Name of the column containing raw parish/district names.

    Returns
    -------
    pd.DataFrame
        Same DataFrame with a new 'parish' column inserted after source_col.

    Raises
    ------
    KeyError
        If source_col does not exist in df.
    """
    if source_col not in df.columns:
        raise KeyError(
            f"Column '{source_col}' not found. Available columns: {list(df.columns)}"
        )

    df = df.copy()
    df["parish"] = df[source_col].apply(normalize_parish)

    # Report anything that didn't resolve — helpful during development
    unresolved = df.loc[df["parish"].isna(), source_col].dropna().unique()
    if len(unresolved) > 0:
        print(f"  [parish_utils] {len(unresolved)} unresolved value(s) in '{source_col}':")
        for v in sorted(unresolved):
            print(f"    - {v!r}")

    return df


# ── 5. Quick smoke-test (run this file directly to verify) ─────────────────────

if __name__ == "__main__":
    test_cases = [
        # Standard parishes
        ("Acadia Parish",                           "Acadia"),
        ("East Baton Rouge Parish",                 "East Baton Rouge"),
        ("Orleans Parish",                          "Orleans"),
        ("St. John the Baptist Parish",             "St. John the Baptist"),
        ("  JEFFERSON PARISH  ",                    "Jefferson"),
        # City districts
        ("City of Baker School District",           "East Baton Rouge"),
        ("City of Bogalusa School District",        "Washington"),
        ("City of Monroe School District",          "Ouachita"),
        ("Central Community School District",       "East Baton Rouge"),
        ("Zachary Community School District",       "East Baton Rouge"),
        # Charters
        ("Louisiana Key Academy- Northshore",       "St. Tammany"),
        ("Recovery School District - Baton Rouge",  "East Baton Rouge"),
        ("Lycee Francais de la Nouvelle-Orleans",   "Orleans"),
        ("LSU Laboratory School",                   "East Baton Rouge"),
        # Statewide / unknown → None
        ("State Totals",                            None),
        ("State of Louisiana",                      None),
        ("Louisiana Virtual Charter Academy",       None),
        ("Special School District",                 None),
    ]

    passed = failed = 0
    for raw, expected in test_cases:
        result = normalize_parish(raw)
        status = "PASS" if result == expected else "FAIL"
        if status == "FAIL":
            print(f"  {status}: normalize_parish({raw!r}) → {result!r}  (expected {expected!r})")
            failed += 1
        else:
            passed += 1

    print(f"\n{passed} passed, {failed} failed out of {len(test_cases)} tests.")
