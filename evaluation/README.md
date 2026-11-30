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

### B. Verify Dataset Integrity
Recomputes SHA-256 hashes of test and dev splits and verifies line-ending normalization:
```bash
npm run eval:verify
```

### C. Exact Browser Procedure for Systems B, C, and D
Generative language models (cloud Gemini and on-device Gemini Nano) require real browser environments with user interactions, Chrome Prompt API capabilities, and App Check protection.

#### Prerequisites & Setup:
1. **Credentials & App Check Token:**
   - In `.env`, ensure Firebase credentials (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, etc.) are configured.
   - For local development, set `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=true` to enable Firebase App Check debug authentication.
2. **On-Device Gemini Nano Setup (System C):**
   - Use Google Chrome 139+ or Chrome Canary (Desktop).
   - Go to `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and set it to **Enabled**.
   - Relaunch Chrome.
   - Verify model download status in Chrome DevTools Console:
     ```javascript
     await LanguageModel.availability() // Must return "readily"
     ```
   - If it returns `"after-download"`, initialize download via the on-device model card or wait for Chrome component download to complete.
3. **Start Development Server:**
   ```bash
   npm run dev
   ```
4. **Log In to Evaluation Portal:**
   - Navigate to `http://localhost:5173`.
   - Log in with any staff or admin demo account:
     - Doctor: `doctor@phc.gov.in` / `doctor123`
     - Nurse: `nurse@phc.gov.in` / `nurse123`
     - Admin: `admin@phc.gov.in` / `admin123`
   - From the sidebar navigation, open **AI Evaluation** (`/evaluate`).

#### Running & Exporting:
1. **Choose Split:**
   - Use **Dev Split** for connectivity checks, prompt tuning, and latency measurement.
   - Switch to **Test Split** (70 held-out cases) for the official evaluation run.
2. **Select System Pipeline:**
   - **System B:** Forced `ONLY_IN_CLOUD` (Cloud AI only, raw output).
   - **System C:** Forced `ONLY_ON_DEVICE` (On-Device Nano only, raw output). If unavailable, halts with a clean error.
   - **System D:** Production `PREFER_ON_DEVICE` + `applySafetyAcuityGuard` + heuristic fallback.
3. **Execution Controls:**
   - Set inter-call pace delay (default 300ms) to avoid quota rate limits.
   - Use **Pause** / **Resume** if needed.
   - If network blips cause individual call failures, use **Retry Failed Cases**.
4. **Export Run Results:**
   - Click **Export Results JSON**.
   - Save the file directly into `evaluation/results/` (e.g., `evaluation/results/system_b_test_results.json`, `evaluation/results/system_c_test_results.json`, `evaluation/results/system_d_test_results.json`).

### D. Scoring & Multi-System Comparison Report
To score any individual run file and check validity:
```bash
npm run eval:score -- evaluation/results/system_d_test_results.json
```

To aggregate all valid runs, produce the multi-system comparison markdown, and update the README table:
```bash
# Generate comparison report across all results
npm run eval:report -- evaluation/results/*_results.json

# Update the results table in README.md automatically
npm run eval:report -- --update-readme evaluation/results/*_results.json
```

---

## 6. Run Order and Tuning Rule

> **Strict Evaluation Protocol:**
> 1. **Tune on Dev Split Only:** All prompt engineering, temperature calibration, and system adjustments must be conducted exclusively on `evaluation/data/cases.dev.json` (30 cases).
> 2. **Single Evaluation on Held-Out Test Split:** Once finalized, evaluate Systems B, C, and D on `evaluation/data/cases.test.json` (70 cases) **exactly once**.
> 3. **Report What Comes Out Honestly:** Report the exact empirical metrics produced on the test split, even if results expose failure modes, over-triage, or under-triage. Do not cherry-pick, prune, or re-tune based on held-out test feedback.

