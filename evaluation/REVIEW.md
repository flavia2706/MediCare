# Clinical Label Review Checklist (REVIEW.md)

> **Notice:** All reference labels in `evaluation/data/` are currently marked **`reviewed: false`** and **`label_source: "ESI v4 / MTS mapped framework (DRAFT)"`**. They represent synthetic vignettes aligned with published triage guidelines for computational evaluation, NOT verified human clinician gold standards.

This document serves as a standardized checklist for an emergency physician, triage nurse, or qualified medical student reviewing and validating triage labels.

---

## 1. Reviewer Qualifications & Metadata
Before reviewing cases, document:
- **Reviewer Name / ID:** ______________________________________
- **Clinical Role:** [ ] Emergency Medicine Physician [ ] Triage Nurse [ ] Medical Officer (PHC) [ ] Medical Student (Clinical Years)
- **Years of Clinical Experience:** ________
- **Primary Clinical Guidelines Used:** [ ] ESI v4 [ ] MTS (Manchester Triage System) [ ] CTAS [ ] Other: __________
- **Date of Review:** ____________________

---

## 2. Review Protocol

For each case in `evaluation/data/cases.dev.json` and `cases.test.json`:

1. **Verify Input Plausibility:**
   - [ ] Are the symptoms, severity, and duration consistent with real-world clinical presentations at an outpatient/primary care intake?
   - [ ] Is the patient's age and clinical vulnerability appropriately captured?

2. **Evaluate Reference Priority (`high`, `medium`, `low`):**
   - **`high` (Immediate / Emergent - ESI Level 1-2):**
     - Severe respiratory distress, active ischemic cardiac signs (chest pain with dyspnea/diaphoresis), stroke symptoms within therapeutic window, syncope in high-risk patients, active severe hemorrhage, acute shock.
     - *Question:* Does a delay in medical evaluation beyond 10–15 minutes risk permanent harm or death?
   - **`medium` (Urgent - ESI Level 3):**
     - Stable vital signs but requiring multiple hospital/PHC resources (e.g. IV hydration, laboratory work, radiography, multiple medications) or complex diagnostic workup. Examples: febrile illness with moderate pain, acute joint effusion, persistent vomiting with mild-to-moderate dehydration risk.
     - *Question:* Is the patient stable to wait 30–60 minutes, but definitively in need of physician evaluation and multi-step investigation?
   - **`low` (Semi-Urgent / Non-Urgent - ESI Level 4-5):**
     - Single or zero resources required. Stable, uncomplicated viral upper respiratory infection, mild localized sprain, mild tension headache, chronic mild rash, prescription refill.
     - *Question:* Could this patient safely wait in an outpatient queue or be managed with nurse-led standard protocol/self-care advice?

3. **Check for Triage Biases & Edge Cases:**
   - [ ] **Atypical presentations:** In geriatric and diabetic patients, myocardial infarction often presents without chest pain (e.g. isolated dyspnea, nausea, fatigue). Has high acuity been preserved?
   - [ ] **Pediatric vulnerability:** In infants (< 2 years) and young children (< 5 years), dehydration or respiratory decompensation can occur rapidly. Is pediatric vulnerability appropriately accounted for?
   - [ ] **Patient understatement ("mild" red flags):** When a patient reports "mild" severity but presents with chest pain, syncope, or focal neurological deficits, the label MUST remain `high` acuity.

4. **Documenting Adjustments:**
   If you disagree with a DRAFT label:
   - Update `reference_priority` to the validated priority.
   - Update `reference_rationale` citing the specific guideline paragraph or clinical reason.
   - Set `reviewed: true`.
   - Update `label_source` with your reviewer identifier and clinical guideline version.
