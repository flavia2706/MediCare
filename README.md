# 🏥 MediGuide — Smart Healthcare & Triage Management System

> **Intended Use & Clinical Notice:**  
> **Not a medical device. Not clinically validated.**  
> MediGuide is an experimental research and decision-support prototype designed for educational, research, and hackathon evaluation purposes. It has not been approved, cleared, or certified by any regulatory agency (such as the US FDA, EMA, or CDSCO) as Software as a Medical Device (SaMD). Its algorithmic and AI triage outputs must never be used as a substitute for professional clinical judgment, diagnosis, or emergency management by licensed medical personnel.

MediGuide is an intelligent, full-stack hospital workflow and clinical triage platform designed to streamline primary patient intake, digital identity, waiting queues, and clinical prioritization in rural and resource-constrained Primary Health Centres (PHCs).

---

## 1. Problem and Who Has It

### Context
Primary Health Centres (PHCs) and rural sub-district clinics form the frontline of healthcare delivery in underserved regions across the globe. These facilities typically operate under severe resource constraints:
- **Low Physician-to-Patient Ratios:** A single medical officer may be responsible for managing dozens or hundreds of outpatient visits daily.
- **Triage Bottlenecks:** Intake is often conducted by auxiliary nurses, community health workers (e.g., ASHA/ANM workers), or administrative staff who must assess acuity under extreme time pressure and cognitive fatigue.
- **Unreliable Connectivity:** Rural healthcare centres frequently suffer intermittent internet access and power fluctuations, making cloud-only diagnostic and EHR systems brittle or unusable during outages.

### Clinical Failure Modes
When triage fails, two distinct failure modes occur:
1. **Under-Triage:** When an emergent or urgent patient (such as an elderly adult with atypical myocardial ischemia, or an infant with subtle respiratory distress) is erroneously triaged as low acuity, their care is delayed while they wait in a routine queue. This directly increases morbidity, risk of decompensation, shock, and preventable mortality.
2. **Over-Triage:** When low-acuity cases are systematically classified as high acuity, the acute emergency queue becomes crowded. Scarce clinical staff and treatment beds are overwhelmed by non-urgent presentations, leading to delays for genuinely ill patients and systemic clinic gridlock.

MediGuide addresses this bottleneck by providing staff-facing explainable clinical triage prioritization that runs on-device, falls back gracefully across network conditions, and enforces deterministic clinical safety constraints.

---

## 2. What It Does

MediGuide integrates patient administration and clinical care into a unified workflow platform:

### Core Platform Capabilities
- **Digital Patient Identification:** Rapid patient record lookup and verification using NFC cards or QR code fallbacks.
- **Symptom & Intake Recording:** Structured recording of presenting complaints, symptom duration, patient-reported severity, and known allergies.
- **Dynamic Queue Management:** Real-time prioritization of waiting patients by acuity level, tracking arrival times and consultation status.
- **Clinical Records & Prescriptions:** Role-gated clinical documentation, physician prescription authoring, and referral generation.
- **Pharmacy Dispensing & Inventory:** Real-time medication stock tracking, threshold alerts, and dispensing audit logging.
- **Offline & Conflict Synchronization:** Local IndexedDB persistence with automatic sync and deterministic version reconciliation when connectivity resumes.
- **Patient & Staff Health Education:** Interactive health education support powered by hybrid on-device and cloud language models.

### Clinical AI Triage Feature
When intake symptoms are recorded, MediGuide evaluates patient acuity into a 3-tier priority scale:
- **`high`**: Emergent / Immediate clinical evaluation required (Rank #1 / top of queue).
- **`medium`**: Urgent / Multiple diagnostic or clinical resources required.
- **`low`**: Semi-urgent or non-urgent / Routine queue position.

The evaluation provides structured clinical risk factors, a clinical reasoning summary, and suggested queue placement, while keeping medical staff fully in control through one-click manual priority overrides.

---

## 3. Method: The Triage Pipeline

MediGuide uses a layered hybrid decision architecture designed for clinical safety, explainability, and network resilience.

### Architecture Workflow
```
               [ Patient Intake Inputs ]
             (Symptoms, Severity, Duration, Age)
                          │
         ┌────────────────┴────────────────┐
         ▼                                 ▼
[ Deterministic Clinical            [ Firebase AI Logic ]
   Rule Engine Baseline ]            (Prompt Generation)
(calculateRuleBasedPriority)               │
         │                                 ▼
         │                      Inference Mode: PREFER_ON_DEVICE
         │                                 │
         │                 ┌───────────────┴───────────────┐
         │                 ▼                               ▼
         │         [ On-Device Nano ]              [ Cloud Fallback ]
         │       (Chrome Prompt API)             (Gemini 3.5 Flash Lite)
         │                 │                               │
         │                 └───────────────┬───────────────┘
         │                                 ▼
         │                      [ Raw Model Output JSON ]
         │                                 │
         │                                 ▼
         │                      [ Defensive JSON Parser ]
         │                        (cleanAndParseJSON)
         │                                 │
         │                     Parse OK? ──┼── Parse Failed / Offline
         │                         │       │           │
         │                        Yes      └───────────┼──────┐
         │                         │                   ▼      ▼
         │                         │          [ Heuristic Rule Fallback ]
         │                         ▼                   │
         └───────────────► [ Clinical Safety Guard ] ◄─┘
                      (applySafetyAcuityGuard)
                                   │
                                   ▼
                      [ Final Verified Priority ]
                   (Inference Source Tagged & Logged)
```

### Pipeline Components

1. **Deterministic Rule Engine Baseline (`calculateRuleBasedPriority`):**
   - Evaluates patient age vulnerability (pediatric $\le 5$ yrs, geriatric $\ge 60$ yrs), reported severity, symptom counts, symptom duration, and critical clinical symptom combinations (e.g., respiratory + febrile, acute cardiac markers).
   - Operates completely offline with zero credentials and sub-millisecond execution.

2. **Hybrid Generative Inference (Firebase AI Logic):**
   - Configured with `InferenceMode.PREFER_ON_DEVICE`.
   - **Primary Execution (On-Device):** Executes locally in the browser via Chrome's Prompt API (Gemini Nano) when the client environment supports it. Patient intake data never leaves the client device.
   - **Cloud Fallback:** If the on-device model is unavailable or uninitialized, automatically routes requests through `GoogleAIBackend` to `gemini-3.5-flash-lite` in the cloud, protected by Firebase App Check.

3. **Defensive JSON Parsing (`cleanAndParseJSON`):**
   - On-device and cloud generative models may return supplementary text, markdown code fences (` ```json `), or trailing commentary.
   - The parser isolates the outermost valid JSON boundaries, validates data types, bounds confidence scores between 0.0 and 1.0, and verifies schema adherence.
   - If parsing fails entirely, the pipeline gracefully falls back to the deterministic rule engine without throwing errors to the user interface.

4. **Clinical Safety Acuity Guard (`applySafetyAcuityGuard`):**
   - Generative models can occasionally hallucinate low urgency or underestimate severe presentations.
   - MediGuide enforces an algorithmic safety invariant: **AI suggestions may only confirm or escalate triage priority, never de-escalate acuity below the deterministic rule baseline when emergency red-flag symptoms are present.**
   - Red-flag symptoms include: *chest pain, chest discomfort, difficulty breathing, shortness of breath, loss of consciousness, unconsciousness, severe bleeding, stroke signs, stroke,* and *palpitations*.
   - If an AI model outputs `medium` or `low` for a patient with chest discomfort and dyspnea, the safety guard detects the violation, logs a warning, and forces `high` acuity.

5. **Inference Source Labelling:**
   - Every priority assessment records its verified origin from SDK metadata:
     - `ON_DEVICE`: Locally computed by Gemini Nano via Chrome Prompt API.
     - `IN_CLOUD`: Remotely processed by Gemini 3.5 Flash Lite.
     - `RULE_BASED`: Generated by the deterministic clinical rule engine (fallback or standalone).
   - This label is surfaced in the UI via `InferenceSourceBadge` for auditability and transparency.

---

## 4. Evaluation Suite

To satisfy clinical research and hackathon evaluation criteria, MediGuide includes a reproducible evaluation suite located in [`evaluation/`](evaluation/).

### Metric Definitions
- **High-Acuity Recall:** The sensitivity of the system on true high-acuity (emergent / ESI 1–2) cases:
  $$\text{High-Acuity Recall} = \frac{\text{True High Predicted}}{\text{True High Reference}}$$
  Measures the fraction of true high-acuity presentations correctly identified. Missed high-acuity cases represent potential delays in urgent care.
- **Under-Triage Rate:** The proportion of total cases where the predicted priority is strictly lower in clinical urgency than the reference priority ($\text{Ref} > \text{Pred}$):
  $$\text{Under-Triage Rate} = \frac{\sum [\text{Acuity}(\text{Ref}) > \text{Acuity}(\text{Pred})]}{N}$$
  Measures cases where patients would be placed in a queue tier lower than their reference urgency.
- **Over-Triage Rate:** The proportion of total cases where the predicted priority is strictly higher in clinical urgency than the reference priority ($\text{Ref} < \text{Pred}$):
  $$\text{Over-Triage Rate} = \frac{\sum [\text{Acuity}(\text{Ref}) < \text{Acuity}(\text{Pred})]}{N}$$
  Measures queue escalation that places additional demand on clinical staff.
- **Overall Accuracy:** Unweighted 3-class concordance ($\text{Pred} = \text{Ref}$).
- **Quadratic-Weighted Cohen's Kappa ($\kappa_w$):** Measures inter-rater agreement on the ordinal scale (`high` > `medium` > `low`), penalizing a 2-step disagreement (High vs Low) four times more severely than a 1-step disagreement (High vs Medium):
  $$w_{ij} = \frac{(i - j)^2}{(k - 1)^2} = \frac{(i - j)^2}{4}$$
- **Latency & Reliability:** Median (p50) and 95th percentile (p95) execution latency in ms, parse fallback count, and safety guard override count.
- **Bootstrap 95% Confidence Intervals:** Computed via 1,000 bootstrap resamples with a fixed seed (`42`).

### Dataset Construction & Reference Mapping
- **Vignettes:** 100 synthetic clinical cases constructed in [`evaluation/data/`](evaluation/data/) adhering strictly to MediGuide's input schema. No real patient data is used.
- **Reference Standard:** Mapped from published triage frameworks (**Emergency Severity Index v4** and **Manchester Triage System**):
  - **`high`** $\leftarrow$ ESI Level 1 (Resuscitation) & Level 2 (Emergent / High Risk)
  - **`medium`** $\leftarrow$ ESI Level 3 (Urgent / 2+ resources needed, stable vitals)
  - **`low`** $\leftarrow$ ESI Level 4 & Level 5 (Semi-urgent / Non-urgent / 0–1 resource needed)
- **Review Notice:** All reference labels are explicitly marked **`reviewed: false`** and **`label_source: "ESI v4 / MTS mapped framework (DRAFT)"`**. These draft reference labels represent computational baselines and are **not verified human clinician gold standards**. A clinician validation checklist is provided in [`evaluation/REVIEW.md`](evaluation/REVIEW.md).

### Splits & Cryptographic Verification
Partitioned using a deterministic pseudo-random linear congruential generator (seed: `20261129`):
- **Development Split (`cases.dev.json`):** 30 cases (30%) — reserved for prompt design and rule tuning.
- **Held-Out Test Split (`cases.test.json`):** 70 cases (70%) — **held-out test set**. Never used for tuning.
- **Cryptographic Checksums (SHA-256):**
  - `cases.test.json`: `2154faa05acaa2f5b13720599e58633fc33d0a038500ccd02d5555560239e43f`
  - `cases.dev.json`: `47b50926b89427cf8cea1d039cae0eef369d8db193b6ea1497e05a4d3dcbf9bc`

### Systems Under Evaluation
- **System A:** Rule Engine Baseline only (`calculateRuleBasedPriority`, deterministic, Node.js).
- **System B:** Cloud AI Only (`gemini-3.5-flash-lite`, safety guard disabled).
- **System C:** On-Device AI Only (Gemini Nano via Chrome Prompt API, safety guard disabled).
- **System D:** Full Production Hybrid Pipeline (AI + `applySafetyAcuityGuard` + fallback).

### Exact Commands to Reproduce

```bash
# 1. Install dependencies
npm install

# 2. Run metric unit tests (9 tests with hand-computed examples)
npm test

# 3. Run the deterministic Rule Engine Baseline (System A, requires no credentials)
npm run eval:rules

# 4. Run Systems B, C, or D in the in-app browser runner:
#    a. Start the dev server: npm run dev
#    b. Open in Chrome (Chrome 139+ with prompt-api flag for System C)
#    c. Log in as staff/admin and open /evaluate
#    d. Select System B, C, or D and click "Run Evaluation"
#    e. Click "Export Results JSON" -> saves e.g. system_d_results.json

# 5. Score any exported evaluation run file
npm run eval:score -- evaluation/results/system_d_results.json
```

---

## 5. Evaluation Results

The table below reports point estimates and 95% bootstrap confidence intervals across the 70 held-out test cases. Only verified numbers from [`evaluation/results/rules_baseline.json`](evaluation/results/rules_baseline.json) are reported; unrun systems remain marked as TODO:

<!-- RESULTS_TABLE_START -->
| System | High-Acuity Recall (Safety) | Under-Triage Rate | Over-Triage Rate | Overall Accuracy | Quadratic Cohen's Kappa | Median Latency |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **System A: Rule Engine Baseline** (Deterministic Node) | **89.7%** [77.8%, 100.0%] | **4.3%** [0.0%, 10.0%] | **47.1%** [35.7%, 58.6%] | **48.6%** [37.1%, 61.4%] | **0.486** [0.335, 0.623] | 0 ms |
| **System B: Cloud AI Only** (No Guard) | *TODO: Run in /evaluate* | *TODO* | *TODO* | *TODO* | *TODO* | *TODO* |
| **System C: On-Device Nano** (No Guard) | *TODO: Run in /evaluate* | *TODO* | *TODO* | *TODO* | *TODO* | *TODO* |
| **System D: Full Production Pipeline** (Guard + Hybrid) | *TODO: Run in /evaluate* | *TODO* | *TODO* | *TODO* | *TODO* | *TODO* |
<!-- RESULTS_TABLE_END -->

### Honest Interpretation of Rule Baseline Results
The deterministic rule engine achieves an **under-triage rate of 4.3%** (3 of 70 cases under-triaged) and **high-acuity recall of 89.7%** (26 of 29 high-acuity cases correctly identified). However, this rule sensitivity is accompanied by an **over-triage rate of 47.1%** (33 of 70 cases escalated), resulting in an overall accuracy of **48.6%** (34 of 70 cases concordant). 

The confusion matrix reveals the root cause:
```
                 Predicted High    Predicted Medium    Predicted Low      Total
Reference High            26                 3                 0           29
Reference Medium          15                 5                 0           20
Reference Low              3                15                 3           21
Total                     44                23                 3           70
```
The heuristic rule engine escalated 15 of 20 medium-acuity cases and 3 of 21 low-acuity cases to `high`, and 15 of 21 low-acuity cases to `medium`. In a live clinical setting, this heuristic baseline would create significant emergency queue crowding. Whether AI-assisted triage can reduce over-triage without increasing under-triage is the question Systems B, C and D are designed to test; those results are not yet reported.

---

## 6. Who Benefits, and Who Could Be Harmed

### Potential Beneficiaries
- **Primary Health Centre Nurses & Triage Staff:** Could help reduce diagnostic fatigue during patient surges by automating preliminary scoring and flagging red-flag presentations.
- **Patients with Time-Sensitive Emergencies:** Could help speed up identification of critical conditions (e.g., acute respiratory failure, atypical coronary ischemia), placing emergent patients at the front of the line.
- **Resource-Constrained Clinics:** Designed to provide a structured, auditable queuing mechanism that functions both online and completely offline.

### Potential Failure Modes & Harms
- **Under-Triage Risk:** If an algorithm underestimates severity, a patient with a life-threatening illness might wait in a routine queue, leading to preventable clinical deterioration or death.
- **Over-Triage Burden:** If an algorithm over-triumphs low-acuity cases, medical officers are overwhelmed, increasing wait times for genuine emergencies and causing bed exhaustion.
- **Automation Bias:** Clinical personnel may uncritically trust automated priority suggestions, skipping essential physical examination or vital sign checks.
- **Language & Health Literacy Barriers:** Rural patients often articulate symptoms using local metaphors or colloquialisms. Models calibrated on English medical text may misinterpret or underweight severe symptoms.
- **The Synthetic-to-Real Gap:** Real patients frequently have complex comorbidities, polypharmacy, and non-specific malaise that differ significantly from clean synthetic vignettes.

---

## 7. Limitations & Conditions Where It Stops Being Useful

1. **Synthetic Cohort Limitation:** Evaluated on 100 synthetic vignettes rather than prospective real-world clinical patient encounters.
2. **Draft Reference Labels:** Labels were drafted by the team with AI assistance from ESI/MTS guidance and are not validated by licensed emergency clinicians.
3. **Sample Size & Wide Confidence Intervals ($n = 70$):** The 95% bootstrap intervals are wide (e.g., Recall [77.8%, 100.0%]), reflecting expected variance in modest sample sizes.
4. **Hardware & Engine Drift:** On-device Gemini Nano inference varies based on local client hardware (NPU/GPU memory), Chrome build versions, and Prompt API flags.
5. **Acuity Guard Boundary:** The clinical safety guard only triggers on specified **red-flag symptoms**. In presentations lacking designated red-flag keywords, the guard does not intervene.
6. **Absence of Objective Vital Signs:** The current schema lacks objective numerical inputs (heart rate, SpO2, blood pressure, respiratory rate, temperature, capillary refill).
7. **Conditions Where System Stops Being Useful:**
   - **Mass Casualty Events:** The 3-tier model does not accommodate disaster triage protocols (e.g., START/SALT triage).
   - **Specialized Neonatal / Obstetric Emergencies:** Specialized obstetrical emergencies (e.g., eclampsia, placental abruption) require domain-specific triage protocols beyond generalized PHC intake.
   - **Non-English Encounters:** The prompt and keyword guard currently evaluate English-language inputs only.

---

## 8. Running the Application

### Prerequisites
- Node.js 18+
- npm 9+
- Desktop Google Chrome (Chrome 139+ required for on-device Gemini Nano execution)

### Configuration (`.env`)
Create a `.env` file in the project root based on `.env.example`:
```env
# Firebase Web Client Configuration (replace with your Firebase project keys)
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef

# App Check Debug Token (for local development)
VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=true
```

### Enabling Gemini Nano (Chrome Prompt API)
For local on-device inference:
1. Open Google Chrome (v139+ or Canary).
2. Navigate to `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`.
3. Set the flag to **Enabled**.
4. Relaunch Chrome.
5. Verify in DevTools Console:
   ```javascript
   await LanguageModel.availability() // Should return "readily"
   ```

### Development Server & Seeding
```bash
# Seed initial demo data (patients, inventory, audit logs)
npm run seed

# Start the Vite development server
npm run dev
```

### Demo Logins (Role-Based Access)

The platform provides predefined demonstration accounts corresponding to each clinical and administrative role in the Primary Health Centre.

| Role | Email | Password | Access Scope |
|---|---|---|---|
| **Nurse** | `nurse@phc.gov.in` | `nurse123` | Patient identification, symptom recording, triage assessment, queue view |
| **Doctor** | `doctor@phc.gov.in` | `doctor123` | Clinical records, consultation queue, prescriptions, referrals |
| **Staff** | `staff@phc.gov.in` | `staff123` | Registration clerk, search, triage recording, queue, audit |
| **Pharmacy** | `pharmacy@phc.gov.in` | `pharma123` | Medication dispensing portal, inventory thresholds, stock audits |
| **Admin** | `admin@phc.gov.in` | `admin123` | Master hospital admin, staff accounts, wards, system analytics |

> **Operational & Provisioning Notes:**
> - **Auto-Provisioning on First Login:** On a fresh Firebase project where these accounts do not yet exist in Firebase Authentication, [`LoginScreen.tsx`](src/screens/LoginScreen.tsx) automatically provisions and registers the corresponding demo profile upon the first sign-in attempt with these credentials.
> - **Demo Purpose Only:** These accounts are intended exclusively for local evaluation and functional demonstrations. In production deployments, staff accounts must be provisioned by a hospital administrator with server-verified Firebase Custom Claims.
> - **Accessing `/evaluate`:** The staff-facing Clinical AI Evaluation runner (`/evaluate`) is available to users logged in with **Admin**, **Doctor**, **Nurse**, or **Staff** roles (navigable directly from the sidebar navigation menu under **AI Evaluation**). It is not exposed to patient or pharmacy portals.

---

## 9. What I Would Do With Another Month

1. **Prospective Silent Clinical Study:** Run MediGuide in parallel with triage nurses at a rural community clinic, logging recommendations without exposing them to staff to measure real-world concordance.
2. **Clinical Delphi Panel Review:** Convene an independent panel of 5 emergency physicians to independently adjudicate a 500-case vignette corpus using the protocol in [`evaluation/REVIEW.md`](evaluation/REVIEW.md).
3. **Vital Signs Integration:** Extend the input schema to capture numerical vitals (blood pressure, pulse oximetry, heart rate, temperature) and calibrate pediatric vital sign thresholds.
4. **Multilingual Vernacular Support:** Adapt prompt engineering and the red-flag guard to support Hindi, Marathi, and regional rural dialects.
5. **Dynamic Calibrated Thresholds:** Tune the heuristic rule engine weights using the dev split to reduce the 47.1% over-triage rate while preserving $>95\%$ high-acuity recall.

---

## 10. Project History

MediGuide was originally created as a rural hospital workflow and offline-first digital health card platform. An earlier version focusing on hybrid AI infrastructure was previously submitted to the #BuildHybridAI hackathon. For this submission to **"AI for Medicine: A Global Student Hackathon on the Future of Care"**, the project has been fundamentally expanded to emphasize clinical evaluation, rigor, and safety:
- Designed and generated a 100-case synthetic clinical vignette dataset adhering strictly to real triage schemas.
- Implemented an algorithmic evaluation suite with 95% bootstrap confidence intervals and ordinal kappa metrics.
- Built the staff-facing in-app `/evaluate` runner allowing browser-based evaluation across cloud, on-device, and hybrid modes.
- Added deterministic baseline execution (`npm run eval:rules`) that runs offline without credentials.
- Formalized a clinical validation checklist (`REVIEW.md`), safety notices, and an honest clinical discussion of triage failure modes.

---

## 11. Attribution

- **AI Assistance**: The 100 synthetic case vignettes and their draft reference labels/rationales were drafted with an AI coding assistant (Claude) from ESI v4 / Manchester Triage System guidance, and have not been clinician-reviewed. The AI coding assistant was also used for help writing code and documentation.
- **Firebase & Firebase AI Logic (`firebase/ai`)**: Client-side hybrid inference SDK, Firestore database, Firebase Authentication, and App Check.
- **Google Gemini**: `gemini-3.5-flash-lite` cloud model and Gemini Nano on-device model via the Chrome Prompt API.
- **Clinical Triage Frameworks**:
  - Emergency Severity Index (ESI Version 4), Agency for Healthcare Research and Quality (AHRQ).
  - Manchester Triage System (MTS), Manchester Triage Group.
- **Frontend & Tooling**:
  - React 18, TypeScript 5, Vite 5, Tailwind CSS 3.
  - Lucide React (icons), QR Code / HTML5 QR Code libraries.

---

## 12. License

This project is licensed under the [Apache License 2.0](LICENSE).
