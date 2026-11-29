/**
 * metrics.ts - Pure, rigorous clinical triage evaluation metrics.
 *
 * Implements:
 * - Accuracy
 * - Per-class Precision, Recall, F1
 * - 3x3 Confusion Matrix
 * - Under-triage Rate (reference acuity > predicted acuity)
 * - Over-triage Rate (reference acuity < predicted acuity)
 * - High-acuity Recall (headline patient safety metric)
 * - Quadratic-Weighted Cohen's Kappa (ordinal agreement penalty)
 * - Median and P95 Latency
 * - Parse Fallback Rate & Safety Guard Override Rate
 * - Deterministic Bootstrap 95% Confidence Intervals
 */

export type Priority = 'high' | 'medium' | 'low';

export interface TriagePrediction {
  caseId: string;
  referencePriority: Priority;
  predictedPriority: Priority;
  latencyMs: number;
  safetyGuardTriggered?: boolean;
  parseFallbackTriggered?: boolean;
}

export interface MetricSummary {
  sampleSize: number;
  accuracy: number;
  accuracyCI: [number, number];
  highRecall: number;
  highRecallCI: [number, number];
  highPrecision: number;
  mediumRecall: number;
  mediumPrecision: number;
  lowRecall: number;
  lowPrecision: number;
  underTriageRate: number;
  underTriageRateCI: [number, number];
  overTriageRate: number;
  overTriageRateCI: [number, number];
  quadraticKappa: number;
  quadraticKappaCI: [number, number];
  confusionMatrix: {
    labels: Priority[];
    matrix: number[][]; // [refIndex][predIndex]
  };
  medianLatencyMs: number;
  p95LatencyMs: number;
  parseFallbackCount: number;
  parseFallbackRate: number;
  safetyGuardTriggeredCount: number;
  safetyGuardTriggeredRate: number;
}

const PRIORITY_LEVELS: Priority[] = ['high', 'medium', 'low'];
const PRIORITY_ORDER: Record<Priority, number> = {
  low: 0,
  medium: 1,
  high: 2,
};

/**
 * Calculates raw confusion matrix: matrix[actual][predicted]
 */
export function calculateConfusionMatrix(predictions: Array<{ ref: Priority; pred: Priority }>): number[][] {
  const matrix: number[][] = [
    [0, 0, 0], // high
    [0, 0, 0], // medium
    [0, 0, 0], // low
  ];
  for (const p of predictions) {
    const refIdx = p.ref === 'high' ? 0 : p.ref === 'medium' ? 1 : 2;
    const predIdx = p.pred === 'high' ? 0 : p.pred === 'medium' ? 1 : 2;
    matrix[refIdx][predIdx]++;
  }
  return matrix;
}

/**
 * Accuracy: correct / total
 */
export function calculateAccuracy(predictions: Array<{ ref: Priority; pred: Priority }>): number {
  if (predictions.length === 0) return 0;
  let correct = 0;
  for (const p of predictions) {
    if (p.ref === p.pred) correct++;
  }
  return correct / predictions.length;
}

/**
 * Under-triage: Reference acuity > Predicted acuity (e.g. ref High, pred Low/Medium)
 * Represents potentially dangerous delays in care.
 */
export function calculateUnderTriageRate(predictions: Array<{ ref: Priority; pred: Priority }>): number {
  if (predictions.length === 0) return 0;
  let underTriaged = 0;
  for (const p of predictions) {
    if (PRIORITY_ORDER[p.ref] > PRIORITY_ORDER[p.pred]) {
      underTriaged++;
    }
  }
  return underTriaged / predictions.length;
}

/**
 * Over-triage: Reference acuity < Predicted acuity (e.g. ref Low, pred Medium/High)
 * Represents unnecessary resource utilization and queue crowding.
 */
export function calculateOverTriageRate(predictions: Array<{ ref: Priority; pred: Priority }>): number {
  if (predictions.length === 0) return 0;
  let overTriaged = 0;
  for (const p of predictions) {
    if (PRIORITY_ORDER[p.ref] < PRIORITY_ORDER[p.pred]) {
      overTriaged++;
    }
  }
  return overTriaged / predictions.length;
}

/**
 * Per-class precision, recall, and F1
 */
export function calculateClassMetrics(
  predictions: Array<{ ref: Priority; pred: Priority }>,
  targetClass: Priority,
): { precision: number; recall: number; f1: number } {
  let tp = 0;
  let fp = 0;
  let fn = 0;

  for (const p of predictions) {
    if (p.ref === targetClass && p.pred === targetClass) {
      tp++;
    } else if (p.ref !== targetClass && p.pred === targetClass) {
      fp++;
    } else if (p.ref === targetClass && p.pred !== targetClass) {
      fn++;
    }
  }

  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return { precision, recall, f1 };
}

/**
 * Cohen's Kappa with Quadratic Weighting (standard for ordinal triage scale: low < medium < high)
 * Weight penalty: w_ij = (i - j)^2 / (k - 1)^2 where k = 3
 */
export function calculateQuadraticWeightedKappa(predictions: Array<{ ref: Priority; pred: Priority }>): number {
  const n = predictions.length;
  if (n <= 1) return 1.0;

  const k = 3; // 3 categories: 0=high, 1=medium, 2=low
  const observedMatrix = calculateConfusionMatrix(predictions);

  // Compute row and column marginal sums
  const rowSums = [0, 0, 0];
  const colSums = [0, 0, 0];
  for (let i = 0; i < k; i++) {
    for (let j = 0; j < k; j++) {
      rowSums[i] += observedMatrix[i][j];
      colSums[j] += observedMatrix[i][j];
    }
  }

  // Build weight matrix: w_ij = (i - j)^2 / (k - 1)^2
  const maxDiffSq = Math.pow(k - 1, 2); // (3 - 1)^2 = 4
  const weights: number[][] = [];
  for (let i = 0; i < k; i++) {
    weights[i] = [];
    for (let j = 0; j < k; j++) {
      weights[i][j] = Math.pow(i - j, 2) / maxDiffSq;
    }
  }

  // Expected matrix
  let sumObservedWeighted = 0;
  let sumExpectedWeighted = 0;

  for (let i = 0; i < k; i++) {
    for (let j = 0; j < k; j++) {
      const expectedCount = (rowSums[i] * colSums[j]) / n;
      sumObservedWeighted += weights[i][j] * observedMatrix[i][j];
      sumExpectedWeighted += weights[i][j] * expectedCount;
    }
  }

  if (sumExpectedWeighted === 0) {
    return 1.0; // Perfect expected agreement
  }

  return 1 - sumObservedWeighted / sumExpectedWeighted;
}

/**
 * Percentile calculation (p50, p95)
 */
export function calculatePercentile(values: number[], percentile: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = (percentile / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

/**
 * Pseudo-random number generator for deterministic bootstrapping
 */
function createLCG(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function() {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Bootstrap 95% Confidence Interval for a given metric function
 */
export function bootstrapCI<T>(
  data: T[],
  metricFn: (sample: T[]) => number,
  iterations = 1000,
  seed = 42,
): [number, number] {
  const n = data.length;
  if (n <= 1) {
    const val = metricFn(data);
    return [val, val];
  }

  const rng = createLCG(seed);
  const distribution: number[] = [];

  for (let it = 0; it < iterations; it++) {
    const sample: T[] = new Array(n);
    for (let i = 0; i < n; i++) {
      const idx = Math.floor(rng() * n);
      sample[i] = data[idx];
    }
    distribution.push(metricFn(sample));
  }

  distribution.sort((a, b) => a - b);
  const lowerIdx = Math.floor(0.025 * iterations);
  const upperIdx = Math.floor(0.975 * iterations);

  return [
    Math.round(distribution[lowerIdx] * 1000) / 1000,
    Math.round(distribution[upperIdx] * 1000) / 1000,
  ];
}

/**
 * Comprehensive evaluation summary generator
 */
export function computeAllMetrics(
  predictions: TriagePrediction[],
  bootstrapSeed = 42,
  bootstrapIterations = 1000,
): MetricSummary {
  const simplified = predictions.map((p) => ({ ref: p.referencePriority, pred: p.predictedPriority }));
  const latencies = predictions.map((p) => p.latencyMs);

  const accuracy = calculateAccuracy(simplified);
  const accuracyCI = bootstrapCI(simplified, calculateAccuracy, bootstrapIterations, bootstrapSeed);

  const highMetrics = calculateClassMetrics(simplified, 'high');
  const mediumMetrics = calculateClassMetrics(simplified, 'medium');
  const lowMetrics = calculateClassMetrics(simplified, 'low');

  const highRecallCI = bootstrapCI(
    simplified,
    (s) => calculateClassMetrics(s, 'high').recall,
    bootstrapIterations,
    bootstrapSeed + 1,
  );

  const underTriage = calculateUnderTriageRate(simplified);
  const underTriageRateCI = bootstrapCI(simplified, calculateUnderTriageRate, bootstrapIterations, bootstrapSeed + 2);

  const overTriage = calculateOverTriageRate(simplified);
  const overTriageRateCI = bootstrapCI(simplified, calculateOverTriageRate, bootstrapIterations, bootstrapSeed + 3);

  const kappa = calculateQuadraticWeightedKappa(simplified);
  const quadraticKappaCI = bootstrapCI(
    simplified,
    calculateQuadraticWeightedKappa,
    bootstrapIterations,
    bootstrapSeed + 4,
  );

  const matrix = calculateConfusionMatrix(simplified);

  const parseFallbackCount = predictions.filter((p) => p.parseFallbackTriggered).length;
  const safetyGuardCount = predictions.filter((p) => p.safetyGuardTriggered).length;

  return {
    sampleSize: predictions.length,
    accuracy: Math.round(accuracy * 1000) / 1000,
    accuracyCI,
    highRecall: Math.round(highMetrics.recall * 1000) / 1000,
    highRecallCI,
    highPrecision: Math.round(highMetrics.precision * 1000) / 1000,
    mediumRecall: Math.round(mediumMetrics.recall * 1000) / 1000,
    mediumPrecision: Math.round(mediumMetrics.precision * 1000) / 1000,
    lowRecall: Math.round(lowMetrics.recall * 1000) / 1000,
    lowPrecision: Math.round(lowMetrics.precision * 1000) / 1000,
    underTriageRate: Math.round(underTriage * 1000) / 1000,
    underTriageRateCI,
    overTriageRate: Math.round(overTriage * 1000) / 1000,
    overTriageRateCI,
    quadraticKappa: Math.round(kappa * 1000) / 1000,
    quadraticKappaCI,
    confusionMatrix: {
      labels: ['high', 'medium', 'low'],
      matrix,
    },
    medianLatencyMs: Math.round(calculatePercentile(latencies, 50)),
    p95LatencyMs: Math.round(calculatePercentile(latencies, 95)),
    parseFallbackCount,
    parseFallbackRate: predictions.length > 0 ? Math.round((parseFallbackCount / predictions.length) * 1000) / 1000 : 0,
    safetyGuardTriggeredCount: safetyGuardCount,
    safetyGuardTriggeredRate:
      predictions.length > 0 ? Math.round((safetyGuardCount / predictions.length) * 1000) / 1000 : 0,
  };
}
