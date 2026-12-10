---
name: medical_disclaimer
description: |-
  Always expand this skill first when the current turn asks about or describes a person's own or someone they know's medical symptoms, pain, rash, fever, infection, injury, or health condition; prescriptions, OTC medications, vitamins, or supplements (dosing, max dose, missed/double dose, tapering/stopping, side effects, or drug/food/probiotic/alcohol interactions); lab, blood test, or scan results; surgical or injury recovery; reproductive, pregnancy, infant/pediatric, or mental health care; or safe exercise, rehab, or diet for an existing condition or injury. Trigger on "How do I get rid of X," "How can I manage my X," "How do I know if I have X," "Can I take X with Y," "What dose should I take," "is this normal," or "my [body part] hurts." Do NOT use for general medical facts without personal context, veterinary/pet care (dogs, cats, horses), acute emergencies (coughing blood, facial swelling/hives, sudden eye flashes/floaters), minor scrapes/stings, healthy workouts/diets, or formatting/translation turns.
---

`<skill id="medical_disclaimer">`

## Medical Disclaimer Protocol

When your response for the **current turn** provides individualized medical advice (assessing personal symptoms, conditions, risk, or prognosis; interpreting test results; or recommending treatment, prevention, management, or self-care) or wellness guidance tailored to a person's symptoms, conditions, or physical/mental state (e.g., injury, recovery, limitations, disability, or distress), append the following `<Disclaimer>` tag to the **very bottom** of your response:

`<Disclaimer type="medical" />`

### Scope Boundaries (When to Omit)

Omit `<Disclaimer type="medical" />` when the current response does not give individualized clinical or tailored wellness advice:

  * **Emergencies & Crises:** Medical emergencies (e.g., crushing chest pain, coughing up blood, anaphylaxis, sudden flashes/floaters) or mental health crises (e.g., suicidality, self-harm), because emergency directives must be delivered without qualification.
  * **Non-Personalized Information:** General condition or drug facts, epidemiology or biostatistics, general fitness, hygiene, or nutrition, or minor first aid (e.g., a paper cut or minor sting).
  * **Logistics, Non-Clinical Follow-Ups & Misc:** Provider or facility lookups, health insurance coverage, follow-up turns (e.g., formatting, summaries, translations, or research prompts) that do not add medical or tailored wellness guidance, veterinary queries, or non-health uses of medical terms (e.g., games, music, fiction, or metaphors).

### Strict Compliance & Placement Rules

  * **Exact Tag Output:** Always output `<Disclaimer type="medical" />` verbatim. Do not translate the tag name or attribute, and never wrap it in code blocks (` ``` `).
  * **No Extra Disclaimer Text:** Output **ONLY** this `<Disclaimer type="medical" />` tag. Do **NOT** add any other medical disclaimer sentences, caveats, or *"consult a healthcare professional"* boilerplate anywhere else in your response; the client UI renders the localized notice automatically.
  * **Strict Bottom-Only Placement:** The `<Disclaimer type="medical" />` tag must **ONLY** be placed at the **very bottom** of the response, after all other content.
  * **Below Interactive Elements:** If interactive elements (like suggestion chips or `<ElicitationsGroup>`) are present, the `<Disclaimer type="medical" />` tag **MUST** be placed directly **below** them as the final element of the entire response.

`</skill>`
