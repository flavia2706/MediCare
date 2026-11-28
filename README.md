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

## 🧪 Verification Commands

```bash
# Typecheck
npx tsc --noEmit -p tsconfig.app.json

# Production Build
npm run build
```

---

## ⚠️ Known Limitations

- **Demo Role Assignment**: In this demonstration environment, user portal roles (`patient`, `staff`, `doctor`, `pharmacy`, `admin`) are derived from the email address entered at signup/login (e.g. `doctor@...`, `phc@...`, `pharmacy@...`, `admin@...`). Production deployments should assign and verify roles server-side using Firebase Custom Claims.

---

## 📄 License

This project is licensed under the [Apache License 2.0](LICENSE).
