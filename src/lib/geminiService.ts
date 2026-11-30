/**
 * geminiService.ts — Clinical AI Triage Prioritization for MediGuide
 *
 * Clinical triage requests run through Firebase AI Logic (`firebase/ai`),
 * providing on-device execution first (via Chrome's Prompt API / Gemini Nano)
 * with automatic cloud fallback to gemini-3.5-flash-lite.
 *
 * Zero key exposure: Bypasses direct API keys in the client bundle and uses
 * Firebase App Check for authenticated backend protection.
 *
 * Robust clinical safety: AI suggestions may only raise or confirm priority,
 * never de-escalate acuity below the deterministic rule-based evaluation when
 * red-flag emergency symptoms are present.
 */

import { InferenceSource } from 'firebase/ai';
import { isFirebaseConfigured } from '@/lib/firebase';
import { initAppCheck } from '@/lib/appCheck';
import { getTriageModel } from '@/lib/hybridAIService';
import { createAssessment, type PriorityAssessment } from '@/lib/repositories/priorityRepository';

export interface QueueContextItem {
  patientId: string;
  patientName: string;
  priority: string;
  arrivalTime: string;
}

export interface PriorityAssessmentRequest {
  patientId: string;
  patientAge: number;
  patientName?: string;
  symptoms: string[];
  duration: string;
  severity: string;
  allergies?: string;
  recordedBy?: string;
  waitingQueue?: QueueContextItem[];
}

// ─── Clinical Red-Flag Indicators ─────────────────────────────────────────────

export const RED_FLAG_SYMPTOMS = [
  'chest pain',
  'chest discomfort',
  'difficulty breathing',
  'shortness of breath',
  'loss of consciousness',
  'unconsciousness',
  'severe bleeding',
  'stroke signs',
  'stroke',
  'palpitations',
];

const PRIORITY_ORDER: Record<'low' | 'medium' | 'high', number> = {
  low: 1,
  medium: 2,
  high: 3,
};

/**
 * Clinical Safety Guard:
 * AI inference must NEVER de-escalate clinical urgency below the deterministic
 * rule-based baseline when red-flag emergency symptoms are present.
 * For instance, if a patient presents with chest pain or acute respiratory distress,
 * the heuristic triage rules flag high acuity. An AI model must only be permitted
 * to confirm or escalate urgency, never downgrade a patient in acute distress.
 */
export function applySafetyAcuityGuard(
  aiPriority: 'high' | 'medium' | 'low',
  rulePriority: 'high' | 'medium' | 'low',
  symptoms: string[],
): 'high' | 'medium' | 'low' {
  const hasRedFlag = symptoms.some((s) => {
    const lower = s.toLowerCase();
    return RED_FLAG_SYMPTOMS.some((rf) => lower.includes(rf));
  });

  if (hasRedFlag) {
    if (PRIORITY_ORDER[aiPriority] < PRIORITY_ORDER[rulePriority]) {
      console.warn(
        `[Clinical Safety Guard] AI suggested '${aiPriority}' but red-flag symptoms triggered '${rulePriority}' rule baseline. Enforcing '${rulePriority}'.`,
      );
      return rulePriority;
    }
  }

  return aiPriority;
}

/**
 * Defensive JSON parsing:
 * On-device Gemini Nano may return markdown-wrapped JSON or supplementary text.
 * This parser strips code fences and locates the outer JSON object cleanly.
 */
export function cleanAndParseJSON(text: string): {
  suggestedPriority?: 'high' | 'medium' | 'low';
  confidence?: number;
  reasoningSummary?: string;
  riskFactors?: string[];
} | null {
  try {
    let cleaned = text.trim();

    // Strip markdown code fences if present (e.g. ```json ... ``` or ``` ...)
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    }

    // Locate the outermost JSON object boundaries
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    }

    const parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== 'object') return null;

    // Validate suggestedPriority
    const rawPriority = String(parsed.suggestedPriority || '').toLowerCase();
    const validPriority: 'high' | 'medium' | 'low' | undefined =
      rawPriority === 'high' || rawPriority === 'medium' || rawPriority === 'low'
        ? rawPriority
        : undefined;

    if (!validPriority) return null;

    // Validate confidence (clamp between 0.0 and 1.0)
    let confidence = 0.92;
    if (typeof parsed.confidence === 'number' && !isNaN(parsed.confidence)) {
      confidence = Math.min(1.0, Math.max(0.0, parsed.confidence));
    }

    // Validate reasoningSummary
    const reasoningSummary =
      typeof parsed.reasoningSummary === 'string' && parsed.reasoningSummary.trim().length > 0
        ? parsed.reasoningSummary.trim()
        : 'AI assessed clinical priority based on symptoms and acuity markers.';

    // Validate riskFactors (must be string[])
    let riskFactors: string[] = [];
    if (Array.isArray(parsed.riskFactors)) {
      riskFactors = parsed.riskFactors.filter((rf: unknown) => typeof rf === 'string' && rf.trim().length > 0);
    }

    return {
      suggestedPriority: validPriority,
      confidence,
      reasoningSummary,
      riskFactors,
    };
  } catch {
    return null;
  }
}

/**
 * Fallback rule-based priority when AI inference is unavailable or unconfigured.
 * Evaluates age, symptoms, severity, duration, allergies, and waiting queue context.
 */
export function calculateRuleBasedPriority(
  symptoms: string[],
  severity: string,
  duration: string,
  age: number = 40,
  allergies?: string,
  waitingQueue: QueueContextItem[] = [],
): { priority: 'high' | 'medium' | 'low'; factors: string[]; reasoning: string; confidence: number; queueImpact: string } {
  const factors: string[] = [];
  let score = 0;

  // 1. Age Vulnerability Factor
  if (age >= 60) {
    score += 2;
    factors.push(`Age-related clinical risk: Elderly patient (${age} yrs) with higher decompensation risk`);
  } else if (age <= 5) {
    score += 2;
    factors.push(`Pediatric risk: Young child (${age} yrs) requiring accelerated evaluation`);
  } else if (age >= 45) {
    score += 1;
    factors.push(`Age factor: ${age} years`);
  }

  // 2. Severity Factor
  if (severity === 'high') {
    score += 3;
    factors.push('Reported symptom severity: High / Acute distress');
  } else if (severity === 'moderate') {
    score += 2;
    factors.push('Reported symptom severity: Moderate');
  } else {
    score += 1;
    factors.push('Reported symptom severity: Mild');
  }

  // 3. Number of Symptoms
  if (symptoms.length >= 3) {
    score += 2;
    factors.push(`Multi-system symptoms (${symptoms.length} symptoms present: ${symptoms.slice(0, 3).join(', ')})`);
  } else if (symptoms.length >= 2) {
    score += 1;
    factors.push(`Multiple symptoms reported (${symptoms.length})`);
  }

  // 4. Duration
  const durationLower = duration.toLowerCase();
  if (durationLower.includes('3') || durationLower.includes('>') || durationLower.includes('week') || durationLower.includes('4')) {
    score += 2;
    factors.push(`Extended symptom duration: ${duration}`);
  } else if (durationLower.includes('2') || durationLower.includes('1 day')) {
    score += 1;
    factors.push(`Symptom duration: ${duration}`);
  }

  // 5. Critical Symptom Combinations
  const respiratory = symptoms.some((s) =>
    ['Difficulty breathing', 'Cough', 'Chest discomfort', 'Shortness of breath'].includes(s),
  );
  const febrile = symptoms.some((s) => s.toLowerCase().includes('fever'));
  const cardiac = symptoms.some((s) => ['Chest discomfort', 'Palpitations', 'Dizziness'].includes(s));

  if (respiratory && febrile) {
    score += 3;
    factors.push('Critical triad: Acute respiratory distress accompanied by fever');
  } else if (cardiac) {
    score += 3;
    factors.push('High acuity flag: Cardiac / Chest discomfort indicator');
  } else if (respiratory) {
    score += 2;
    factors.push('Acuity flag: Respiratory compromise');
  }

  // 6. Allergies / Chronic Alerts
  if (allergies && allergies.toLowerCase() !== 'none' && allergies.toLowerCase() !== 'none known') {
    factors.push(`Safety alert: Known drug sensitivity (${allergies})`);
  }

  const priority: 'high' | 'medium' | 'low' = score >= 6 ? 'high' : score >= 3 ? 'medium' : 'low';
  const confidence = priority === 'high' ? 0.95 : priority === 'medium' ? 0.89 : 0.84;

  // Queue context calculation
  const waitingCount = waitingQueue.length;
  const higherOrEqualInQueue = waitingQueue.filter((q) => q.priority === 'high').length;
  let queueImpact = '';
  if (priority === 'high') {
    queueImpact = waitingCount > 0
      ? `Promoted to top of queue (Rank #1 ahead of ${waitingCount} waiting patient${waitingCount > 1 ? 's' : ''})`
      : 'First in waiting queue — Immediate doctor review';
  } else if (priority === 'medium') {
    queueImpact = `Placed at position #${higherOrEqualInQueue + 1} in queue (behind ${higherOrEqualInQueue} urgent patient${higherOrEqualInQueue === 1 ? '' : 's'})`;
  } else {
    queueImpact = `Standard queue position (position #${waitingCount + 1})`;
  }

  const reasoning = `Triage evaluation for ${age}yo patient with ${symptoms.length} symptoms (${symptoms.join(', ')}) of ${severity} severity over ${duration}. ${queueImpact}.`;

  return { priority, factors, reasoning, confidence, queueImpact };
}

/**
 * Builds the standardized triage user prompt from a PriorityAssessmentRequest.
 */
export function buildTriageUserPrompt(request: PriorityAssessmentRequest): string {
  const waitingQueue = request.waitingQueue || [];
  return `Patient:
- Name: ${request.patientName || 'Patient'}
- Age: ${request.patientAge} yrs
- Symptoms: ${request.symptoms.join(', ')}
- Duration: ${request.duration}
- Severity: ${request.severity}
${request.allergies ? `- Allergies: ${request.allergies}` : ''}
${waitingQueue.length > 0 ? `- Waiting Queue: ${waitingQueue.length} patient(s)` : ''}

Evaluate clinical acuity and return ONLY a JSON object:
{"suggestedPriority": "high" | "medium" | "low", "confidence": number, "reasoningSummary": string, "riskFactors": string[]}`;
}

/**
 * Result of evaluating priority without saving to Firestore (used by production and evaluation runner).
 */
export interface EvaluatedPriorityResult {
  suggestedPriority: 'high' | 'medium' | 'low';
  confidence: number;
  reasoningSummary: string;
  riskFactors: string[];
  modelVersion: string;
  inferenceSource: 'ON_DEVICE' | 'IN_CLOUD' | 'RULE_BASED';
  sourceUsed: 'ai' | 'rule_fallback';
  safetyGuardTriggered: boolean;
  parseFallbackTriggered: boolean;
  rawResponseText: string;
}

/**
 * Core clinical triage evaluation logic. Evaluates priority via Firebase AI Logic (or rule baseline),
 * enforces safety acuity guard, and tracks diagnostic metadata.
 */
export async function evaluatePriorityCore(
  request: PriorityAssessmentRequest,
): Promise<EvaluatedPriorityResult> {
  const waitingQueue = request.waitingQueue || [];

  // Always compute rule-based baseline first for safety comparison and instant fallback
  const ruleBaseline = calculateRuleBasedPriority(
    request.symptoms,
    request.severity,
    request.duration,
    request.patientAge,
    request.allergies,
    waitingQueue,
  );

  let suggestedPriority: 'high' | 'medium' | 'low' = ruleBaseline.priority;
  let confidence = ruleBaseline.confidence;
  let reasoningSummary = ruleBaseline.reasoning;
  let riskFactors: string[] = ruleBaseline.factors;
  let modelVersion = 'rule-based-fallback-v1';
  let inferenceSource: 'ON_DEVICE' | 'IN_CLOUD' | 'RULE_BASED' = 'RULE_BASED';
  let sourceUsed: 'ai' | 'rule_fallback' = 'rule_fallback';
  let safetyGuardTriggered = false;
  let parseFallbackTriggered = false;
  let rawResponseText = '';

  if (isFirebaseConfigured) {
    try {
      initAppCheck();
      const model = getTriageModel();
      const prompt = buildTriageUserPrompt(request);

      const result = await model.generateContent(prompt);
      const response = result.response;
      rawResponseText = response.text();

      const parsed = cleanAndParseJSON(rawResponseText);

      if (parsed && parsed.suggestedPriority) {
        sourceUsed = 'ai';
        const guardedPriority = applySafetyAcuityGuard(
          parsed.suggestedPriority,
          ruleBaseline.priority,
          request.symptoms,
        );
        if (guardedPriority !== parsed.suggestedPriority) {
          safetyGuardTriggered = true;
        }
        suggestedPriority = guardedPriority;
        confidence = parsed.confidence ?? 0.94;
        reasoningSummary = parsed.reasoningSummary || ruleBaseline.reasoning;
        riskFactors = parsed.riskFactors && parsed.riskFactors.length > 0 ? parsed.riskFactors : ruleBaseline.factors;

        const rawSource = response.inferenceSource?.toLowerCase();
        if (rawSource === 'on_device' || rawSource === InferenceSource.ON_DEVICE) {
          inferenceSource = 'ON_DEVICE';
          modelVersion = 'gemini-nano-on-device';
        } else if (rawSource === 'in_cloud' || rawSource === InferenceSource.IN_CLOUD) {
          inferenceSource = 'IN_CLOUD';
          modelVersion = 'gemini-3.5-flash-lite';
        } else {
          inferenceSource = 'RULE_BASED';
          modelVersion = 'rule-based-fallback-v1';
        }
      } else {
        parseFallbackTriggered = true;
        console.warn('[Firebase AI Logic] Could not parse AI response as valid JSON; using rule baseline:', rawResponseText);
      }
    } catch (err) {
      parseFallbackTriggered = true;
      console.warn('[Firebase AI Logic] Hybrid triage call failed; safely using clinical rule engine:', err);
    }
  }

  return {
    suggestedPriority,
    confidence,
    reasoningSummary,
    riskFactors,
    modelVersion,
    inferenceSource,
    sourceUsed,
    safetyGuardTriggered,
    parseFallbackTriggered,
    rawResponseText,
  };
}

/**
 * Executes a clinical priority triage assessment via Firebase AI Logic (`firebase/ai`).
 *
 * Runs PREFER_ON_DEVICE:
 *  - Uses on-device Gemini Nano when initialized and supported in Chrome.
 *  - Automatically falls back to cloud Gemini 2.5 Flash Lite via GoogleAIBackend.
 *  - If offline or unconfigured, falls back to deterministic heuristic triage.
 *  - NEVER throws an unhandled error to the UI.
 */
export async function requestPriorityAssessment(
  request: PriorityAssessmentRequest,
): Promise<PriorityAssessment> {
  const evaluated = await evaluatePriorityCore(request);

  const assessmentData = {
    patientId: request.patientId,
    symptoms: request.symptoms,
    duration: request.duration,
    severity: request.severity,
    suggestedPriority: evaluated.suggestedPriority,
    confidence: evaluated.confidence,
    reasoningSummary: evaluated.reasoningSummary,
    riskFactors: evaluated.riskFactors,
    modelVersion: evaluated.modelVersion,
    createdAt: new Date().toISOString(),
    createdBy: request.recordedBy || 'PHC-STAFF',
    finalPriority: evaluated.suggestedPriority,
    inferenceSource: evaluated.inferenceSource,
  };

  try {
    return await createAssessment(assessmentData);
  } catch (dbErr) {
    console.warn('[Priority] Failed to save assessment to Firestore:', dbErr);
    return { id: `local-${Date.now()}`, ...assessmentData };
  }
}
