# Phase 4: regulatory path and trials

This phase runs when `waypoints/biology_soc.json` exists and
`waypoints/regulatory_trials.json` does not. It establishes how clinical trials
are run in the indication: the endpoints regulators accept, the trials that
shaped the field, and the ones that failed. The report's sections 4 (Clinical
Endpoints and Regulatory Path) and 5 (Key Trials) draw on it.

Regulatory information varies with the indication's maturity, so say which case
applies: a well-established indication (IPF, MASH) has detailed FDA guidance, an
emerging one (sarcopenia) limited or none, and a novel one (ageing) no
regulatory framework at all.

1. For accepted endpoints, run a web search kept to the FDA's website for
   guidance specific to the indication
   (`"FDA guidance" "<indication>" clinical trial endpoints`), identify the
   primary endpoints used in successful registrational trials, and separate
   clinical endpoints, surrogate endpoints and patient-reported outcomes, noting
   any endpoint "reasonably likely to predict clinical benefit" for accelerated
   approval. If no FDA guidance exists, say so: the indication is in novel
   regulatory territory.
2. For regulatory precedents, search the FDA's website the same way for
   approval packages in the indication: which endpoints and trial designs led to
   approval, any breakthrough-therapy, fast-track or priority-review precedents,
   and relevant advisory-committee discussions or Complete Response Letters.
3. For trial design parameters, search Phase 3 trials with the Clinical Trials
   connector's `search_trials` (the indication as `condition`, `["PHASE3"]` as
   `phase`) and read off the patterns: typical enrollment targets, typical
   durations to the primary endpoint, and the common comparator arms (placebo,
   active comparator, standard of care); add per-patient cost estimates where
   the literature has them.
4. Identify the three to five landmark trials that most shaped current practice,
   preferring the ones that changed it over the merely recent, and record for
   each the NCT ID, drug, sponsor, phase, key results and effect on practice,
   searching the Clinical Trials and PubMed connectors. For sponsors active in
   the indication, fetch their `/investors/presentations` or `/pipeline` page
   with your web fetch tool, pull recent conference decks, and read their
   figures as the research standards say.
5. Identify the notable trial failures from PubMed reviews of failed approaches:
   the mechanism or approach each tested and why it failed, stated as a
   mechanism-level lesson for future trial design and not as the bare verdict
   that a drug didn't work.
6. Write `waypoints/regulatory_trials.json`, including the `trial_landscape`
   counts.
