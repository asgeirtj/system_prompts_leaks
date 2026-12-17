# Phase 5: synthesis

Contents: when this phase runs; the report template; the procedure (load the
waypoints, write the report, check any figure, write `research_output.json`,
mark the dossier complete).

This phase runs when `waypoints/regulatory_trials.json` exists. It turns the
five waypoint files into the final Markdown report and a consolidated JSON for
downstream consumers, both written inside `waypoints/`.

## Report template

`waypoints/indication_dossier_report.md` follows this structure.

```markdown
# Indication Dossier: [Name]

**Definition**: [one-sentence clinical definition]
**ICD-10**: [codes, or "Not a standard diagnostic entity"]
**Parent Indication**: [parent name, or "Root"]

## 1. Population Definition & Epidemiology

### 1.1 Diagnostic Criteria
[How this population is identified. Consensus definitions, diagnostic criteria.
Note if criteria are evolving or non-standard.]

### 1.2 Prevalence & Incidence
[Global and US prevalence. Incidence trends. Data quality notes.]

### 1.3 Demographics & Risk Factors
[Age, sex, racial/ethnic distribution. Key risk factors and comorbidities.]

### 1.4 Natural History
[Disease course, progression, staging. Mortality data. Key inflection points.]

## 2. Disease Biology

### 2.1 Pathophysiology
[Key biological pathways. Validated vs. emerging therapeutic targets.]

### 2.2 Biomarkers
[Diagnostic, prognostic, pharmacodynamic. FDA-qualified vs. exploratory.
Connect to clinical trial utility.]

## 3. Standard of Care

### 3.1 Approved Therapies
[Approved drugs with mechanism, approval year, limitations.
Or: "No therapies are currently approved for this indication."]

### 3.2 Treatment Guidelines
[Current SOC algorithm. Specialty society recommendations.]

### 3.3 Unmet Need
[What current therapy fails to address. Disease modification gap.
Underserved populations.]

## 4. Clinical Endpoints & Regulatory Path

### 4.1 Accepted Endpoints
[FDA/EMA accepted primary endpoints. Surrogate vs. clinical.
Or: "No FDA guidance exists for this indication."]

### 4.2 Regulatory Precedents
[Key approvals, guidance documents, advisory committee discussions.]

### 4.3 Trial Design Parameters
[Typical trial sizes, durations, comparators, per-patient costs.
Based on Phase 3 trial patterns from ClinicalTrials.gov.]

## 5. Key Trials

### 5.1 Landmark Trials
[3-5 most important trials. For each: NCT ID, drug, results, impact.]

### 5.2 Notable Failures
[Significant failures and mechanism-level lessons learned.]

## Appendix: Sources

[Numbered list of every source consulted, grouped under bold subheadings by
source type. Numbering is continuous across groups. Title is the hyperlink;
accessed date closes the entry.]
```

## Procedure

1. Read `meta.json`, `epidemiology.json`, `biology_soc.json`,
   `regulatory_trials.json` and `sources_evaluated.json`.
2. Write `waypoints/indication_dossier_report.md` to the template, framed
   throughout from the patient population's perspective.
   - Sections 1 to 3 are narrative prose with inline citations and specific
     numbers (prevalence rates, trial sizes, approval years).
   - Section 4 mixes prose with tables for endpoint comparisons and trial
     parameters where they help.
   - Section 5 gives each trial a structured entry and connects it to lessons
     for future trial design.
   - Coverage status belongs in `research_output.json`; in the report, name only
     what is partial or missing and never label a section as covered.
   - Be explicit about gaps and data-quality limits. For a novel or
     non-standard indication a short regulatory section is correct, not a gap
     to fill.
3. Add a chart only where it shows a relationship or distribution that prose
   cannot, with a one-line caption naming the data source. After rendering,
   look at the image with whatever you have that shows you an image file, and
   check that it tells the reader something the surrounding prose does not,
   that the title, the axes with units and the legend are present and legible,
   and that the ticks and chart type fit the data (no fractional ticks on
   years, counts or categories, no misleading scale). If any check fails, or
   you cannot look at the image, delete the figure instead of regenerating it;
   a table carries the numbers.

4. Write `waypoints/research_output.json`:

```yaml
{
  "indication_name": "...",
  "parent_indication": "...",
  "meta": {...},
  "epidemiology": {...},
  "biology_soc": {...},
  "regulatory_trials": {...},
  "sources_evaluated": [...],
  "coverage_summary": {
    "epidemiology": {"covered": [...], "partial": [...], "missing": [...]},
    "biology_soc": {"covered": [...], "partial": [...], "missing": [...]},
    "regulatory_trials": {"covered": [...], "partial": [...], "missing": [...]}
  }
}
```

5. Only once the report file exists, write `waypoints/progress.json` with
   `complete` set to true, `output_file` to `indication_dossier_report.md` and
   `current_phase` to `synthesis`.
