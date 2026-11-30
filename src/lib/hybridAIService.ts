/**
 * hybridAIService.ts — Firebase AI Logic Hybrid Inference service for MediGuide
 *
 * Provides general health EDUCATION only.
 *
 * This service is completely separate from the existing clinical triage engine
 * (geminiService.ts / AIPrioritizationBuffer / priorityRepository). It must
 * never be used to diagnose patients, prescribe medication, or determine
 * emergency triage priority.
 *
 * Architecture:
 *   - Firebase AI Logic SDK (firebase/ai)
 *   - Backend: GoogleAIBackend (Gemini Developer API)
 *   - Hybrid Mode: InferenceMode.PREFER_ON_DEVICE
 *   - Fallback Cloud Model: gemini-3.5-flash-lite (Firebase AI Logic supported default)
 *   - On-device Model Initialization: initializeDeviceModel() via user gesture
 *   - Inference Source: Read directly from result.response.inferenceSource metadata
 *   - App Check: Protected via src/lib/appCheck.ts
 */

import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
  type GenerativeModel,
  type OnDeviceParams,
} from 'firebase/ai';
import { app, isFirebaseConfigured } from '@/lib/firebase';
import { initAppCheck } from '@/lib/appCheck';

// ─── Types ──────────────────────────────────────────────────────────────────

/** Status of on-device model initialization and download */
export type DeviceModelStatus = 'uninitialized' | 'initializing' | 'ready' | 'failed';

/** Which inference backend actually served this response */
export type InferenceSourceType = 'ON_DEVICE' | 'IN_CLOUD' | 'RULE_BASED' | 'UNKNOWN';

/** Result of a single-turn health guide query */
export interface HybridHealthGuideResult {
  /** The plain-text answer from the AI. */
  responseText: string;
  /** Which backend actually handled the request. */
  inferenceSource: InferenceSourceType;
  /** Timestamp when the response was received (ISO 8601). */
  completedAt: string;
  /** Whether App Check was active for this request. */
  appCheckActive: boolean;
}

/** Detailed error from the hybrid AI pipeline */
export interface HybridAIError {
  code:
    | 'APP_CHECK_UNAVAILABLE'
    | 'FIREBASE_NOT_CONFIGURED'
    | 'MODEL_UNAVAILABLE'
    | 'QUOTA_EXCEEDED'
    | 'NETWORK_ERROR'
    | 'CONTENT_FILTERED'
    | 'UNKNOWN';
  message: string;
  raw?: unknown;
}

// ─── Health education system prompt ──────────────────────────────────────────

const HEALTH_EDUCATION_SYSTEM_PROMPT = `You are MediGuide Health Assistant, a general health education tool.
Your role is to provide clear, accurate, general health information and help users navigate healthcare services.

STRICT LIMITS — you must never:
- Diagnose medical conditions
- Prescribe or recommend specific prescription medications or dosages
- Replace a licensed healthcare professional
- Override or contradict emergency medical guidance
- Access, store, or repeat personal patient data

For ANY question about a potentially life-threatening situation (chest pain, difficulty breathing,
loss of consciousness, severe bleeding, stroke symptoms, poisoning, etc.), immediately prepend your
response with:

🚨 EMERGENCY: If this is a life-threatening emergency, call emergency services (112 / 108 / 911)
immediately. Do not wait for AI advice.

Respond in plain language. Keep answers to 3–5 concise paragraphs unless a list is clearer.
Remind the user to consult a qualified healthcare professional for personal medical decisions.`;

// ─── Offline health education content ───────────────────────────────────────

const OFFLINE_HEALTH_RESOURCES: Record<string, string> = {
  default: `General health guidance is not available offline because on-device AI is not ready on this device or browser.

**What you can do offline:**
- Contact your registered healthcare provider directly.
- In an emergency, dial 112, 108, or 911.
- Review any printed health materials provided at registration.

**Common general advice (always consult a doctor for personal guidance):**
- Stay hydrated: 8–10 glasses of water daily.
- Wash hands frequently with soap and water.
- Get adequate sleep (7–9 hours for adults).
- Take prescribed medications as directed.
- Monitor chronic conditions (blood pressure, blood sugar) as recommended by your doctor.`,
};

// ─── Model Singletons & State Management ─────────────────────────────────────

let _aiInstance: ReturnType<typeof getAI> | null = null;
let _healthGuideModel: GenerativeModel | null = null;
let _triageModel: GenerativeModel | null = null;
let _evalCloudModel: GenerativeModel | null = null;
let _evalOnDeviceModel: GenerativeModel | null = null;
let _deviceModelStatus: DeviceModelStatus = 'uninitialized';
let _deviceModelProgress = 0;
let _deviceModelError: string | null = null;
let _initPromise: Promise<{ success: boolean; error?: string }> | null = null;

/**
 * Returns or initializes the shared Firebase AI Logic instance protected by App Check.
 */
function getSharedAI(): ReturnType<typeof getAI> {
  if (_aiInstance) return _aiInstance;
  initAppCheck();
  _aiInstance = getAI(app, { backend: new GoogleAIBackend() });
  return _aiInstance;
}

/**
 * Gets or creates the GenerativeModel singleton configured for patient health education.
 * Cloud fallback model: gemini-3.5-flash-lite with HEALTH_EDUCATION_SYSTEM_PROMPT.
 * On-device Prompt API: onDeviceParams with system prompt and English I/O expectation.
 */
export function getHealthGuideModel(): GenerativeModel {
  if (_healthGuideModel) return _healthGuideModel;

  const ai = getSharedAI();
  _healthGuideModel = getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: {
      model: 'gemini-3.5-flash-lite',
      systemInstruction: HEALTH_EDUCATION_SYSTEM_PROMPT,
      generationConfig: {
        maxOutputTokens: 600,
        temperature: 0.2,
      },
    },
    onDeviceParams: {
      createOptions: {
        expectedInputs: [{ type: 'text', languages: ['en'] }],
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
        initialPrompts: [
          {
            role: 'system',
            content: [{ type: 'text', value: HEALTH_EDUCATION_SYSTEM_PROMPT }],
          },
        ],
      },
    },
  });

  return _healthGuideModel;
}

/** System prompt for clinical acuity triage assistant */
export const TRIAGE_SYSTEM_PROMPT =
  'You are an expert clinical triage assistant supporting medical staff at a Primary Health Center (PHC). ' +
  'Evaluate patient clinical acuity and output ONLY a valid JSON object matching the requested schema. ' +
  'No prose, no markdown, no code fences, no extra text.';

/** Shared generation configuration for clinical triage across all models */
export const TRIAGE_CLOUD_MODEL_NAME = 'gemini-3.5-flash-lite';
export const TRIAGE_GENERATION_CONFIG = {
  maxOutputTokens: 250,
  temperature: 0.1,
  responseMimeType: 'application/json',
};
export const TRIAGE_ON_DEVICE_PARAMS: OnDeviceParams = {
  createOptions: {
    expectedInputs: [{ type: 'text', languages: ['en'] }],
    expectedOutputs: [{ type: 'text', languages: ['en'] }],
    initialPrompts: [
      {
        role: 'system',
        content: [{ type: 'text', value: TRIAGE_SYSTEM_PROMPT }],
      },
    ],
  },
};

/**
 * Gets or creates the GenerativeModel singleton configured for clinical acuity triage.
 * Cloud fallback model: gemini-3.5-flash-lite with TRIAGE_SYSTEM_PROMPT.
 * On-device Prompt API: onDeviceParams with system prompt and English I/O expectation.
 */
export function getTriageModel(): GenerativeModel {
  if (_triageModel) return _triageModel;

  const ai = getSharedAI();
  _triageModel = getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: {
      model: TRIAGE_CLOUD_MODEL_NAME,
      systemInstruction: TRIAGE_SYSTEM_PROMPT,
      generationConfig: TRIAGE_GENERATION_CONFIG,
    },
    onDeviceParams: TRIAGE_ON_DEVICE_PARAMS,
  });

  return _triageModel;
}

/**
 * Gets or creates dedicated GenerativeModel instance forced ONLY to cloud inference (System B).
 * Uses InferenceMode.ONLY_IN_CLOUD to guarantee cloud execution.
 * Shares identical cloud parameters, model, and generation config as production.
 */
export function getEvalCloudTriageModel(): GenerativeModel {
  if (_evalCloudModel) return _evalCloudModel;

  const ai = getSharedAI();
  _evalCloudModel = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: {
      model: TRIAGE_CLOUD_MODEL_NAME,
      systemInstruction: TRIAGE_SYSTEM_PROMPT,
      generationConfig: TRIAGE_GENERATION_CONFIG,
    },
  });

  return _evalCloudModel;
}

/**
 * Gets or creates dedicated GenerativeModel instance forced ONLY to on-device execution (System C).
 * Uses InferenceMode.ONLY_ON_DEVICE to guarantee local execution.
 * Shares identical on-device parameters, system prompts, and options as production.
 */
export function getEvalOnDeviceTriageModel(): GenerativeModel {
  if (_evalOnDeviceModel) return _evalOnDeviceModel;

  const ai = getSharedAI();
  _evalOnDeviceModel = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: TRIAGE_ON_DEVICE_PARAMS,
  });

  return _evalOnDeviceModel;
}

/**
 * Backward-compatible alias for getHealthGuideModel.
 */
export const getHybridModel = getHealthGuideModel;

/**
 * Returns current on-device model status and download progress.
 */
export function getOnDeviceModelInfo(): {
  status: DeviceModelStatus;
  progress: number;
  error: string | null;
} {
  return {
    status: _deviceModelStatus,
    progress: _deviceModelProgress,
    error: _deviceModelError,
  };
}

/**
 * Initializes the on-device model (Chrome Prompt API / Gemini Nano).
 *
 * IMPORTANT:
 * - Must be called on or after a user interaction (e.g. button click)
 *   to comply with Chrome browser activation requirements.
 * - Prevents duplicate initialization if already in progress.
 * - Single initialization prepares the underlying on-device model shared across tasks.
 * - If initialization fails, cloud fallback remains completely operational.
 */
export async function initializeOnDeviceModel(
  onProgress?: (progressValue: number) => void
): Promise<{ success: boolean; error?: string }> {
  if (_deviceModelStatus === 'ready') {
    return { success: true };
  }

  // Prevent duplicate concurrent initialization
  if (_initPromise) {
    return _initPromise;
  }

  _deviceModelStatus = 'initializing';
  _deviceModelError = null;
  _deviceModelProgress = 0;

  _initPromise = (async () => {
    try {
      const model = getHealthGuideModel();
      await model.initializeDeviceModel((progressValue: number) => {
        _deviceModelProgress = progressValue;
        if (onProgress) {
          onProgress(progressValue);
        }
      });

      _deviceModelStatus = 'ready';
      _deviceModelProgress = 1;
      _deviceModelError = null;
      console.info('[HybridAI] On-device model successfully initialized and ready.');
      return { success: true };
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      _deviceModelStatus = 'failed';
      _deviceModelError = errMsg;
      console.warn('[HybridAI] On-device model initialization failed (cloud fallback remains active):', errMsg);
      return { success: false, error: errMsg };
    } finally {
      _initPromise = null;
    }
  })();

  return _initPromise;
}

// ─── Query Execution ────────────────────────────────────────────────────────

/**
 * Submits a single-turn health education question to Firebase AI Logic.
 * Uses PREFER_ON_DEVICE inference mode:
 *   - If on-device Gemini Nano is ready, execution happens locally.
 *   - If not yet initialized or unavailable, automatically routes to cloud Gemini.
 *   - Captures real inferenceSource from SDK response metadata.
 *
 * @param question - The user's health education question (plain text).
 * @returns A {@link HybridHealthGuideResult} with response and actual verified inference source.
 * @throws {@link HybridAIError} on failure.
 */
export async function askHealthGuide(question: string): Promise<HybridHealthGuideResult> {
  if (!question || question.trim().length === 0) {
    throw {
      code: 'UNKNOWN',
      message: 'Please enter a question before submitting.',
    } satisfies HybridAIError;
  }

  if (!isFirebaseConfigured) {
    throw {
      code: 'FIREBASE_NOT_CONFIGURED',
      message:
        'Firebase is not configured. Please set the VITE_FIREBASE_* environment variables. ' +
        'See .env.example for the required keys.',
    } satisfies HybridAIError;
  }

  // Ensure App Check is initialized prior to making AI requests
  const appCheckInstance = initAppCheck();
  const appCheckActive = appCheckInstance !== null;

  try {
    const model = getHealthGuideModel();
    const result = await model.generateContent(question.trim());
    const response = result.response;
    const responseText = response.text();

    // Read the actual inference source from SDK response metadata.
    // The Firebase AI Logic SDK sets response.inferenceSource = 'on_device' | 'in_cloud'.
    const rawSource = response.inferenceSource?.toLowerCase();

    let inferenceSource: InferenceSourceType = 'UNKNOWN';
    if (rawSource === 'on_device' || rawSource === InferenceSource.ON_DEVICE) {
      inferenceSource = 'ON_DEVICE';
    } else if (rawSource === 'in_cloud' || rawSource === InferenceSource.IN_CLOUD) {
      inferenceSource = 'IN_CLOUD';
    }

    return {
      responseText,
      inferenceSource,
      completedAt: new Date().toISOString(),
      appCheckActive,
    };
  } catch (err: unknown) {
    const errMessage = err instanceof Error ? err.message : String(err);
    const lowerMsg = errMessage.toLowerCase();

    if (lowerMsg.includes('app-check') || lowerMsg.includes('appcheck')) {
      throw {
        code: 'APP_CHECK_UNAVAILABLE',
        message:
          'Firebase App Check verification failed. Please ensure App Check is configured ' +
          'in Firebase Console and your reCAPTCHA site key is set in VITE_RECAPTCHA_SITE_KEY.',
        raw: err,
      } satisfies HybridAIError;
    }

    if (lowerMsg.includes('quota') || lowerMsg.includes('429')) {
      throw {
        code: 'QUOTA_EXCEEDED',
        message: 'AI request quota exceeded. Please wait a moment before trying again.',
        raw: err,
      } satisfies HybridAIError;
    }

    if (lowerMsg.includes('network') || lowerMsg.includes('fetch') || lowerMsg.includes('failed to fetch')) {
      throw {
        code: 'NETWORK_ERROR',
        message:
          'Unable to reach the AI service. Check your internet connection. ' +
          'If the on-device model is available, try again — it may work offline.',
        raw: err,
      } satisfies HybridAIError;
    }

    if (lowerMsg.includes('safety') || lowerMsg.includes('blocked') || lowerMsg.includes('content')) {
      throw {
        code: 'CONTENT_FILTERED',
        message:
          'The response was filtered by safety settings. Please rephrase your question ' +
          'as a general health education query.',
        raw: err,
      } satisfies HybridAIError;
    }

    if (lowerMsg.includes('model') || lowerMsg.includes('unavailable') || lowerMsg.includes('not found')) {
      throw {
        code: 'MODEL_UNAVAILABLE',
        message:
          'The AI model is not available. This may happen if neither the on-device model ' +
          'nor the cloud service is reachable. Please try again later.',
        raw: err,
      } satisfies HybridAIError;
    }

    throw {
      code: 'UNKNOWN',
      message: `An unexpected error occurred: ${errMessage}`,
      raw: err,
    } satisfies HybridAIError;
  }
}

/**
 * Returns pre-written offline health education content when both on-device
 * and cloud inference are unavailable.
 * This is clearly distinguished from AI-generated content in the UI.
 */
export function getOfflineHealthResource(topic?: string): string {
  if (topic) {
    const lowerTopic = topic.toLowerCase();
    for (const key of Object.keys(OFFLINE_HEALTH_RESOURCES)) {
      if (key !== 'default' && lowerTopic.includes(key)) {
        return OFFLINE_HEALTH_RESOURCES[key];
      }
    }
  }
  return OFFLINE_HEALTH_RESOURCES['default'];
}

/**
 * Checks whether the browser environment meets requirements for on-device inference:
 *  - Platform: Desktop Chrome (not mobile, not non-Chrome)
 *  - Version: Chrome 139 or later (current documented requirement for Firebase AI Logic Web on-device)
 *  - API Availability: Checks actual presence of Chrome Prompt API (window.ai)
 */
export function checkBrowserCompatibility(): {
  isSupportedBrowser: boolean;
  hasPromptAPI: boolean;
  chromeMajor: number;
  reason: string;
  browser: string;
} {
  const ua = navigator.userAgent;
  const isDesktop = !/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isChrome = /Chrome\/(\d+)/.test(ua) && !/Chromium\//.test(ua) && !/Edg\//.test(ua);
  const chromeMatch = ua.match(/Chrome\/(\d+)/);
  const chromeMajor = chromeMatch ? parseInt(chromeMatch[1], 10) : 0;

  // Check actual Prompt API availability.
  // Modern Chrome (139+) exposes the Prompt API via `LanguageModel` in the global scope (self).
  // We check for `'LanguageModel' in self` first, and keep `window.ai` as a secondary fallback
  // so on-device capability is not falsely reported as unsupported.
  const hasPromptAPI =
    (typeof self !== 'undefined' && 'LanguageModel' in self) ||
    (typeof window !== 'undefined' &&
      typeof ((window as unknown) as Record<string, unknown>)['ai'] !== 'undefined');

  // Current requirement: Desktop Chrome 139 or later
  if (isDesktop && isChrome && chromeMajor >= 139) {
    if (hasPromptAPI) {
      return {
        isSupportedBrowser: true,
        hasPromptAPI: true,
        chromeMajor,
        reason: 'Desktop Chrome 139+ with Prompt API detected. Ready to initialize on-device model.',
        browser: `Chrome ${chromeMajor} (Desktop)`,
      };
    }
    return {
      isSupportedBrowser: true,
      hasPromptAPI: false,
      chromeMajor,
      reason:
        `Desktop Chrome ${chromeMajor} detected. Enable chrome://flags/#prompt-api-for-gemini-nano-multimodal-input ` +
        'and relaunch Chrome to activate the Prompt API (verify with `await LanguageModel.availability()` in DevTools).',
      browser: `Chrome ${chromeMajor} (Desktop)`,
    };
  }

  if (isChrome && chromeMajor < 139) {
    return {
      isSupportedBrowser: false,
      hasPromptAPI,
      chromeMajor,
      reason:
        `Chrome ${chromeMajor} detected. Firebase AI Logic Web on-device inference requires desktop Chrome 139 or later. ` +
        'Cloud inference will be used automatically.',
      browser: `Chrome ${chromeMajor}`,
    };
  }

  const browserName = ua.includes('Firefox')
    ? 'Firefox'
    : ua.includes('Safari') && !ua.includes('Chrome')
    ? 'Safari'
    : ua.includes('Edg')
    ? 'Edge'
    : 'Non-Chrome browser';

  return {
    isSupportedBrowser: false,
    hasPromptAPI: false,
    chromeMajor: 0,
    reason:
      'On-device inference requires desktop Chrome 139 or later with Gemini Nano. ' +
      'Cloud inference will automatically serve all health guide requests.',
    browser: browserName,
  };
}
