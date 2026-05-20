# Data Inventory — data/raw/

Last updated: 2026-04-20  
Inspected with: `pandas` + `openpyxl`

---

## Summary

| File | Type | Sheets | Grain | Parish/District Column |
|------|------|--------|-------|----------------------|
| `2025-school_performance_scores.xlsx` | Excel | 4 | School | `School System` |
| `enrollment_2025.xlsx` | Excel | 2 | Parish (sheet 1) / School (sheet 2) | `School System Name` |
| `intervention_2025.xlsx` | Excel | 1 | School × Subgroup | `School System Name` |
| `leap_assessment_2025.xlsx` | Excel | 2 | System or School × Subgroup × Subject | `School System/School Name` |
| `teacher_salary_2025.xlsx` | Excel | 1 | Parish (LEA) | `LEA Name` |
| `rsd_eligible_2025.pdf` | PDF | — | Unknown | TBD — needs manual extraction |

---

## 1. `2025-school_performance_scores.xlsx`

**Grain:** One row per school  
**Header row index:** 3 (rows 0–2 are title/disclaimer)  
**Parish column:** `School System` (e.g. `"Acadia Parish"`)

### Sheet: `School`
47 columns.

| Column | Notes |
|--------|-------|
| `Site Code` | Unique school identifier |
| `School` | School name |
| `School System` | **Parish/district name** |
| `School Type                                (Elementary, Middle, High, Combination)` | School level |
| `2025 Letter Grade ` | A–F letter grade (2025) |
| `2025 SPS ` | School Performance Score (2025) |
| `2024 Letter Grade ` | A–F letter grade (2024) |
| `2024 SPS ` | School Performance Score (2024) |
| `2025 K8 & High School Assessment Letter Grade Equivalent` | |
| `2025 K8 & High School Progress Letter Grade Equivalent` | |
| `2025 ACT Letter Grade Equivalent` | |
| `2025 Strength of Diploma Letter Grade Equivalent` | |
| `2025 Graduation Rate Letter Grade Equivalent` | |
| `2025 K8 & High School \nAssessment Index (includes ELPT progress points)` | |
| `2025 K8 & High School \nProgress Index` | |
| `2025 K8 Assessment Index (includes ELPT progress points)` | |
| `2025 K8 Progress Index` | |
| `2025 Dropout Credit Accumulation Index` | |
| `2025 K8 Interests & Opportunities Index` | |
| `2025 High School Assessment Index (Includes ELPT progress points)` | |
| `2025 High School Progress Index` | |
| `2025 ACT Index` | |
| `2025 High School Interests & Opportunities Index` | |
| `Strength of Diploma Index (2023-2024 and 2024-2025 Cohort)` | |
| `Cohort Graduation Rate Index  (Points Earned for Cohort Graduation Rate) (2023-2024 and 2024-2025  Cohort)` | |
| `Cohort Graduation Actual Rate  (2023-2024 and 2024-2025 Cohort)` | Graduation rate (%) |
| `2025 Top Gains Honoree` | Yes/No |
| `2025 Opportunity Honoree` | Yes/No |
| `2025 Academically Unacceptable Schools (AUS) ` | AUS status label |
| `2024 K8 & High School Assessment Letter Grade Equivalent` | |
| `2024 K8 & High School Progress Letter Grade Equivalent` | |
| `2024 ACT Letter Grade Equivalent` | |
| `2024 Strength of Diploma Letter Grade Equivalent` | |
| `2024 Graduation Rate Letter Grade Equivalent` | |
| `2024 K8 & High School \nAssessment Index (includes ELPT progress points)` | |
| `2024 K8 & High School \nProgress Index` | |
| `2024 K8 Assessment Index (includes ELPT progress points)` | |
| `2024 K8 Progress Index` | |
| `2024 Dropout Credit Accumulation Index` | |
| `2024 K8 Interests & Opportunities Index` | |
| `2024 High School Assessment Index (Includes ELPT progress points)` | |
| `2024 High School Progress Index` | |
| `2024 ACT Index` | |
| `2024 High School Interests & Opportunities Index` | |
| `Strength of Diploma Index (2022-2023 Cohort)` | |
| `Cohort Graduation Rate Index  (Points Earned for Cohort Graduation Rate) (2022-2023  Cohort)` | |
| `Cohort Graduation Actual Rate  (2022-2023 Cohort)` | |

### Sheet: `Alternative School`
35 columns. Same key columns (`Site Code`, `School`, `School System`) plus alternative-formula SPS/grade columns.

### Sheet: `Closed School`
24 columns. Same key columns; fewer index columns than the main sheet.

### Sheet: `Closed School Alt`
32 columns. Closed alternative schools.

---

## 2. `enrollment_2025.xlsx`

**Note:** Multi-row header (rows 3–4 are a merged header group). Data starts at row 6.

### Sheet: `Total by School System`
**Grain:** One row per parish/school system  
**Header row:** Built from rows 3–4 combined  
**Parish column:** Column index 1 = `School System Name` (e.g. `"Acadia Parish"`)

| Column (as reconstructed) | Notes |
|---------------------------|-------|
| `School System` | LEA numeric code (e.g. `001`) |
| `School System Name` | **Parish/district name** |
| `Sites Reporting` | Number of schools reporting |
| `Total Enrollment` | Total student count |
| `% Female` | |
| `% Male` | |
| `American Indian` | Student count |
| `Asian` | Student count |
| `Black` | Student count |
| `Hispanic` | Student count |
| `Hawaiian/Pacific Islander` | Student count |
| `White` | Student count |
| `Multiple Races (Non-Hispanic)` | Student count |
| `Minority` | Student count |
| `% Fully English Proficient` | |
| `% Limited English Proficiency` | |
| `Infants (Sp Ed)` | Grade-level enrollment |
| `Pre-School (Sp Ed)` | |
| `Pre-K (Reg Ed)` | |
| `Kindergarten` | |
| `Grade 1` through `Grade 12` | One column per grade |
| `Extension Academy` | |
| `% Economically Disadvantaged` | |

### Sheet: `Total by Site`
**Grain:** One row per school  
**Header row:** Built from rows 3–4 combined  
**Parish column:** Column index 1 = `School System Name`

Same demographic/enrollment columns as above, plus:

| Additional Column | Notes |
|-------------------|-------|
| `SIS Submit Site Code` | School-level SIS code |
| `Federal Reporting Site Code` | Federal site identifier |
| `Site Name` | School name |
| `Nonprofit Organization` | |
| `Charter Type` | |
| `School System Roll Up Type` | |
| `Physical Parish` | Physical location parish (useful for charters) |
| `Attendance Zone` | |
| `School Type` | e.g. `ELEMENTARY`, `MIDDLE / JUNIOR HIGH`, `HIGH SCHOOL` |

---

## 3. `intervention_2025.xlsx`

**Grain:** One row per school × subgroup  
**Header row index:** 4  
**Parish column:** `School System Name`  
**Sheet:** `Intervention`

| Column | Notes |
|--------|-------|
| `School System Code` | Numeric LEA code |
| `School System Name` | **Parish/district name** |
| `Site Code` | School identifier |
| `Site Name` | School name |
| `School Type (Elementary/ Middle, High, Combination)` | |
| `Intervention Category (All Students, or Student Groups)` | e.g. `All Students`, `Black or African American`, `Economically Disadvantaged` |
| `2025 Intervention Label*` | e.g. `Comprehensive Intervention Required`, `Urgent Intervention Needed`, `Urgent Intervention Required` |

> **Note:** Each school appears multiple times — once for "All Students" and once per applicable subgroup.

---

## 4. `leap_assessment_2025.xlsx`

**Grain:** One row per Summary Level × School System/School × Subgroup  
**Header row:** Multi-row (rows 3–5 span a 3-level merged header). Data starts at row 6.  
**Parish/School column:** `School System/School Name`  
**Summary Level values:** `State`, `School System` (parish), `School`

### Sheet: `LEAP Gr3-8`
**Subjects covered:** English Language Arts, Mathematics, Science, Social Studies, All Subjects

| Column (as reconstructed) | Notes |
|---------------------------|-------|
| `Summary Level` | `State` / `School System` / `School` |
| `School System/School Code` | LEA or site code |
| `School System/School Name` | **Parish or school name** |
| `Subgroup` | e.g. `Total Population`, `Black or African American`, `Economically Disadvantaged`, `White`, etc. |
| `English Language Arts % Assessed` | |
| `English Language Arts % Not Assessed` | |
| `Mathematics % Assessed` | |
| `Mathematics % Not Assessed` | |
| `Science % Assessed` | |
| `Science % Not Assessed` | |
| `Social Studies % Assessed` | |
| `Social Studies % Not Assessed` | |
| `All Subjects % Assessed` | |
| `All Subjects % Not Assessed` | |

### Sheet: `LEAP HS`
**Subjects covered:** English I, English II, Algebra I, Geometry, Biology, U.S. History, Civics, All Subjects

Same structure as Gr3-8 but subject columns differ:

| Column (as reconstructed) | Notes |
|---------------------------|-------|
| `Summary Level` | `State` / `School System` / `School` |
| `School System/School Code` | |
| `School System/School Name` | **Parish or school name** |
| `Subgroup` | Demographic group |
| `English I % Assessed` | |
| `English I % Not Assessed` | |
| `English II % Assessed` | |
| `English II % Not Assessed` | |
| `Algebra I % Assessed` | |
| `Algebra I % Not Assessed` | |
| `Geometry % Assessed` | |
| `Geometry % Not Assessed` | |
| `Biology % Assessed` | |
| `Biology % Not Assessed` | |
| `U.S. History % Assessed` | |
| `U.S. History % Not Assessed` | |
| `Civics % Assessed` | |
| `Civics % Not Assessed` | |
| `All Subjects % Assessed` | |
| `All Subjects % Not Assessed` | |

> **Note:** Values like `>=99` and `<=1` are suppressed/rounded per FERPA privacy rules. `NR` means fewer than 10 students in a subgroup.

---

## 5. `teacher_salary_2025.xlsx`

**Grain:** One row per parish (LEA)  
**Header row index:** 6  
**Parish column:** `LEA Name`  
**Sheet:** `Public Classroom Teacher Salary`

| Column | Notes |
|--------|-------|
| `School Year` | e.g. `2024` |
| `LEA ` | Numeric LEA code |
| `LEA Name` | **Parish/district name** (e.g. `Acadia Parish`) |
| `Head Count  (excluding sabbatical)` | Total teacher headcount |
| `Cum Full-Time Equivalent (FTE)` | FTE for local salary columns |
| `Avg Classroom Teachers Salary (with extra compensation)` | Including stipends/supplements |
| `Avg Classroom Teachers Salary (WITHOUT extra compensation)` | Base salary only |
| `Cum Full-Time Equivalent (FTE) ` | FTE for state salary columns (trailing space = separate column) |
| `**Avg Classroom Teachers Salary (with extra compensation) ` | State comparison figure |
| `Avg Classroom Teachers Salary (WITHOUT extra compensation) ` | State comparison figure |
| `**Ranking` | Statewide salary ranking |

---

## 6. `rsd_eligible_2025.pdf`

**Type:** PDF  
**Status:** Not yet extracted — requires manual review or a PDF parsing script.  
**Expected content:** Schools eligible for Recovery School District (RSD) takeover based on persistent academic underperformance.  
**Likely columns (TBD):** School name, parish, site code, eligibility status/criteria.

---

## Notes for Pipeline

- **Header complexity:** `enrollment_2025.xlsx` and `leap_assessment_2025.xlsx` use 2–3 merged header rows. The `build_master_parish.py` script will need custom `header=` and column-renaming logic for these files.
- **One-to-many rows:** `intervention_2025.xlsx` and `leap_assessment_2025.xlsx` have multiple rows per school (one per subgroup). Filter to `Intervention Category == "All Students"` or `Subgroup == "Total Population"` before aggregating to parish level.
- **LEAP summary levels:** Filter to `Summary Level == "School System"` to get pre-aggregated parish-level rows — no school-level aggregation needed.
- **Trailing spaces in column names:** `teacher_salary_2025.xlsx` has duplicate column names that differ only by trailing spaces. Handle with `df.columns = df.columns.str.strip()`.
