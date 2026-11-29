#!/usr/bin/env node
/**
 * evalRules.ts - Runs the deterministic heuristic rule engine baseline (System A)
 * directly against the held-out test split (cases.test.json) with zero credentials or network.
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { calculateRuleBasedPriority } from '../src/lib/geminiService.js';
import { EVAL_CONFIG } from './config.js';
import { scoreFile, type RunResultsFile } from './score.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function runRulesBaseline() {
  const testDataPath = path.resolve(__dirname, 'data', 'cases.test.json');
  if (!fs.existsSync(testDataPath)) {
    console.error(`Error: Test split not found at ${testDataPath}. Run dataset generation first.`);
    process.exit(1);
  }

  const raw = fs.readFileSync(testDataPath, 'utf-8');
  const testCases = JSON.parse(raw);

  console.log(`Running Rule Engine Baseline (System A) on ${testCases.length} held-out test cases...`);

  const results = [];
  for (const c of testCases) {
    const start = performance.now();
    const evaluation = calculateRuleBasedPriority(
      c.inputs.symptoms,
      c.inputs.severity,
      c.inputs.duration,
      c.inputs.patientAge,
      c.inputs.allergies,
      c.inputs.waitingQueue || [],
    );
    const latencyMs = Math.round((performance.now() - start) * 100) / 100;

    results.push({
      caseId: c.id,
      inputs: c.inputs,
      referencePriority: c.reference_priority,
      predictedPriority: evaluation.priority,
      latencyMs: latencyMs,
      inferenceSource: 'RULE_BASED',
      safetyGuardTriggered: false,
      parseFallbackTriggered: false,
      rawModelOutput: JSON.stringify({
        priority: evaluation.priority,
        confidence: evaluation.confidence,
        factors: evaluation.factors,
        reasoning: evaluation.reasoning,
      }),
    });
  }

  const output: RunResultsFile = {
    system: 'System A (Rule Engine Baseline Only)',
    systemId: 'system_a_rules',
    evaluatedAt: new Date().toISOString(),
    environment: {
      model: EVAL_CONFIG.modelVersion.ruleEngine,
      sdkVersion: 'internal-deterministic-engine',
      browser: 'Node.js runtime',
      generationSettings: {
        deterministic: true,
      },
    },
    dataset: {
      split: 'test',
      totalCases: testCases.length,
      testFileSha256: '2154faa05acaa2f5b13720599e58633fc33d0a038500ccd02d5555560239e43f',
    },
    results,
  };

  const resultsDir = path.resolve(__dirname, 'results');
  if (!fs.existsSync(resultsDir)) {
    fs.mkdirSync(resultsDir, { recursive: true });
  }

  const outputPath = path.join(resultsDir, 'rules_baseline.json');
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf-8');
  console.log(`Saved rule baseline run results to: ${outputPath}`);

  // Score the output
  return scoreFile(outputPath);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runRulesBaseline();
}
