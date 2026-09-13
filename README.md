# 🏥 MediGuide — Smart Healthcare & Triage Management System

[![React](https://img.shields.io/badge/React-18.x-blue.svg?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.x-38B2AC.svg?logo=tailwind-css)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%7C%20Auth%20%7C%20Functions-FFCA28.svg?logo=firebase)](https://firebase.google.com/)
[![Google Gemini](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2.svg?logo=google)](https://ai.google.dev/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**MediGuide** is an intelligent, full-stack hospital workflow and patient triage platform. Built to modernize patient onboarding, queue prioritization, clinical records, and pharmacy dispensing with real-time sync, NFC/QR digital health cards, and AI-driven medical triage.

---

## ✨ Key Features

### 🤖 AI-Powered Patient Triage & Prioritization
* **Symptom Checker & Triage:** Google Gemini AI analyzes patient symptoms and vitals to suggest urgency levels and triage scores.
* **AI Prioritization Buffer:** Automatically re-prioritizes patient queues based on critical condition detection to minimize emergency wait times.

### 💳 Smart Health Cards (NFC & QR)
* **Instant Digital Check-In:** Support for NFC tap-and-scan and dynamic QR codes for rapid patient retrieval.
* **Unified Health Records:** Instant, secure access to patient medical history, allergies, and ongoing treatments.

### 📋 Real-Time Queue & Ward Management
* **Live Patient Queues:** Real-time synchronization across OPD, emergency, and consultation rooms using Firestore.
* **Doctor & Admin Dashboards:** Live analytics on wait times, patient throughput, ward occupancy, and staff assignments.

### 💊 Pharmacy & Prescription Dispensing
* **Digital Prescriptions:** Seamless handoff from doctor consultations to the in-house pharmacy.
* **Inventory & Audit Logs:** Track medicine dispensing, stock depletion, and comprehensive audit logs for compliance.

### 🌐 Offline-First Resilience
* **Offline Updates & Conflict Resolution:** Allows healthcare workers in low-connectivity areas to log patient data locally, automatically syncing and resolving conflicts when reconnected.

---

## 🛠️ Tech Stack

* **Frontend:** React 18, TypeScript, Vite
* **Styling & UI:** Tailwind CSS, Lucide Icons
* **Backend & Database:** Firebase Authentication, Cloud Firestore, Cloud Functions
* **AI Integration:** Google Gemini API
* **Hardware Integrations:** Web NFC API, QR Code Scanner / Generator

---

## 🚀 Getting Started

### 1. Prerequisites
Ensure you have the following installed:
* [Node.js](https://nodejs.org/) (v18 or higher recommended)
* [npm](https://www.npmjs.com/) or `yarn` / `pnpm`
* A [Firebase Project](https://console.firebase.google.com/)

### 2. Clone the Repository
```bash
git clone https://github.com/1-byte-01/QuadCore.git
cd QuadCore
