# Phase 2: epidemiology

This phase runs when `waypoints/meta.json` exists and
`waypoints/epidemiology.json` does not. It characterizes the patient population:
how the patients are identified, how many there are, and what happens to them
over time.

Prefer systematic reviews and meta-analyses to individual studies throughout.
For a rare disease, smaller studies are acceptable with the evidence quality
noted. For a novel or non-standard indication, state plainly that epidemiology
data is limited and say what proxy data exists.

1. Find the consensus diagnostic criteria (EWGSOP2 for sarcopenia, GOLD for
   COPD) with a web search, establish how the population is identified
   clinically and distinguished from related populations, and note whether the
   criteria are evolving or contested. For a non-standard indication, document
   the proxy definitions that exist: research criteria, trial enrollment
   criteria, expert consensus.
2. For prevalence and incidence, search PubMed for recent systematic reviews and
   meta-analyses, and run a web search for CDC, WHO or national registry data.
   Capture global prevalence, US prevalence, incidence rates and trends over
   time; distinguish community-dwelling from clinical populations where
   relevant; and note whether the estimates come from large epidemiological
   studies or small single-center ones.
3. Record the demographics and risk factors: age distribution, sex differences,
   racial and ethnic disparities, key risk factors and comorbidities, and
   geographic variation where it is significant.
4. Describe the natural history: the typical course (acute or chronic,
   progressive or relapsing), staging systems if any, mortality and morbidity,
   and the inflection points in the trajectory where intervention matters most.
5. Write `waypoints/epidemiology.json`, with a coverage level on each
   subsection.
