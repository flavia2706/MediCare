import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Firebase Admin SDK
admin.initializeApp();
const db = admin.firestore();

export interface PriorityAssessmentRequest {
  patientId: string;
  patientAge: number;
  symptoms: string[];
  duration: string;
  severity: string;
  allergies?: string;
}

export interface PriorityAssessment {
  id: string;
  patientId: string;
  symptoms: string[];
  duration: string;
  severity: string;
  suggestedPriority: 'high' | 'medium' | 'low';
  confidence: number;
  reasoningSummary: string;
  riskFactors: string[];
  modelVersion: string;
  createdAt: string;
  createdBy: string;
  reviewedBy?: string;
  reviewedAt?: string;
  finalPriority?: 'high' | 'medium' | 'low';
  overrideReason?: string;
}

export interface PriorityAssessmentResponse {
  assessment: PriorityAssessment;
}

/**
 * Fallback rule-based priority assessment when Gemini API is unavailable or unconfigured.
 */
function calculateRuleBasedPriority(
  symptoms: string[],
  severity: string,
  duration: string,
): { priority: 'high' | 'medium' | 'low'; factors: string[]; reasoning: string; confidence: number } {
  const factors: string[] = [];
  let score = 0;

  if (severity === 'high') {
    score += 3;
    factors.push('Reported symptom severity: High');
  } else if (severity === 'moderate') {
    score += 2;
    factors.push('Reported symptom severity: Moderate');
  } else {
    score += 1;
    factors.push('Reported symptom severity: Mild');
  }

  if (symptoms.length >= 3) {
    score += 2;
    factors.push(`Multiple reported symptoms (${symptoms.length} selected)`);
  } else if (symptoms.length >= 2) {
    score += 1;
    factors.push(`${symptoms.length} symptoms reported`);
  }

  const durationLower = duration.toLowerCase();
  if (durationLower.includes('3') || durationLower.includes('>')) {
    score += 2;
    factors.push(`Symptom duration: ${duration} (extended)`);
  } else if (durationLower.includes('2') || durationLower.includes('1 day')) {
    score += 1;
    factors.push(`Symptom duration: ${duration}`);
  }

  const respiratory = symptoms.some((s) =>
    ['Difficulty breathing', 'Cough', 'Chest discomfort'].includes(s),
  );
  const febrile = symptoms.some((s) => s === 'Fever');
  if (respiratory && febrile) {
    score += 2;
    factors.push('Rule-based criteria matched: RESPIRATORY + FEBRILE');
  } else if (respiratory) {
    score += 1;
    factors.push('Respiratory symptom detected');
  }

  const priority: 'high' | 'medium' | 'low' = score >= 6 ? 'high' : score >= 3 ? 'medium' : 'low';
  const confidence = 0.85;
  const reasoning = `Rule-based evaluation based on ${symptoms.length} symptoms with ${severity} severity over ${duration}.`;

  return { priority, factors, reasoning, confidence };
}

/**
 * Cloud Function to assess patient triage priority using Gemini AI with fallback.
 * The Gemini API key is accessed securely via environment variables or Secret Manager.
 */
export const assessPatientPriority = onCall<PriorityAssessmentRequest, Promise<PriorityAssessmentResponse>>(
  {
    cors: true,
    secrets: ['GEMINI_API_KEY'],
  },
  async (request) => {
    const data = request.data;
    if (!data || !data.patientId || !data.symptoms) {
      throw new HttpsError('invalid-argument', 'Missing required fields: patientId and symptoms are required.');
    }

    const { patientId, patientAge, symptoms, duration, severity, allergies } = data;
    const apiKey = process.env.GEMINI_API_KEY;

    let suggestedPriority: 'high' | 'medium' | 'low' = 'medium';
    let confidence = 0.85;
    let reasoningSummary = '';
    let riskFactors: string[] = [];
    let modelVersion = 'rule-based-fallback-v1';

    if (apiKey) {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
          model: 'gemini-1.5-flash',
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        });

        const prompt = `You are a clinical decision support system assisting healthcare workers at a Primary Health Center (PHC).
Evaluate the following patient data for triage prioritization.

Patient Information:
- Age: ${patientAge} years
- Symptoms: ${symptoms.join(', ')}
- Duration: ${duration}
- Self-Reported Severity: ${severity}
${allergies ? `- Known Allergies: ${allergies}` : ''}

Triage Categories:
- "high": Acute distress, respiratory compromise, chest pain, high fever with altered vitals, potential emergency requiring immediate doctor attention.
- "medium": Moderate symptoms, stable vitals, condition requiring consultation soon but not immediately life-threatening.
- "low": Mild or chronic symptoms, routine complaints, stable condition.

Return a JSON object with this exact structure:
{
  "suggestedPriority": "high" | "medium" | "low",
  "confidence": number (between 0.0 and 1.0),
  "reasoningSummary": string (1-2 clear clinical sentences explaining the priority),
  "riskFactors": string[] (list of identified clinical risk factors or red flags)
}`;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const parsed = JSON.parse(responseText);

        if (parsed.suggestedPriority && ['high', 'medium', 'low'].includes(parsed.suggestedPriority)) {
          suggestedPriority = parsed.suggestedPriority;
          confidence = typeof parsed.confidence === 'number' ? parsed.confidence : 0.9;
          reasoningSummary = parsed.reasoningSummary || 'AI assessed priority based on clinical symptoms.';
          riskFactors = Array.isArray(parsed.riskFactors) ? parsed.riskFactors : [];
          modelVersion = 'gemini-1.5-flash';
        } else {
          throw new Error('Invalid JSON format received from Gemini');
        }
      } catch (geminiError) {
        console.warn('Gemini API evaluation failed, falling back to rule-based triage:', geminiError);
        const fallback = calculateRuleBasedPriority(symptoms, severity, duration);
        suggestedPriority = fallback.priority;
        confidence = fallback.confidence;
        reasoningSummary = fallback.reasoning;
        riskFactors = fallback.factors;
        modelVersion = 'rule-based-fallback-v1';
      }
    } else {
      console.info('No GEMINI_API_KEY detected, using rule-based triage algorithm.');
      const fallback = calculateRuleBasedPriority(symptoms, severity, duration);
      suggestedPriority = fallback.priority;
      confidence = fallback.confidence;
      reasoningSummary = fallback.reasoning;
      riskFactors = fallback.factors;
      modelVersion = 'rule-based-fallback-v1';
    }

    const now = new Date().toISOString();
    const assessmentData: Omit<PriorityAssessment, 'id'> = {
      patientId,
      symptoms,
      duration,
      severity,
      suggestedPriority,
      confidence,
      reasoningSummary,
      riskFactors,
      modelVersion,
      createdAt: now,
      createdBy: request.auth?.uid ?? 'system-cloud-function',
    };

    // Save assessment to Firestore
    const docRef = await db.collection('priorityAssessments').add(assessmentData);
    const assessment: PriorityAssessment = {
      id: docRef.id,
      ...assessmentData,
    };

    return { assessment };
  },
);
