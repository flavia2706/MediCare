/**
 * Evaluation Configuration
 * Fixed seeds and split parameters for reproducible triage evaluation.
 */

export const EVAL_CONFIG = {
  seed: 20261129,
  devRatio: 0.3,
  testRatio: 0.7,
  totalCasesTarget: 100,
  bootstrapIterations: 1000,
  bootstrapSeed: 42,
  referenceFramework: 'ESI (Emergency Severity Index v4) mapped to 3-tier High/Medium/Low',
  modelVersion: {
    cloud: 'gemini-3.5-flash-lite',
    onDevice: 'gemini-nano-on-device',
    ruleEngine: 'rule-based-fallback-v1',
  },
  generationSettings: {
    temperature: 0.1,
    maxOutputTokens: 250,
    responseMimeType: 'application/json',
  },
};
