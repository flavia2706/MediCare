# 🏥 MediGuide — Smart Healthcare & Triage Management System
## #BuildHybridAI 2026 Edition

[![React](https://img.shields.io/badge/React-18.x-blue.svg?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.x-38B2AC.svg?logo=tailwind-css)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%7C%20Auth%20%7C%20Functions-FFCA28.svg?logo=firebase)](https://firebase.google.com/)
[![Firebase AI Logic](https://img.shields.io/badge/Firebase%20AI%20Logic-Hybrid%20Inference-FF6F00.svg?logo=firebase)](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)

**MediGuide** is an intelligent, full-stack hospital management and clinical triage platform. Designed for rural Primary Health Centres (PHCs) and resource-constrained clinics, MediGuide streamlines patient onboarding, digital health cards (NFC/QR), queue prioritization, clinical records, and pharmacy dispensing.

All artificial intelligence in MediGuide is powered exclusively by **Firebase AI Logic** (`firebase/ai`), using a client-side hybrid inference architecture that prioritizes local on-device execution (Chrome Prompt API / Gemini Nano) with automatic cloud fallback to `gemini-3.5-flash-lite`.

---

## 🏆 What I Built During the Hackathon Period

For the **#BuildHybridAI 2026** hackathon, MediGuide was upgraded to a unified, production-ready Hybrid AI platform:

1. **Core Clinical Triage Migration to Firebase AI Logic (`src/lib/geminiService.ts`)**:
   - Migrated the application's primary clinical feature from legacy `@google/generative-ai` direct client calls to official **Firebase AI Logic (`firebase/ai`)**.
   - Removed client-side Gemini API key exposure entirely. All cloud-directed inference routes through `GoogleAIBackend` protected by Firebase App Check.
   - Configured `InferenceMode.PREFER_ON_DEVICE`: attempts local Gemini Nano execution first, seamlessly falling back to `gemini-3.5-flash-lite` in the cloud.
   - Implemented a **Clinical Safety Acuity Guard**: AI suggestions may only confirm or elevate triage priority, never de-escalate acuity below the deterministic rule baseline when red-flag emergency symptoms (chest pain, respiratory distress, stroke signs, severe bleeding, unconsciousness) are recorded. Note that this clinical safety guard strictly prevents de-escalation when red-flag symptoms are present; in the absence of red-flag symptoms, normal clinical discretion and AI evaluation apply.
   - Deterministic rule-based triage (`calculateRuleBasedPriority`) guarantees clinical continuity even when completely offline without an on-device model.

2. **MediGuide Hybrid Health Guide (`src/screens/HybridHealthGuideScreen.tsx`)**:
   - Built a dedicated patient and staff health education portal running on Firebase AI Logic.
   - Supports single-turn health inquiries with clear medical disclaimers and emergency guidance.
   - Integrated with pre-written offline health education resources when no network or AI engine is available.

3. **Inference Source Transparency (`src/components/InferenceSourceBadge.tsx`)**:
   - Built a runtime badge component that inspects the real SDK response metadata (`response.inferenceSource`).
   - Visibly distinguishes whether each assessment or response was computed **On-Device** (`ON_DEVICE`), in the **Cloud** (`IN_CLOUD`), or by the heuristic **Clinical Rule Engine** (`RULE_BASED`).

4. **On-Device Model Lifecycle Management (`src/components/HybridAIStatus.tsx`)**:
   - Implemented user-gesture-activated `initializeDeviceModel()` to download and load Gemini Nano in compliance with Chrome browser activation requirements.
   - Real-time download progress tracking with animated progress feedback.
   - Safe singleton pattern preventing duplicate initialization.

5. **Security & App Check Hardening (`src/lib/appCheck.ts`, `firestore.rules`)**:
   - Enforced Firebase App Check across all remote AI calls with reCAPTCHA v3 in production and development debug token generation.
   - Hardened Firestore security rules (`firestore.rules`) to restrict user profile writes to the authenticated owner (`request.auth.uid == userId`) and block unauthorized client elevation of the `role` field.

---

## 🧠 Hybrid Architecture & Routing

```
                         [ Patient / Staff Request ]
                                     │
                                     ▼
                     [ Firebase App Check Protection ]
                             (lib/appCheck.ts)
                                     │
                      [ Firebase AI Logic Service ]
                        (mode: PREFER_ON_DEVICE)
                                     │
                    ┌────────────────┴────────────────┐
                    ▼                                 ▼
         [ On-Device Chrome API ]           [ Cloud-Hosted Gemini ]
        (Gemini Nano / Prompt API)          (gemini-3.5-flash-lite)
         - Desktop Chrome 139+              - Firebase AI Logic backend
         - Zero latency & private           - High-capacity fallback
                    │                                 │
                    └────────────────┬────────────────┘
                                     │
                         (If offline / unavailable)
                                     ▼
                    [ Deterministic Clinical Rules ]
                    (calculateRuleBasedPriority)
                                     │
                                     ▼
                        [ Actual Inference Source ]
                     (result.response.inferenceSource)
                                     │
                                     ▼
                     [ UI: Verified Source Indicator ]
                     (ON_DEVICE | IN_CLOUD | RULE_BASED)
```

---

## 🛠️ Tech Stack

* **Frontend:** React 18, TypeScript 5, Vite 5
* **Styling & UI:** Tailwind CSS, Lucide Icons
* **Database & Auth:** Cloud Firestore (with multi-tab IndexedDB offline persistence), Firebase Authentication
* **AI Engine:** **Firebase AI Logic (`firebase/ai`)**
  * `GoogleAIBackend` targeting Gemini Developer API
  * `InferenceMode.PREFER_ON_DEVICE`
  * Cloud fallback model: `gemini-3.5-flash-lite`
  * Local model: Gemini Nano via Chrome Prompt API
* **Security:** Firebase App Check (reCAPTCHA v3 & Development Debug Provider)
* **Hardware Integrations:** Web NFC API, QR Code Scanner / Generator

---

## ⚖️ Running Locally / Judging Guide

### 1. Prerequisites & Environment Setup

Clone the repository and install dependencies:
```bash
npm install
```

Create a `.env` file in the project root (see `.env.example`):
```env
# Firebase Web App Configuration (from Firebase Console -> Project Settings)
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Optional: Firebase App Check reCAPTCHA v3 site key for production
# In local development, the App Check debug provider is used automatically
VITE_RECAPTCHA_SITE_KEY=
```

> **Note:** MediGuide does **not** require any standalone Gemini API keys in `.env`. All AI traffic is handled through the Firebase AI Logic SDK. If Firebase credentials are not yet configured, the application operates completely offline with its deterministic clinical rule engine.

### 2. Registering the App Check Debug Token (Local Development)

When running locally with `npm run dev`:
1. Open your browser's Developer Tools Console (`F12`).
2. The Firebase SDK will print a debug token:
   ```text
   [AppCheck] Development mode active. Register the debug token shown in console...
   AppCheck debug token: "XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"
   ```
3. Copy the token.
4. Go to **Firebase Console** -> **App Check** -> Select your Web App -> **Manage debug tokens**.
5. Paste the token and click **Save**. Your local environment is now authorized to call Firebase AI Logic endpoints.

### 3. How to Verify Both Inference Paths

#### Path A: On-Device Inference (`ON_DEVICE`)
1. **Browser Requirement:** Use **Desktop Chrome 139 or later** on Windows, macOS, or Linux.
2. **Enable Experimental Flag:**
   - Go to `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` -> Select **Enabled**.
   - Relaunch Chrome.
3. **Verify API Availability in DevTools:**
   - Open Chrome DevTools Console (`F12`) and run:
     ```javascript
     await LanguageModel.availability()
     ```
     Confirm the result returns `'readily'` (or `'after-download'` if currently downloading).
4. **Initialize in MediGuide:**
   - Navigate to the **Health Guide AI** screen or run triage.
   - Click the **Initialize Model** button in the Hybrid AI Status card to trigger `initializeDeviceModel()` via a user gesture.
5. **Observation:**
   - Run a triage assessment or health query.
   - The badge displays **On-device inference** with a teal CPU icon (`inferenceSource: ON_DEVICE`).

#### Path B: Cloud Fallback Inference (`IN_CLOUD`)
1. Open MediGuide in any browser (standard Chrome without flags, Firefox, Edge, Safari).
2. Run a clinical triage assessment from **Record Symptoms** -> **Assess Priority with AI** or ask a question in **Health Guide AI**.
3. **Observation:**
   - The SDK automatically routes to `gemini-3.5-flash-lite` in the cloud.
   - The badge displays **Cloud inference (Firebase AI Logic)** with a blue cloud icon (`inferenceSource: IN_CLOUD`).

#### Path C: Offline Rule-Based Fallback (`RULE_BASED`)
1. Disconnect your internet connection (or toggle offline mode).
2. Run a clinical triage assessment.
3. **Observation:**
   - If the on-device model is not available, the deterministic heuristic rule engine calculates patient acuity safely.
   - The badge displays **Clinical Rule Engine** with a shield icon (`inferenceSource: RULE_BASED`).

---

## 🔬 Clinical Evaluation & Rigor (Hackathon Evaluation Benchmark)

MediGuide’s clinical triage capability has been evaluated via a reproducible benchmark comparing generative AI and deterministic baselines across a held-out dataset of synthetic clinical vignettes.

### 1. Problem & Target Beneficiaries
- **The Problem:** In rural Primary Health Centres (PHCs) and resource-constrained clinics, triage is frequently performed by community healthcare workers or overburdened triage nurses. Patient surges lead to triage backlogs where deteriorating high-acuity patients (e.g., atypical acute coronary syndromes, pediatric sepsis) wait alongside low-acuity complaints.
- **Who Has It:** Rural PHCs, community health workers, resource-strained emergency triage desks, and outpatient intake staff.
- **The Failure Modes:**
  - **Under-Triage:** Delaying urgent or emergent patients by misclassifying them as low acuity leads directly to clinical deterioration, shock, hypoxic injury, or death.
  - **Over-Triage:** Escalating low-acuity patients inappropriately overwhelms scarce clinical doctors and starves critical patients of attention.

### 2. Method
MediGuide deploys a hybrid multi-tiered decision architecture:
1. **Deterministic Clinical Heuristic Baseline (`calculateRuleBasedPriority`):** Scores symptom counts, duration, reported severity, and specific high-risk combinations (respiratory + febrile, cardiac).
2. **Generative Clinical Prioritization (Firebase AI Logic):** Prompts Gemini Nano on-device (or Gemini 3.5 Flash Lite in the cloud) to evaluate nuanced presentations and provide explainable clinical risk factors and rationales.
3. **Deterministic Clinical Safety Acuity Guard (`applySafetyAcuityGuard`):** AI inference is strictly constrained: when red-flag indicators (e.g., chest pain/discomfort, dyspnea, syncope, focal neurology, active severe bleeding) are present, the AI is permitted only to confirm or escalate priority, **never to de-escalate acuity below the deterministic rule baseline**.
4. **Resilient Fallback:** If JSON generation fails or the device is offline with no on-device model loaded, the system automatically falls back to deterministic rule scoring without crashing.

### 3. Evaluation Setup & Reproducibility
- **Dataset (`evaluation/data/`):** 100 synthetic vignettes adhering strictly to the live `PriorityAssessmentRequest` schema (symptoms, age, severity, duration). No real patient data.
- **Reference Standard:** Mapped from the **Emergency Severity Index (ESI v4)** and **Manchester Triage System (MTS)** into 3 tiers (`high`, `medium`, `low`). Documented in [evaluation/README.md](file:///c:/Users/USER/MediCore/evaluation/README.md).
- **Review Status:** All labels are marked `DRAFT`, `reviewed: false`, `label_source: "ESI v4 / MTS mapped framework (DRAFT)"`. Never presented as clinician-verified. A clinical review checklist is provided in [evaluation/REVIEW.md](file:///c:/Users/USER/MediCore/evaluation/REVIEW.md).
- **Split:** Fixed deterministic split (seed: `20261129`) yielding 30 dev cases (30%) and 70 held-out test cases (70%). The test split is held out and never used for tuning.
- **Cryptographic Test SHA-256:** `2154faa05acaa2f5b13720599e58633fc33d0a038500ccd02d5555560239e43f`
- **Headline Safety Metric:** **High-Acuity Recall** (sensitivity on ESI 1-2 emergent cases) and **Under-Triage Rate**, accompanied by quadratic-weighted Cohen's kappa, accuracy, and bootstrap 95% confidence intervals (seed: `42`, 1000 resamples).

### 4. Benchmark Systems Compared (Identical Test Cohort)
- **System A:** Rule Engine Baseline only (`calculateRuleBasedPriority`, deterministic, runs in Node.js without network).
- **System B:** Cloud AI Only (`gemini-3.5-flash-lite`, no safety acuity guard).
- **System C:** On-Device AI Only (Gemini Nano via Chrome Prompt API, no safety acuity guard).
- **System D:** Full Production Hybrid Pipeline (AI + `applySafetyAcuityGuard` + fallback).

### 5. Evaluation Results Table

The deterministic Rule Engine baseline (System A) was computed directly with `npm run eval:rules`. To ensure complete scientific honesty, Systems B, C, and D are documented below as a TODO scorecard to be filled from real in-app browser runs via the `/evaluate` screen (results are not fabricated or hardcoded):

| System | High-Acuity Recall (Safety) | Under-Triage Rate | Over-Triage Rate | Overall Accuracy | Quadratic Cohen's Kappa | Median Latency |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **System A: Rule Engine Baseline** (Node, Deterministic) | **89.7%** [77.8%, 100%] | **4.3%** [0%, 10%] | **47.1%** [35.7%, 58.6%] | **48.6%** [37.1%, 61.4%] | **0.486** [0.335, 0.623] | 0 ms |
| **System B: Cloud AI Only** (No Guard) | *TODO: Run in /evaluate* | *TODO* | *TODO* | *TODO* | *TODO* | *TODO* |
| **System C: On-Device Nano** (No Guard) | *TODO: Run in /evaluate* | *TODO* | *TODO* | *TODO* | *TODO* | *TODO* |
| **System D: Full Production Pipeline** (Guard + Hybrid) | *TODO: Run in /evaluate* | *TODO* | *TODO* | *TODO* | *TODO* | *TODO* |

> *Statistical Note on Confidence Intervals (n = 70):* With 70 held-out test cases, 95% bootstrap intervals are wide (e.g. Rule Engine Recall [77.8%, 100%]). This accurately reflects real-world sample sizing and emphasizes why automated triage requires clinical human-in-the-loop oversight.

### 6. Step-by-Step Instructions to Reproduce All Runs

#### Running System A (Zero Credentials / Offline Node)
```bash
# Run unit tests
npm test

# Run deterministic rule engine baseline
npm run eval:rules
```

#### Running Systems B, C, and D (In-App Browser Runner)
Because real Firebase credentials, App Check tokens, and Chrome Prompt API flags cannot and must not be mocked in a headless environment, runs for B, C, and D are executed through MediGuide's dedicated staff evaluation portal:
1. Ensure `.env` is configured with valid Firebase keys (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, etc.). For App Check in development, export `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN`.
2. For **System C (On-Device Gemini Nano)**:
   - Launch Google Chrome Canary or Dev (v139+).
   - Navigate to `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and set to **Enabled**.
   - Relaunch Chrome and ensure `LanguageModel.availability()` returns `'readily'`.
3. Start the application:
   ```bash
   npm run dev
   ```
4. Log in as staff or administrator (`admin@...` or `staff@...`).
5. Open the **AI Evaluation** screen (`/evaluate`).
6. Select **System B**, **System C**, or **System D**, and click **Run Evaluation**.
7. The runner processes all 70 test vignettes sequentially through the live inference functions and displays real-time accuracy, latency, parse fallback, and guard override counters.
8. Click **Export Results JSON** (e.g., `system_d_results.json`).
9. Score the exported JSON run file from the CLI:
   ```bash
   npm run eval:score -- path/to/exported_results.json
   ```

---

## ⚖️ Clinical Safety, Ethics & Limitations

### Who Benefits and Who Could Be Harmed
- **Who Benefits:**
  - **Triage Staff:** Reduces cognitive fatigue during rapid influxes by highlighting high-risk acuity markers and calculating standardized triage factors.
  - **High-Risk Patients:** Accelerated prioritization of atypical emergency presentations through automated red-flag detection.
- **Potential Failure Modes & Harms:**
  - **Under-Triage:** If a model misclassifies an acute myocardial infarction or developing pediatric sepsis as low acuity, the patient may wait in a routine queue, resulting in delayed time-to-treatment and avoidable mortality.
  - **Over-Triage:** Systematic over-classification of mild conditions as high acuity overwhelms emergency resources, starving genuine emergencies of physician attention and increasing hospital bed lock.
  - **Automation Bias:** Staff may uncritically accept AI suggestions without independently palpating, auscultating, or assessing the patient's vitals.
  - **Language & Literacy Barriers:** Patients communicating through translators or with non-standard vernacular may have atypical symptom descriptions that fail keyword or NLP matching.
  - **Synthetic Data vs. Real Patients:** Synthetic vignettes present clear, isolated symptoms. Real patients frequently present with vague, conflicting, or multiple chronic co-morbidities.

### Limitations
1. **Synthetic Cohort:** Evaluation was conducted on 100 synthetic vignettes rather than prospective real-world clinical encounters.
2. **Single Reference Framework:** Vignettes were categorized based on ESI v4 and MTS mapping; inter-rater variation exists between emergency physicians.
3. **Labels Not Clinically Validated:** Reference labels are draft computational baselines (`reviewed: false`) and have not been vetted by an independent clinical review board.
4. **Sample Size (n = 70):** Confidence intervals are wide, reflecting statistical variance on a 70-case held-out test split.
5. **Model & Hardware Drift:** On-device Gemini Nano inference is hardware-dependent (NPU/GPU memory) and outputs may vary across Chrome releases and operating systems.
6. **Acuity Guard Boundary:** The clinical safety guard strictly prevents de-escalation on known **red-flag symptoms**; it does not substitute for clinical evaluation of non-red-flag presentations.
7. **Investigational Status:** **MediGuide is NOT a certified medical device (SaMD) and is NOT clinically approved for autonomous patient care.**

### What I’d Do With Another Month
1. **Prospective Clinical Silent Trial:** Deploy MediGuide in parallel with human triage nurses in a real clinic, collecting anonymized real-world triage decisions without showing AI outputs to the triage staff.
2. **Multi-Reviewer Delphi Validation:** Assemble a panel of 5 licensed emergency physicians to independently label and adjudicate a 1,000-case vignette benchmark.
3. **Vital Signs Integration:** Incorporate automated heart rate, pulse oximetry, blood pressure, and respiratory rate inputs into the input schema.
4. **Multilingual & Dialect Robustness:** Expand prompt evaluation to Hindi, Marathi, and regional rural dialects to measure translation and comprehension variance.

### Attribution & Acknowledgments
- **Firebase AI Logic (`firebase/ai`)**: Client-side hybrid inference and model routing.
- **Google Gemini**: `gemini-3.5-flash-lite` (cloud) and Gemini Nano via the Chrome Prompt API.
- **Emergency Severity Index (ESI v4)** & **Manchester Triage System (MTS)**: Clinical triage frameworks used for synthetic reference mapping.
- **React 18, Vite, TypeScript, Tailwind CSS, Lucide React**: Frontend application stack.
- **Firebase Firestore, Auth & App Check**: Database, authentication, and backend protection.

---

## 🧪 Verification Commands

```bash
# Typecheck application
npx tsc --noEmit -p tsconfig.app.json

# Run evaluation unit tests
npm test

# Run deterministic rule engine baseline
npm run eval:rules

# Production build
npm run build
```

---

## ⚠️ Known Limitations

- **Demo Role Assignment**: In this demonstration environment, user portal roles (`patient`, `staff`, `doctor`, `pharmacy`, `admin`) are derived from the email address entered at signup/login (e.g. `doctor@...`, `phc@...`, `pharmacy@...`, `admin@...`). Production deployments should assign and verify roles server-side using Firebase Custom Claims.

---

## 📄 License

This project is licensed under the [Apache License 2.0](LICENSE).
