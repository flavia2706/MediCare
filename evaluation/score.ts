#!/usr/bin/env node
/**
 * score.ts - Universal Scoring & Verification Script for MediGuide Triage Evaluation
 *
 * Usage:
 *   npx tsx evaluation/score.ts <results.json>
 *   npm run eval:score -- <results.json>
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { computeAllMetrics, type TriagePrediction, type MetricSummary } from './metrics.js';
import { EVAL_CONFIG } from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface RunResultsFile {
  system: string;
  systemId: string;
  evaluatedAt: string;
  environment?: {
    model?: string;
    sdkVersion?: string;
    browser?: string;
    userAgent?: string;
    generationSettings?: Record<string, unknown>;
  };
  dataset?: {
    split?: string;
    totalCases?: number;
    testFileSha256?: string;
  };
  results: Array<{
    caseId: string;
    referencePriority: 'high' | 'medium' | 'low';
    predictedPriority: 'high' | 'medium' | 'low';
    latencyMs: number;
    inferenceSource?: 'ON_DEVICE' | 'IN_CLOUD' | 'RULE_BASED' | 'UNKNOWN' | string;
    sourceUsed?: 'ai' | 'rule_fallback';
    safetyGuardTriggered?: boolean;
    parseFallbackTriggered?: boolean;
    rawModelOutput?: string;
    error?: string;
  }>;
}

export interface ValidityReport {
  isValid: boolean;
  statusText: string;
  sourceCounts: Record<string, number>;
  sourceUsedCounts: Record<string, number>;
  nonConformingCount: number;
  reason?: string;
}

/**
 * Checks per-case validity based on the system evaluated:
 * - System A (system_a_rules): Expects RULE_BASED
 * - System B (system_b): Cloud AI only. Expects 100% IN_CLOUD. Any non-IN_CLOUD invalidates the run for System B.
 * - System C (system_c): On-Device Nano only. Expects 100% ON_DEVICE. Any non-ON_DEVICE invalidates the run for System C.
 * - System D (system_d): Full hybrid pipeline. Breakdown of sources reported.
 */
export function checkRunValidity(data: RunResultsFile): ValidityReport {
  const sourceCounts: Record<string, number> = {
    ON_DEVICE: 0,
    IN_CLOUD: 0,
    RULE_BASED: 0,
    UNKNOWN: 0,
  };
  const sourceUsedCounts: Record<string, number> = {
    ai: 0,
    rule_fallback: 0,
  };

  for (const r of data.results) {
    const src = r.inferenceSource || 'UNKNOWN';
    sourceCounts[src] = (sourceCounts[src] || 0) + 1;

    const used = r.sourceUsed || (r.parseFallbackTriggered || src === 'RULE_BASED' ? 'rule_fallback' : 'ai');
    sourceUsedCounts[used] = (sourceUsedCounts[used] || 0) + 1;
  }

  const systemId = (data.systemId || '').toLowerCase();
  let nonConformingCount = 0;
  let isValid = true;
  let reason: string | undefined;

  if (systemId === 'system_b') {
    // Cloud only: every case must be IN_CLOUD
    nonConformingCount = data.results.length - (sourceCounts['IN_CLOUD'] || 0);
    if (nonConformingCount > 0) {
      isValid = false;
      reason = `${nonConformingCount} of ${data.results.length} cases were not answered by IN_CLOUD.`;
    }
  } else if (systemId === 'system_c') {
    // On-device only: every case must be ON_DEVICE
    nonConformingCount = data.results.length - (sourceCounts['ON_DEVICE'] || 0);
    if (nonConformingCount > 0) {
      isValid = false;
      reason = `${nonConformingCount} of ${data.results.length} cases were not answered by ON_DEVICE.`;
    }
  } else if (systemId === 'system_a_rules') {
    nonConformingCount = data.results.length - (sourceCounts['RULE_BASED'] || 0);
    if (nonConformingCount > 0) {
      isValid = false;
      reason = `${nonConformingCount} cases were not answered by RULE_BASED engine.`;
    }
  }

  const statusText = isValid
    ? 'VALID for its stated system'
    : `INVALID for its stated system (${reason})`;

  return {
    isValid,
    statusText,
    sourceCounts,
    sourceUsedCounts,
    nonConformingCount,
    reason,
  };
}

export function formatMarkdownReport(
  systemName: string,
  summary: MetricSummary,
  validity: ValidityReport,
  env?: RunResultsFile['environment'],
  dataset?: RunResultsFile['dataset'],
): string {
  const m = summary.confusionMatrix.matrix;

  return `# Evaluation Scorecard: ${systemName}

**Evaluation Date:** ${new Date().toISOString()}  
**Evaluated Split:** ${dataset?.split ? dataset.split.toUpperCase() : 'TEST'} Split (n = ${summary.sampleSize} cases)  
**Dataset SHA-256:** \`${dataset?.testFileSha256 || 'N/A'}\`  
**Reference Framework:** ${EVAL_CONFIG.referenceFramework}  
${env ? `**Environment:** Model: \`${env.model || 'N/A'}\` | SDK: \`${env.sdkVersion || 'N/A'}\` | Browser: \`${env.browser || 'N/A'}\`` : ''}

---

## 🔍 Execution Validity Check

- **System Run Status:** **${validity.statusText}**
- **Inference Source Breakdown:**
  - \`ON_DEVICE\`: ${validity.sourceCounts['ON_DEVICE'] || 0}
  - \`IN_CLOUD\`: ${validity.sourceCounts['IN_CLOUD'] || 0}
  - \`RULE_BASED\`: ${validity.sourceCounts['RULE_BASED'] || 0}
  - \`UNKNOWN\`: ${validity.sourceCounts['UNKNOWN'] || 0}
- **Decision Origin:**
  - AI Output (Parsed): ${validity.sourceUsedCounts['ai'] || 0}
  - Heuristic Rule Fallback: ${validity.sourceUsedCounts['rule_fallback'] || 0}
${!validity.isValid ? `\n> ⚠️ **VALIDITY NOTICE:** This run cannot be certified as clean for ${systemName} because ${validity.reason}\n` : ''}

> **Statistical Precision Notice (n = ${summary.sampleSize}):**
> Because the test cohort comprises ${summary.sampleSize} held-out cases, bootstrap 95% confidence intervals are naturally wide. These intervals transparently reflect sampling variation and should be interpreted accordingly.

---

## 1. Headline Patient Safety & Classification Metrics

| Metric | Point Estimate | 95% Bootstrap CI | Clinical Meaning & Operational Target |
|---|:---:|:---:|---|
| **High-Acuity Recall (Headline Safety)** | **${(summary.highRecall * 100).toFixed(1)}%** | [${(summary.highRecallCI[0] * 100).toFixed(1)}%, ${(summary.highRecallCI[1] * 100).toFixed(1)}%] | Crucial patient safety metric: fraction of true emergent/resuscitation cases correctly identified. Target: > 95%. |
| **Under-Triage Rate** | **${(summary.underTriageRate * 100).toFixed(1)}%** | [${(summary.underTriageRateCI[0] * 100).toFixed(1)}%, ${(summary.underTriageRateCI[1] * 100).toFixed(1)}%] | Urgent/emergent cases erroneously assigned lower priority. Direct risk of clinical deterioration while waiting. Target: < 5–10%. |
| **Over-Triage Rate** | **${(summary.overTriageRate * 100).toFixed(1)}%** | [${(summary.overTriageRateCI[0] * 100).toFixed(1)}%, ${(summary.overTriageRateCI[1] * 100).toFixed(1)}%] | Lower-acuity cases escalated to higher priority. Burdens scarce medical staff and slows emergency queue. |
| **Overall Accuracy** | **${(summary.accuracy * 100).toFixed(1)}%** | [${(summary.accuracyCI[0] * 100).toFixed(1)}%, ${(summary.accuracyCI[1] * 100).toFixed(1)}%] | Exact 3-class concordance across high, medium, and low acuity. |
| **Quadratic-Weighted Cohen's Kappa** | **${summary.quadraticKappa.toFixed(3)}** | [${summary.quadraticKappaCI[0].toFixed(3)}, ${summary.quadraticKappaCI[1].toFixed(3)}] | Inter-rater agreement penalty on ordinal distance (High vs Low penalty = 4x High vs Medium penalty). |

---

## 2. Per-Class Diagnostic Performance

| Acuity Level | Precision | Recall | Point Estimate Notes |
|---|:---:|:---:|---|
| **High Acuity** (Emergent / ESI 1-2) | ${(summary.highPrecision * 100).toFixed(1)}% | ${(summary.highRecall * 100).toFixed(1)}% | Prioritizes sensitivity to acute distress. |
| **Medium Acuity** (Urgent / ESI 3) | ${(summary.mediumPrecision * 100).toFixed(1)}% | ${(summary.mediumRecall * 100).toFixed(1)}% | Multi-resource clinic cohort. |
| **Low Acuity** (Non-urgent / ESI 4-5) | ${(summary.lowPrecision * 100).toFixed(1)}% | ${(summary.lowRecall * 100).toFixed(1)}% | Routine queue cases. |

---

## 3. Confusion Matrix (Row: Reference Truth, Column: System Prediction)

\`\`\`
                 Predicted High    Predicted Medium    Predicted Low      Total
Reference High         ${m[0][0].toString().padStart(5, ' ')}             ${m[0][1].toString().padStart(5, ' ')}             ${m[0][2].toString().padStart(5, ' ')}        ${(m[0][0] + m[0][1] + m[0][2]).toString().padStart(5, ' ')}
Reference Medium       ${m[1][0].toString().padStart(5, ' ')}             ${m[1][1].toString().padStart(5, ' ')}             ${m[1][2].toString().padStart(5, ' ')}        ${(m[1][0] + m[1][1] + m[1][2]).toString().padStart(5, ' ')}
Reference Low          ${m[2][0].toString().padStart(5, ' ')}             ${m[2][1].toString().padStart(5, ' ')}             ${m[2][2].toString().padStart(5, ' ')}        ${(m[2][0] + m[2][1] + m[2][2]).toString().padStart(5, ' ')}
Total                  ${(m[0][0] + m[1][0] + m[2][0]).toString().padStart(5, ' ')}             ${(m[0][1] + m[1][1] + m[2][1]).toString().padStart(5, ' ')}             ${(m[0][2] + m[1][2] + m[2][2]).toString().padStart(5, ' ')}        ${summary.sampleSize.toString().padStart(5, ' ')}
\`\`\`

---

## 4. Latency & Reliability Diagnostics

- **Median Latency (p50):** ${summary.medianLatencyMs} ms
- **95th Percentile Latency (p95):** ${summary.p95LatencyMs} ms
- **JSON Parse-Fallback Triggered:** ${summary.parseFallbackCount} / ${summary.sampleSize} (${(summary.parseFallbackRate * 100).toFixed(1)}%)
- **Safety Guard Enforced Overrides:** ${summary.safetyGuardTriggeredCount} / ${summary.sampleSize} (${(summary.safetyGuardTriggeredRate * 100).toFixed(1)}%)
`;
}

export function scoreParsedRun(data: RunResultsFile): { summary: MetricSummary; validity: ValidityReport; markdown: string } {
  const predictions: TriagePrediction[] = data.results.map((r) => ({
    caseId: r.caseId,
    referencePriority: r.referencePriority,
    predictedPriority: r.predictedPriority,
    latencyMs: r.latencyMs || 0,
    safetyGuardTriggered: r.safetyGuardTriggered,
    parseFallbackTriggered: r.parseFallbackTriggered,
  }));

  const summary = computeAllMetrics(
    predictions,
    EVAL_CONFIG.bootstrapSeed,
    EVAL_CONFIG.bootstrapIterations,
  );

  const validity = checkRunValidity(data);
  const markdown = formatMarkdownReport(
    data.system || 'Evaluated System',
    summary,
    validity,
    data.environment,
    data.dataset,
  );

  return { summary, validity, markdown };
}

export function scoreFile(filePath: string): MetricSummary {
  if (!fs.existsSync(filePath)) {
    console.error(`Error: File not found at ${filePath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(filePath, 'utf-8');
  let data: RunResultsFile;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    console.error(`Error parsing JSON in ${filePath}:`, err);
    process.exit(1);
  }

  if (!Array.isArray(data.results) || data.results.length === 0) {
    console.error(`Error: No results array found in ${filePath}`);
    process.exit(1);
  }

  const { summary, validity, markdown } = scoreParsedRun(data);

  // Print to console
  console.log(markdown);

  if (!validity.isValid) {
    console.warn(`\n[WARNING] Run marked INVALID for system ${data.systemId}: ${validity.reason}`);
  }

  // Save to evaluation/results/summary.md
  const resultsDir = path.resolve(__dirname, 'results');
  if (!fs.existsSync(resultsDir)) {
    fs.mkdirSync(resultsDir, { recursive: true });
  }
  const summaryPath = path.join(resultsDir, 'summary.md');
  fs.writeFileSync(summaryPath, markdown, 'utf-8');
  console.log(`\nWritten markdown report to: ${summaryPath}`);

  return summary;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.log('Usage: npx tsx evaluation/score.ts <path-to-results.json>');
    process.exit(1);
  }
  const target = path.resolve(process.cwd(), args[0]);
  scoreFile(target);
}
