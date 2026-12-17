# Phase 1: indication identity

This phase runs first, or whenever `waypoints/meta.json` does not exist. It
resolves what the indication is and gathers the basic context every later phase
builds on. Complete it in a single pass.

1. Resolve the indication's identity with a web search on its name: the standard
   clinical definition if one exists, ICD-10 codes if any apply, common aliases
   and alternative names, and whether it is a recognized diagnostic entity,
   recording the answer and any caveat in `is_standard_diagnosis` and `notes`.
2. Establish the hierarchy: identify the parent indication (`additional_context`
   may name it), place the indication in the clinical taxonomy by therapy area
   and condition class, and note any cross-cutting classification.
3. Scan the trial landscape with the Clinical Trials connector's
   `search_trials`, with the indication as `condition` and `count_total` set,
   and record the total count and the distributions by phase and by status,
   which give a rough sense of how clinically mature the indication is. The
   answer's `total` is the count; for a distribution, repeat the call with
   `page_size` 1 and one `phase` value at a time (`PHASE1` to `PHASE4`), and
   likewise for the statuses the dossier reads (`RECRUITING`, `COMPLETED`,
   `TERMINATED`); a rough count needs no more. While the connector is not
   connected, take what a web search of ClinicalTrials.gov shows, and record in
   `notes` that the counts are rough.
4. Write `waypoints/meta.json` with the identity, and initialize  
   `waypoints/sources_evaluated.json`.
