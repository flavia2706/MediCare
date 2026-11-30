#!/usr/bin/env node
/**
 * report.ts - Evaluation Comparison Report Generator
 *
 * Usage:
 *   npx tsx evaluation/report.ts [options] <results files...>
 *   npm run eval:report -- <results files...>
 *   npm run eval:report -- --update-readme <results files...>
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { scoreParsedRun, type RunResultsFile, type ValidityReport } from './score.js';
import type { MetricSummary } from './metrics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface EvaluatedSystemRow {
  systemId: 'system_a' | 'system_b' | 'system_c' | 'system_d' | string;
  systemName: string;
  highRecallStr: string;
  underTriageStr: string;
  overTriageStr: string;
  accuracyStr: string;
  kappaStr: string;
  latencyStr: string;
  valid: boolean;
  rejectReason?: string;
}

const DEFAULT_SYSTEM_NAMES: Record<string, string> = {
  system_a: '**System A: Rule Engine Baseline** (Deterministic Node)',
  system_b: '**System B: Cloud AI Only** (No Guard)',
  system_c: '**System C: On-Device Nano** (No Guard)',
  system_d: '**System D: Full Production Pipeline** (Guard + Hybrid)',
};

/**
 * Builds table rows from evaluated metric summaries.
 */
export function buildRowFromSummary(
  systemId: string,
  summary: MetricSummary,
  displayName?: string,
): EvaluatedSystemRow {
  const name = displayName || DEFAULT_SYSTEM_NAMES[systemId] || systemId;

  return {
    systemId,
    systemName: name,
    highRecallStr: `**${(summary.highRecall * 100).toFixed(1)}%** [${(summary.highRecallCI[0] * 100).toFixed(1)}%, ${(summary.highRecallCI[1] * 100).toFixed(1)}%]`,
    underTriageStr: `**${(summary.underTriageRate * 100).toFixed(1)}%** [${(summary.underTriageRateCI[0] * 100).toFixed(1)}%, ${(summary.underTriageRateCI[1] * 100).toFixed(1)}%]`,
    overTriageStr: `**${(summary.overTriageRate * 100).toFixed(1)}%** [${(summary.overTriageRateCI[0] * 100).toFixed(1)}%, ${(summary.overTriageRateCI[1] * 100).toFixed(1)}%]`,
    accuracyStr: `**${(summary.accuracy * 100).toFixed(1)}%** [${(summary.accuracyCI[0] * 100).toFixed(1)}%, ${(summary.accuracyCI[1] * 100).toFixed(1)}%]`,
    kappaStr: `**${summary.quadraticKappa.toFixed(3)}** [${summary.quadraticKappaCI[0].toFixed(3)}, ${summary.quadraticKappaCI[1].toFixed(3)}]`,
    latencyStr: `${summary.medianLatencyMs} ms`,
    valid: true,
  };
}

export function buildTodoRow(systemId: string): EvaluatedSystemRow {
  const name = DEFAULT_SYSTEM_NAMES[systemId] || systemId;
  return {
    systemId,
    systemName: name,
    highRecallStr: '*TODO: Run in /evaluate*',
    underTriageStr: '*TODO*',
    overTriageStr: '*TODO*',
    accuracyStr: '*TODO*',
    kappaStr: '*TODO*',
    latencyStr: '*TODO*',
    valid: true,
  };
}

/**
 * Formats Markdown comparison table matching README schema.
 */
export function formatComparisonTable(rows: EvaluatedSystemRow[]): string {
  const lines = [
    '| System | High-Acuity Recall (Safety) | Under-Triage Rate | Over-Triage Rate | Overall Accuracy | Quadratic Cohen\'s Kappa | Median Latency |',
    '|---|:---:|:---:|:---:|:---:|:---:|:---:|',
  ];

  for (const r of rows) {
    lines.push(
      `| ${r.systemName} | ${r.highRecallStr} | ${r.underTriageStr} | ${r.overTriageStr} | ${r.accuracyStr} | ${r.kappaStr} | ${r.latencyStr} |`
    );
  }

  return lines.join('\n');
}

/**
 * Parses, validates, and processes results files.
 * Rejects dev split runs and invalid system runs.
 */
export function processResultFiles(filePaths: string[]): {
  systemRows: Record<string, EvaluatedSystemRow>;
  rejectedFiles: Array<{ file: string; reason: string }>;
} {
  const systemRows: Record<string, EvaluatedSystemRow> = {};
  const rejectedFiles: Array<{ file: string; reason: string }> = [];

  for (const fp of filePaths) {
    if (!fs.existsSync(fp)) {
      rejectedFiles.push({ file: fp, reason: 'File does not exist' });
      continue;
    }

    try {
      const raw = fs.readFileSync(fp, 'utf-8');
      const data: RunResultsFile = JSON.parse(raw);

      // 1. Check split: dev split must be rejected from final table
      const split = data.dataset?.split?.toLowerCase();
      if (split === 'dev') {
        rejectedFiles.push({
          file: fp,
          reason: 'Rejected: Run was executed on development split ("dev"). Only held-out "test" split is permitted in benchmark report.',
        });
        continue;
      }

      // 2. Score and check validity
      const { summary, validity } = scoreParsedRun(data);
      if (!validity.isValid) {
        rejectedFiles.push({
          file: fp,
          reason: `Rejected: Run marked INVALID for system ${data.systemId} (${validity.reason})`,
        });
        continue;
      }

      // Map system id
      let mappedId = data.systemId.toLowerCase();
      if (mappedId.includes('system_a') || mappedId.includes('rules')) mappedId = 'system_a';
      else if (mappedId.includes('system_b') || mappedId === 'b') mappedId = 'system_b';
      else if (mappedId.includes('system_c') || mappedId === 'c') mappedId = 'system_c';
      else if (mappedId.includes('system_d') || mappedId === 'd') mappedId = 'system_d';

      systemRows[mappedId] = buildRowFromSummary(mappedId, summary);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      rejectedFiles.push({ file: fp, reason: `Failed to parse/score: ${msg}` });
    }
  }

  return { systemRows, rejectedFiles };
}

/**
 * Updates README.md between the markers:
 * <!-- RESULTS_TABLE_START -->
 * ... table ...
 * <!-- RESULTS_TABLE_END -->
 */
export function updateReadmeTable(readmePath: string, tableMarkdown: string): boolean {
  if (!fs.existsSync(readmePath)) {
    console.error(`Cannot find README at ${readmePath}`);
    return false;
  }

  let content = fs.readFileSync(readmePath, 'utf-8');
  const startMarker = '<!-- RESULTS_TABLE_START -->';
  const endMarker = '<!-- RESULTS_TABLE_END -->';

  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);

  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    console.error(`Markers ${startMarker} and ${endMarker} not properly configured in README.`);
    return false;
  }

  const before = content.substring(0, startIdx + startMarker.length);
  const after = content.substring(endIdx);

  const updatedContent = `${before}\n${tableMarkdown}\n${after}`;
  fs.writeFileSync(readmePath, updatedContent, 'utf-8');
  console.log(`✔ Successfully updated results table in ${readmePath}`);
  return true;
}

export function generateReport(filePaths: string[], updateReadme = false): string {
  // Always load System A from evaluation/results/rules_baseline.json if it exists and not provided
  const rulesBaselinePath = path.resolve(__dirname, 'results', 'rules_baseline.json');
  const allFiles = [...filePaths];
  if (fs.existsSync(rulesBaselinePath) && !allFiles.some((f) => f.includes('rules_baseline'))) {
    allFiles.push(rulesBaselinePath);
  }

  const { systemRows, rejectedFiles } = processResultFiles(allFiles);

  const finalRows: EvaluatedSystemRow[] = [
    systemRows['system_a'] || buildTodoRow('system_a'),
    systemRows['system_b'] || buildTodoRow('system_b'),
    systemRows['system_c'] || buildTodoRow('system_c'),
    systemRows['system_d'] || buildTodoRow('system_d'),
  ];

  const tableMd = formatComparisonTable(finalRows);

  let fullReport = `# Clinical Triage Benchmark Comparison Report\n\n`;
  fullReport += `Generated: ${new Date().toISOString()}\n\n`;
  fullReport += `### Multi-System Results\n\n${tableMd}\n\n`;

  if (rejectedFiles.length > 0) {
    fullReport += `### Rejected Runs (${rejectedFiles.length})\n\n`;
    for (const r of rejectedFiles) {
      fullReport += `- **${path.basename(r.file)}**: ${r.reason}\n`;
    }
    fullReport += '\n';
  }

  console.log(fullReport);

  const resultsDir = path.resolve(__dirname, 'results');
  if (!fs.existsSync(resultsDir)) {
    fs.mkdirSync(resultsDir, { recursive: true });
  }
  const comparisonPath = path.join(resultsDir, 'comparison.md');
  fs.writeFileSync(comparisonPath, fullReport, 'utf-8');
  console.log(`Written report to: ${comparisonPath}`);

  if (updateReadme) {
    const readmePath = path.resolve(__dirname, '..', 'README.md');
    updateReadmeTable(readmePath, tableMd);
  }

  return fullReport;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const updateReadme = args.includes('--update-readme');
  const filePaths = args.filter((a) => !a.startsWith('--')).map((a) => path.resolve(process.cwd(), a));

  generateReport(filePaths, updateReadme);
}
