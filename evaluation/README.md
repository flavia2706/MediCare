# Evaluation Dataset & Methodology Guide

## 1. Clinical Vignette Dataset Overview

The evaluation dataset contains **100 synthetic clinical cases** constructed specifically to assess clinical acuity prioritization in the MediGuide triage pipeline.

> **CRITICAL NOTICE — NOT CLINICALLY VERIFIED:**
> Every case in this dataset is synthetic and marked **`reviewed: false`** with **`label_source: "ESI v4 / MTS mapped framework (DRAFT)"`**. These draft reference labels are based on published clinical triage frameworks, but **have NOT been verified by an independent panel of licensed medical clinicians**. Do NOT use this dataset or system for real patient triage decisions without clinical validation.

### Schema Fidelity
All vignettes strictly adhere to MediGuide's live triage input schema (`PriorityAssessmentRequest` in `src/lib/geminiService.ts`):
- `patientAge`: Numeric age in years (covers age extremes from 1 to 90 years old).
- `symptoms`: Subset of symptoms selectable in `src/screens/SymptomScreen.tsx` (e.g. `Chest discomfort`, `Difficulty breathing`, `Fever`, `Cough`, `Weakness`, `Pain`, `Nausea`, `Headache`, `Joint swelling`, `Skin rash`, `Loss of consciousness`, `Stroke signs`, `Severe bleeding`, `Palpitations`, `Shortness of breath`).
- `severity`: Patient-reported severity (`'high' | 'moderate' | 'mild'`).
- `duration`: Symptom duration string matching UI options (`'< 12 hours'`, `'12 hours'`, `'1 day'`, `'2 days'`, `'3 days'`, `'> 3 days'`).
- `allergies`: Optional allergy notes.

---

## 2. Reference Triage Mapping Framework

Reference labels are mapped from the **Emergency Severity Index (ESI Version 4)** and **Manchester Triage System (MTS)** into MediGuide's 3-tier clinical priority scale:

| MediGuide Priority | ESI Level | MTS Category | Clinical Description & Operational Meaning | Example Presentation |
|---|---|---|---|---|
| **`high`** | Level 1 & Level 2 | Immediate (Red) & Very Urgent (Orange) | **Emergent / High Risk:** Immediate life threat, high risk of acute deterioration, altered mental status, severe pain/distress, or emergency red-flag conditions (e.g., ischemic chest pain, respiratory distress, acute stroke symptoms, active severe hemorrhage, syncope). Requires immediate physician assessment. | 58yo with chest discomfort and dyspnea; 2yo with severe dyspnea and fever. |
| **`medium`** | Level 3 | Urgent (Yellow) | **Urgent / Multi-Resource:** Stable vital signs but patient requires multiple diagnostic/therapeutic resources (e.g., blood work, IV fluids, plain radiography, parenteral medications) or careful medical workup. Can wait safely for brief periods (30–60 minutes). | 41yo with moderate fever and productive cough for 2 days; 27yo with severe headache and vomiting. |
| **`low`** | Level 4 & Level 5 | Standard (Green) & Non-Urgent (Blue) | **Semi-Urgent / Non-Urgent:** Patient requires 0 to 1 medical resource (e.g., physical examination, routine prescription refill, oral analgesia, basic wound dressing). Normal vital signs, no distress. Safe for routine queue. | 28yo with mild dry cough for 3 days; 35yo with mild chronic localized skin rash. |

---

## 3. Dataset Splits & Cryptographic Verification

The dataset was partitioned using a fixed deterministic linear congruential pseudo-random number generator (LCG) with seed `20261129` (defined in `evaluation/config.ts`):
- **Development Split (`evaluation/data/cases.dev.json`):** 30 cases (30%) — reserved exclusively for prompt engineering, rule tuning, and debugging.
- **Held-Out Test Split (`evaluation/data/cases.test.json`):** 70 cases (70%) — **strictly held-out**. Must NEVER be used for prompt tuning, few-shot examples, or heuristic rule adjustments.

### Cryptographic Checksums (SHA-256)
- **`cases.test.json` SHA-256:** `2154faa05acaa2f5b13720599e58633fc33d0a038500ccd02d5555560239e43f`
- **`cases.dev.json` SHA-256:** `47b50926b89427cf8cea1d039cae0eef369d8db193b6ea1497e05a4d3dcbf9bc`

Any modification to the held-out test split will invalidate this hash.

---

## 4. Systems Under Evaluation

The benchmark compares 4 distinct implementations across the exact same 70 held-out test cases:

1. **System A — Heuristic Rule Engine Only (`calculateRuleBasedPriority`)**:
   - Deterministic clinical rule algorithm evaluating age vulnerability, symptom counts, duration, severity, and critical combinations (e.g. respiratory + febrile, cardiac).
   - Zero credentials or network required.
2. **System B — AI Only (Cloud, No Safety Acuity Guard)**:
   - Direct raw inference with `gemini-3.5-flash-lite` without applying `applySafetyAcuityGuard`.
   - Measures what raw generative AI predicts on its own.
3. **System C — AI Only (On-Device, Gemini Nano)**:
   - On-device local execution via Chrome Prompt API (`LanguageModel`) without safety guard override.
   - Evaluates on-device edge capability under resource constraints.
4. **System D — Full Production Hybrid Pipeline**:
   - The real MediGuide runtime: `PREFER_ON_DEVICE` with cloud fallback + `applySafetyAcuityGuard` (guaranteeing that AI cannot de-escalate acuity below the rule baseline on red-flag conditions) + automatic heuristic fallback on JSON parse failure or network outage.

---

## 5. Evaluation Commands & Reproducibility

### A. Run Deterministic Rule Engine Baseline (System A)
Requires no credentials, no browser, and runs offline in Node.js:
```bash
npm run eval:rules
```
This evaluates System A against `evaluation/data/cases.test.json`, computes all metrics with 95% bootstrap confidence intervals, prints a summary table to stdout, and writes `evaluation/results/rules_baseline.json` and `evaluation/results/summary.md`.

### B. Run Cloud / On-Device / Hybrid Evaluation (Systems B, C, D)
Because Gemini Nano and Firebase AI Logic require a real browser environment with App Check and Chrome Prompt API flags, do not pretend to run them in a headless terminal.
1. Start the development server: `npm run dev`
2. Open Chrome (Chrome 139+ with `#prompt-api-for-gemini-nano-multimodal-input` enabled for on-device Nano).
3. Log in as staff or administrator.
4. Navigate to the `/evaluate` screen.
5. Select the target system (**System B**, **System C**, or **System D**).
6. Click **Run Evaluation**. The runner executes all 70 test cases sequentially through the live inference functions.
7. Click **Export Results JSON** to save the run file (e.g., `evaluation/results/system_D_run.json`).

### C. Score Any Exported Run File
To compute all metrics and confidence intervals on exported browser results:
```bash
npm run eval:score -- evaluation/results/system_D_run.json
```
