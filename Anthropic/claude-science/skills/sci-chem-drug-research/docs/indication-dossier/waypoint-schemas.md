# Waypoint file schemas

The waypoint files of phases 1 to 4, `progress.json` and
`sources_evaluated.json` have the structures below; `research_output.json` and
the report are specified by the synthesis phase.

## progress.json (loop control)

```json
{
  "complete": false,
  "output_file": null,
  "current_phase": "meta_initialization",
  "iteration_notes": "What was accomplished this iteration"
}
```

When the dossier is complete:

```json
{
  "complete": true,
  "output_file": "indication_dossier_report.md",
  "current_phase": "synthesis"
}
```

## meta.json (phase 1, indication identity)

```json
{
  "indication_name": "...",
  "parent_indication": "... or null",
  "definition": "...",
  "icd_codes": ["K70", "..."],
  "aliases": ["..."],
  "is_standard_diagnosis": true,
  "notes": "Any caveats about this indication's status (not ICD-coded, novel, etc.)"
}
```

## epidemiology.json (phase 2, report section 1)

```yaml
{
  "subsections": {
    "diagnostic_criteria": {"content": "...", "sources": [...], "coverage": "covered|partial|missing"},
    "prevalence_incidence": {"content": "...", "sources": [...], "coverage": "..."},
    "demographics": {"content": "...", "sources": [...], "coverage": "..."},
    "natural_history": {"content": "...", "sources": [...], "coverage": "..."}
  },
  "gaps": ["unfillable gaps documented here"]
}
```

## biology_soc.json (phase 3, report sections 2 and 3)

```yaml
{
  "subsections": {
    "pathophysiology": {"content": "...", "sources": [...], "coverage": "..."},
    "biomarkers": {"content": "...", "sources": [...], "coverage": "..."},
    "approved_therapies": {"content": "...", "sources": [...], "coverage": "..."},
    "treatment_guidelines": {"content": "...", "sources": [...], "coverage": "..."},
    "unmet_need": {"content": "...", "sources": [...], "coverage": "..."}
  },
  "gaps": [...]
}
```

## regulatory_trials.json (phase 4, report sections 4 and 5)

```yaml
{
  "subsections": {
    "accepted_endpoints": {"content": "...", "sources": [...], "coverage": "..."},
    "fda_guidance": {"content": "...", "sources": [...], "coverage": "..."},
    "trial_parameters": {"content": "...", "sources": [...], "coverage": "..."},
    "landmark_trials": {"content": "...", "sources": [...], "coverage": "..."},
    "notable_failures": {"content": "...", "sources": [...], "coverage": "..."}
  },
  "trial_landscape": {
    "total_trials": 0,
    "by_phase": {"Phase 1": 0, "Phase 2": 0, "Phase 3": 0, "Phase 4": 0},
    "by_status": {"Recruiting": 0, "Completed": 0, "...": 0}
  },
  "gaps": [...]
}
```

## sources_evaluated.json (every source consulted)

```json
{
  "sources": [
    {"url": "...", "source_type": "...", "date_accessed": "...", "result": "success|failed|partial"}
  ]
}
```
