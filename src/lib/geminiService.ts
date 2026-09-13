import { GoogleGenerativeAI } from '@google/generative-ai';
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

/**
 * Fallback rule-based priority when Gemini is unavailable or unconfigured.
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
 * Executes a Gemini 1.5 Flash AI priority triage assessment directly in the client
 * without requiring the paid Firebase Blaze plan for Cloud Functions.
 */
export async function requestPriorityAssessment(
  request: PriorityAssessmentRequest,
): Promise<PriorityAssessment> {
  const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  const waitingQueue = request.waitingQueue || [];

  let suggestedPriority: 'high' | 'medium' | 'low' = 'medium';
  let confidence = 0.85;
  let reasoningSummary = '';
  let riskFactors: string[] = [];
  let modelVersion = 'rule-based-fallback-v1';

  if (geminiApiKey && geminiApiKey.trim() !== '' && !geminiApiKey.startsWith('your_') && !geminiApiKey.startsWith('AIzaSyDemo')) {
    try {
      const genAI = new GoogleGenerativeAI(geminiApiKey.trim());
      const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      });

      const prompt = `You are an expert clinical triage assistant supporting medical staff at a Primary Health Center (PHC).
Evaluate the following patient's clinical acuity, considering age, symptoms, duration, severity, and the current waiting queue line.

Patient Profile:
- Name: ${request.patientName || 'Patient'}
- Age: ${request.patientAge} years
- Symptoms: ${request.symptoms.join(', ')}
- Duration: ${request.duration}
- Self-Reported Severity: ${request.severity}
${request.allergies ? `- Known Allergies: ${request.allergies}` : ''}

Current Waiting Line Context:
- Total Patients in Queue: ${waitingQueue.length}
${waitingQueue.map((q, i) => `  ${i + 1}. ${q.patientName} (Priority: ${q.priority.toUpperCase()}, Waiting since: ${q.arrivalTime})`).join('\n')}

Triage Rules & Prioritization Logic:
- "high": High risk / acute distress, elderly with respiratory/chest complaints, unstable vitals, requires immediate consultation ahead of routine patients.
- "medium": Moderate complaints, stable condition, prompt consultation required.
- "low": Mild/chronic complaints, routine queue order.

Return a JSON object with this exact structure:
{
  "suggestedPriority": "high" | "medium" | "low",
  "confidence": number (between 0.0 and 1.0),
  "reasoningSummary": string (2 clear clinical sentences explaining the acuity, age factor, and queue ordering decision),
  "riskFactors": string[] (list of 2-4 identified clinical risk factors or red flags)
}`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      const parsed = JSON.parse(responseText);

      if (parsed.suggestedPriority && ['high', 'medium', 'low'].includes(parsed.suggestedPriority)) {
        suggestedPriority = parsed.suggestedPriority;
        confidence = typeof parsed.confidence === 'number' ? parsed.confidence : 0.94;
        reasoningSummary = parsed.reasoningSummary || 'AI assessed priority based on clinical symptoms and queue context.';
        riskFactors = Array.isArray(parsed.riskFactors) ? parsed.riskFactors : [];
        modelVersion = 'gemini-1.5-flash';
      } else {
        throw new Error('Invalid JSON format received from Gemini');
      }
    } catch (err) {
      console.warn('[Gemini AI] Direct API call failed, falling back to rule engine:', err);
      const fallback = calculateRuleBasedPriority(
        request.symptoms,
        request.severity,
        request.duration,
        request.patientAge,
        request.allergies,
        waitingQueue,
      );
      suggestedPriority = fallback.priority;
      confidence = fallback.confidence;
      reasoningSummary = fallback.reasoning;
      riskFactors = fallback.factors;
      modelVersion = 'rule-based-fallback-v1';
    }
  } else {
    const fallback = calculateRuleBasedPriority(
      request.symptoms,
      request.severity,
      request.duration,
      request.patientAge,
      request.allergies,
      waitingQueue,
    );
    suggestedPriority = fallback.priority;
    confidence = fallback.confidence;
    reasoningSummary = fallback.reasoning;
    riskFactors = fallback.factors;
    modelVersion = 'rule-based-fallback-v1';
  }

  const assessmentData = {
    patientId: request.patientId,
    symptoms: request.symptoms,
    duration: request.duration,
    severity: request.severity,
    suggestedPriority,
    confidence,
    reasoningSummary,
    riskFactors,
    modelVersion,
    createdAt: new Date().toISOString(),
    createdBy: request.recordedBy || 'PHC-STAFF',
    finalPriority: suggestedPriority,
  };

  try {
    return await createAssessment(assessmentData);
  } catch (dbErr) {
    console.warn('[Priority] Failed to save assessment to Firestore:', dbErr);
    return { id: `local-${Date.now()}`, ...assessmentData };
  }
}
