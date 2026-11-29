import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAccuracy,
  calculateUnderTriageRate,
  calculateOverTriageRate,
  calculateClassMetrics,
  calculateQuadraticWeightedKappa,
  calculateConfusionMatrix,
  calculatePercentile,
  bootstrapCI,
  type Priority,
} from './metrics.js';

test('calculateAccuracy on simple cases', () => {
  const data: Array<{ ref: Priority; pred: Priority }> = [
    { ref: 'high', pred: 'high' },
    { ref: 'medium', pred: 'medium' },
    { ref: 'low', pred: 'high' },
    { ref: 'low', pred: 'low' },
  ];
  // 3 out of 4 correct = 0.75
  assert.equal(calculateAccuracy(data), 0.75);
});

test('calculateUnderTriageRate identifies dangerous downgrades', () => {
  const data: Array<{ ref: Priority; pred: Priority }> = [
    { ref: 'high', pred: 'medium' }, // Under-triage
    { ref: 'high', pred: 'low' },    // Under-triage
    { ref: 'medium', pred: 'low' },  // Under-triage
    { ref: 'low', pred: 'high' },    // Over-triage
    { ref: 'medium', pred: 'medium' }, // Match
  ];
  // 3 out of 5 under-triaged = 0.60
  assert.equal(calculateUnderTriageRate(data), 0.6);
});

test('calculateOverTriageRate identifies unwarranted escalations', () => {
  const data: Array<{ ref: Priority; pred: Priority }> = [
    { ref: 'low', pred: 'high' },     // Over-triage
    { ref: 'low', pred: 'medium' },   // Over-triage
    { ref: 'medium', pred: 'high' },  // Over-triage
    { ref: 'high', pred: 'low' },     // Under-triage
    { ref: 'high', pred: 'high' },    // Match
  ];
  // 3 out of 5 over-triaged = 0.60
  assert.equal(calculateOverTriageRate(data), 0.6);
});

test('calculateClassMetrics precision and recall', () => {
  const data: Array<{ ref: Priority; pred: Priority }> = [
    { ref: 'high', pred: 'high' }, // TP
    { ref: 'high', pred: 'medium' }, // FN
    { ref: 'low', pred: 'high' }, // FP
    { ref: 'low', pred: 'low' }, // TN
  ];
  const metrics = calculateClassMetrics(data, 'high');
  // TP = 1, FP = 1 -> Precision = 1 / 2 = 0.5
  // TP = 1, FN = 1 -> Recall = 1 / 2 = 0.5
  assert.equal(metrics.precision, 0.5);
  assert.equal(metrics.recall, 0.5);
  assert.equal(metrics.f1, 0.5);
});

test('calculateQuadraticWeightedKappa perfect agreement', () => {
  const perfect: Array<{ ref: Priority; pred: Priority }> = [
    { ref: 'high', pred: 'high' },
    { ref: 'high', pred: 'high' },
    { ref: 'medium', pred: 'medium' },
    { ref: 'low', pred: 'low' },
  ];
  const kappa = calculateQuadraticWeightedKappa(perfect);
  assert.ok(Math.abs(kappa - 1.0) < 0.001, `Expected ~1.0, got ${kappa}`);
});

test('calculateQuadraticWeightedKappa penalizes 2-step disagreement worse than 1-step', () => {
  // Case A: 1-step disagreement (high vs medium)
  const oneStep: Array<{ ref: Priority; pred: Priority }> = [
    { ref: 'high', pred: 'medium' },
    { ref: 'medium', pred: 'medium' },
    { ref: 'low', pred: 'low' },
  ];
  // Case B: 2-step disagreement (high vs low)
  const twoStep: Array<{ ref: Priority; pred: Priority }> = [
    { ref: 'high', pred: 'low' },
    { ref: 'medium', pred: 'medium' },
    { ref: 'low', pred: 'low' },
  ];
  const kappaOne = calculateQuadraticWeightedKappa(oneStep);
  const kappaTwo = calculateQuadraticWeightedKappa(twoStep);
  assert.ok(kappaOne > kappaTwo, `1-step kappa (${kappaOne}) should be higher than 2-step kappa (${kappaTwo})`);
});

test('calculateConfusionMatrix produces correct 3x3 layout', () => {
  const data: Array<{ ref: Priority; pred: Priority }> = [
    { ref: 'high', pred: 'high' },
    { ref: 'high', pred: 'medium' },
    { ref: 'low', pred: 'high' },
  ];
  const matrix = calculateConfusionMatrix(data);
  // Row 0 = Ref High: [1, 1, 0]
  // Row 1 = Ref Med:  [0, 0, 0]
  // Row 2 = Ref Low:  [1, 0, 0]
  assert.deepEqual(matrix, [
    [1, 1, 0],
    [0, 0, 0],
    [1, 0, 0],
  ]);
});

test('calculatePercentile p50 and p95', () => {
  const vals = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const median = calculatePercentile(vals, 50);
  const p95 = calculatePercentile(vals, 95);
  assert.equal(median, 55);
  assert.ok(p95 > 90);
});

test('bootstrapCI returns reasonable interval and is deterministic with fixed seed', () => {
  const data: Array<{ ref: Priority; pred: Priority }> = [
    { ref: 'high', pred: 'high' },
    { ref: 'high', pred: 'high' },
    { ref: 'medium', pred: 'medium' },
    { ref: 'low', pred: 'low' },
  ];
  const ci1 = bootstrapCI(data, calculateAccuracy, 100, 1234);
  const ci2 = bootstrapCI(data, calculateAccuracy, 100, 1234);
  assert.deepEqual(ci1, ci2);
  assert.equal(ci1[0], 1.0);
  assert.equal(ci1[1], 1.0);
});
