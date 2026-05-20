# EduFuture AI — Model Methodology

## 1. Scoring Model

Four 0–100 scores are computed for every Louisiana parish from `master_parish_data.csv`.
All inputs are min-max normalized across all 64 parishes before weighting:

```
scaled = (x − min(x)) / (max(x) − min(x))
```

If all parishes share the same value for an input, that input is set to 0.5 (avoids divide-by-zero).

### 1a. Need Score

Measures how urgently a parish needs educational intervention.

#### Full formula (requires `percent_economically_disadvantaged`)

```
need_score =  0.35 × scale(percent_low_performing_schools)
            + 0.25 × scale(percent_economically_disadvantaged)
            + 0.20 × scale(avg_aus_status)
            + 0.20 × scale(intervention_school_count)
```

#### Fallback formula — currently active

Economic disadvantage data is **not available** in the 2025 raw datasets:

- **LEAP 2025** contains an "Economically Disadvantaged" subgroup but only records
  assessment *participation rates*, not the fraction of students who are economically
  disadvantaged.
- **Enrollment 2025** provides total counts by school system with no economic breakout.
- **School Performance Scores 2025** contains no economic disadvantage column.

Until `percent_economically_disadvantaged` is added to `master_parish_data.csv`
(e.g., from Free & Reduced Lunch eligibility data), the fallback is used:

```
need_score = (1/3) × scale(percent_low_performing_schools)
           + (1/3) × scale(avg_aus_status)
           + (1/3) × scale(intervention_school_count)
```

`score_parishes.py` detects the column automatically and switches to the full formula
when the data is present — no code changes required.

**Inputs:**
| Input | Source | Direction |
|---|---|---|
| `percent_low_performing_schools` | SPS 2025 (D/F graded schools) | higher → more need |
| `avg_aus_status` | SPS 2025 (fraction of schools in any AUS tier) | higher → more need |
| `intervention_school_count` | Intervention 2025 | higher → more need |

### 1b. Performance Score

```
performance_score = scale(avg_sps) × 100
```

Higher School Performance Score (SPS) → higher score. Range: 0 (worst) to 100 (best).

### 1c. Capacity Pressure Score

```
capacity_pressure_score = scale(total_enrollment) × 100
```

Largest parish by enrollment = 100. Proxy for operational strain and growth pressure.

### 1d. System Strength Score

```
system_strength_score = scale(avg_teacher_salary) × 100
```

Higher average teacher salary → stronger/better-resourced system. Proxy for teacher
retention and district investment capacity.

---

## 2. Simulation & Recommendation Engine

For each parish, all three interventions are simulated. Each simulation applies
**context-aware multipliers** to the current score state, then computes a weighted
improvement score. All three ranked results are stored in `ranked_actions_json`.

### 2a. Actions and Context-Aware Impacts

#### improve_existing_schools

```
need_score        ← need_score × 0.80
performance_score ← performance_score × (1.15 + 0.10 × (1 − performance_score / 100))
```

The performance multiplier ranges from **×1.25** (performance = 0) to **×1.15** (performance = 100).

**Rationale:** Lower-performing systems have more room to improve from targeted school
improvement. The same policy investment yields a larger academic gain where performance
is currently weakest.

#### build_new_school

```
capacity_pressure_score ← capacity_pressure_score × (0.80 − 0.15 × (capacity_pressure_score / 100))
need_score              ← need_score × 0.95
```

The capacity multiplier ranges from **×0.80** (capacity = 0, 20% reduction) to **×0.65**
(capacity = 100, 35% reduction).

**Rationale:** New infrastructure delivers more relief when the system is already
overcrowded — the marginal value of added capacity is higher under high pressure.

#### expand_programs

```
health_factor         = (performance_score / 100) × (1 − need_score / 100)

performance_score     ← performance_score     × (1.10 + 0.10 × health_factor)
system_strength_score ← system_strength_score × (1.10 + 0.05 × health_factor)
```

`health_factor` is 0 in a high-need, low-performance system and approaches 1 in a
low-need, high-performance system.

**Rationale:** Program expansion requires administrative bandwidth and a stable baseline.
Districts with low need and high performance can implement and sustain new programs more
effectively, capturing larger returns on the same investment.

### 2b. Overall Improvement Formula

```
improvement =  0.40 × need_reduction
             + 0.30 × performance_gain
             + 0.20 × capacity_relief
             + 0.10 × system_gain
```

Where each term measures movement in the **beneficial direction**:
- `need_reduction`    = before.need_score − after.need_score
- `performance_gain`  = after.performance_score − before.performance_score
- `capacity_relief`   = before.capacity_pressure_score − after.capacity_pressure_score
- `system_gain`       = after.system_strength_score − before.system_strength_score

All scores are clamped to [0, 100] after applying multipliers.

### 2c. Priority Decision Rules

Rules are evaluated in order before the final selection. When a rule fires, a bias bonus
(`PRIORITY_BIAS = 2.0`) is added to that action's score **for comparison only** — the
reported `improvement_score` always reflects the true unbiased value.

| Rule | Condition | Prioritized action |
|---|---|---|
| 1 (need crisis) | `need_score > 50` | `improve_existing_schools` |
| 2 (capacity crisis) | `capacity_pressure_score > 60` | `build_new_school` |
| 3 (healthy system) | `need_score < 20` AND `performance_score > 70` | `expand_programs` |

Only the first matching rule fires.

---

## 3. Output Columns

### parish_scores.csv

| Column | Description |
|---|---|
| `parish` | Parish name |
| `need_score` | 0–100, urgency of intervention need |
| `performance_score` | 0–100, academic performance level |
| `capacity_pressure_score` | 0–100, enrollment / operational pressure |
| `system_strength_score` | 0–100, teacher salary proxy for system health |

### parish_recommendations.csv

| Column | Description |
|---|---|
| `parish` | Parish name |
| `best_action` | Top recommended action key |
| `improvement_score` | Projected weighted improvement (unbiased) |
| `short_reason` | Plain-English explanation of the recommendation |
| `ranked_actions_json` | JSON array of all 3 actions sorted by improvement score descending |

#### ranked_actions_json schema

```json
[
  {
    "action": "improve_existing_schools",
    "improvement_score": 7.14,
    "reason": "Priority rule: need score 51/100 ..."
  },
  {
    "action": "expand_programs",
    "improvement_score": 2.29,
    "reason": "Balanced profile ..."
  },
  {
    "action": "build_new_school",
    "improvement_score": 1.05,
    "reason": "Building new capacity ..."
  }
]
```

---

## 4. Design Principles

- **No black-box ML.** Every multiplier is a linear function of observable scores.
  Any stakeholder can verify a recommendation by hand.
- **Explainable defaults.** Priority rules override close math calls (within 2 points)
  in favor of evidence-based intervention logic, and the reason field always says so.
- **Composable.** Adding economic disadvantage data only requires adding the column to
  `master_parish_data.csv`; the scoring formula switches automatically.
- **Score-relative, not absolute.** All scores are relative to the 2025 Louisiana parish
  distribution. A score of 50 means "middle of the current dataset," not an absolute standard.
