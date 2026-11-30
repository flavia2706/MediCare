# Evaluation Scorecard: System A (Rule Engine Baseline Only)

**Evaluation Date:** 2026-11-30T06:30:01.775Z  
**Evaluated Split:** TEST Split (n = 70 cases)  
**Dataset SHA-256:** `2154faa05acaa2f5b13720599e58633fc33d0a038500ccd02d5555560239e43f`  
**Reference Framework:** ESI (Emergency Severity Index v4) mapped to 3-tier High/Medium/Low  
**Environment:** Model: `rule-based-fallback-v1` | SDK: `internal-deterministic-engine` | Browser: `Node.js runtime`

---

## 🔍 Execution Validity Check

- **System Run Status:** **VALID for its stated system**
- **Inference Source Breakdown:**
  - `ON_DEVICE`: 0
  - `IN_CLOUD`: 0
  - `RULE_BASED`: 70
  - `UNKNOWN`: 0
- **Decision Origin:**
  - AI Output (Parsed): 0
  - Heuristic Rule Fallback: 70


> **Statistical Precision Notice (n = 70):**
> Because the test cohort comprises 70 held-out cases, bootstrap 95% confidence intervals are naturally wide. These intervals transparently reflect sampling variation and should be interpreted accordingly.

---

## 1. Headline Patient Safety & Classification Metrics

| Metric | Point Estimate | 95% Bootstrap CI | Clinical Meaning & Operational Target |
|---|:---:|:---:|---|
| **High-Acuity Recall (Headline Safety)** | **89.7%** | [77.8%, 100.0%] | Crucial patient safety metric: fraction of true emergent/resuscitation cases correctly identified. Target: > 95%. |
| **Under-Triage Rate** | **4.3%** | [0.0%, 10.0%] | Urgent/emergent cases erroneously assigned lower priority. Direct risk of clinical deterioration while waiting. Target: < 5–10%. |
| **Over-Triage Rate** | **47.1%** | [35.7%, 58.6%] | Lower-acuity cases escalated to higher priority. Burdens scarce medical staff and slows emergency queue. |
| **Overall Accuracy** | **48.6%** | [37.1%, 61.4%] | Exact 3-class concordance across high, medium, and low acuity. |
| **Quadratic-Weighted Cohen's Kappa** | **0.486** | [0.335, 0.623] | Inter-rater agreement penalty on ordinal distance (High vs Low penalty = 4x High vs Medium penalty). |

---

## 2. Per-Class Diagnostic Performance

| Acuity Level | Precision | Recall | Point Estimate Notes |
|---|:---:|:---:|---|
| **High Acuity** (Emergent / ESI 1-2) | 59.1% | 89.7% | Prioritizes sensitivity to acute distress. |
| **Medium Acuity** (Urgent / ESI 3) | 21.7% | 25.0% | Multi-resource clinic cohort. |
| **Low Acuity** (Non-urgent / ESI 4-5) | 100.0% | 14.3% | Routine queue cases. |

---

## 3. Confusion Matrix (Row: Reference Truth, Column: System Prediction)

```
                 Predicted High    Predicted Medium    Predicted Low      Total
Reference High            26                 3                 0           29
Reference Medium          15                 5                 0           20
Reference Low              3                15                 3           21
Total                     44                23                 3           70
```

---

## 4. Latency & Reliability Diagnostics

- **Median Latency (p50):** 0 ms
- **95th Percentile Latency (p95):** 0 ms
- **JSON Parse-Fallback Triggered:** 0 / 70 (0.0%)
- **Safety Guard Enforced Overrides:** 0 / 70 (0.0%)
