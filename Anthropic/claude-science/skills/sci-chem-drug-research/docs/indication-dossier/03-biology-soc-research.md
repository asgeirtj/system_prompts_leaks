# Phase 3: biology and standard of care

This phase runs when `waypoints/epidemiology.json` exists and
`waypoints/biology_soc.json` does not. It establishes the biology underlying the
population and how the patients are treated today. The report's sections 2
(Disease Biology) and 3 (Standard of Care) draw on it.

1. For pathophysiology, search PubMed for recent reviews of the disease
   mechanism and identify the key pathways, noting which are validated drug
   targets and which are emerging hypotheses. Aim for an analyst's understanding
   of why those pathways matter for therapy rather than textbook depth; for a
   multi-pathway condition, concentrate on the ones most relevant to
   intervention.
2. Cover the biomarkers: diagnostic (how the condition is confirmed), prognostic
   (what predicts progression) and pharmacodynamic (what measures drug effect).
   Note which are FDA-qualified and which exploratory, and connect each to its
   use in a clinical trial, since the biomarkers feed the endpoints in
   section 4.
3. For approved therapies, run a web search kept to the FDA's website for drugs
   approved in the indication and
   record each one's mechanism, approval year and key limitations; focus on the
   limitations, since they create the opportunity for a new therapy. Note
   whether each is approved for this indication or used off-label, identify the
   major drug classes and their line of therapy, and if nothing is approved, say
   so explicitly. Where openFDA can be reached, Drugs@FDA gives each drug's
   first approval in any indication (the application's `ORIG` submission with
   status `AP`; where this indication was added later, its approval year is that
   of the supplement that added it, which FDA's approval letter names), and
   the openFDA drug labels service gives its labelled indication and any boxed
   warning, which also settles whether a use is on the label. Open Targets lists
   the disease's drugs and clinical candidates by stage (by the disease's EFO or
   MONDO id, which a web search finds): check your list against it.
4. Find the specialty-society treatment guidelines (NCCN, AASLD, ATS/ERS, AGS
   and the like) with a web search: the current standard-of-care algorithm, how
   US and EU guidance differ where that is relevant, and recent changes with
   their implications.
5. State the unmet need: what current therapy fails to address, the populations
   existing treatments underserve, the gap between disease modification and
   symptom management, and the quality-of-life effects no current therapy
   addresses.
6. Write `waypoints/biology_soc.json`.
