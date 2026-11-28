/**
 * HybridHealthGuideScreen — MediGuide Hybrid Health Guide
 *
 * Provides general health EDUCATION only via Firebase AI Logic Hybrid Inference.
 *
 * This screen is completely separate from the clinical triage system.
 * It must NEVER be used to diagnose patients, prescribe medication,
 * or determine emergency priority.
 *
 * Architecture:
 *   - Firebase AI Logic SDK (firebase/ai)
 *   - InferenceMode.PREFER_ON_DEVICE (Chrome Prompt API → cloud fallback)
 *   - Model: gemini-2.5-flash-lite (cloud fallback)
 *   - Device Model: initializeDeviceModel() via user gesture
 *   - Actual inferenceSource read from SDK response metadata
 *   - App Check via src/lib/appCheck.ts
 *   - Offline fallback via src/lib/hybridAIService.ts
 */

import { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Send,
  Loader2,
  AlertTriangle,
  WifiOff,
  Info,
  ShieldCheck,
  RefreshCw,
  HelpCircle,
  Heart,
} from 'lucide-react';
import { ScreenHeader, StatusBadge } from '@/components/ui';
import HybridAIStatus from '@/components/HybridAIStatus';
import InferenceSourceBadge from '@/components/InferenceSourceBadge';
import {
  askHealthGuide,
  getOfflineHealthResource,
  type HybridHealthGuideResult,
  type HybridAIError,
} from '@/lib/hybridAIService';
import { initAppCheck, getAppCheck } from '@/lib/appCheck';

// ─── Types ───────────────────────────────────────────────────────────────────

type RequestState = 'idle' | 'loading' | 'success' | 'error' | 'offline-fallback';

// ─── Suggested questions ──────────────────────────────────────────────────────

const SUGGESTED_QUESTIONS = [
  'What are the warning signs of dehydration?',
  'How can I manage a mild fever at home?',
  'What is the difference between a cold and the flu?',
  'What should I know about managing high blood pressure?',
  'How do I know if a minor wound needs medical evaluation?',
  'What are common general symptoms of diabetes?',
];

// ─── Component ───────────────────────────────────────────────────────────────

export default function HybridHealthGuideScreen() {
  const [question, setQuestion] = useState('');
  const [state, setState] = useState<RequestState>('idle');
  const [result, setResult] = useState<HybridHealthGuideResult | null>(null);
  const [error, setError] = useState<HybridAIError | null>(null);
  const [offlineContent, setOfflineContent] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [appCheckReady, setAppCheckReady] = useState(false);

  const responseRef = useRef<HTMLDivElement>(null);

  // Track online/offline transitions
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initialise App Check on mount
  useEffect(() => {
    try {
      initAppCheck();
      setAppCheckReady(getAppCheck() !== null);
    } catch {
      setAppCheckReady(false);
    }
  }, []);

  // Scroll to response when it appears
  useEffect(() => {
    if ((state === 'success' || state === 'error' || state === 'offline-fallback') && responseRef.current) {
      responseRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [state]);

  // ── Submission handler ──────────────────────────────────────────────────────

  const handleSubmit = async () => {
    const trimmed = question.trim();
    if (!trimmed || state === 'loading') return;

    setState('loading');
    setResult(null);
    setError(null);
    setOfflineContent(null);

    try {
      const aiResult = await askHealthGuide(trimmed);
      setResult(aiResult);
      setState('success');
    } catch (err: unknown) {
      const hybridErr = err as HybridAIError;

      // If offline and AI unavailable, show local educational content
      if (!isOnline || hybridErr.code === 'NETWORK_ERROR' || hybridErr.code === 'MODEL_UNAVAILABLE') {
        const localContent = getOfflineHealthResource(trimmed);
        setOfflineContent(localContent);
        setState('offline-fallback');
      } else {
        setError(hybridErr);
        setState('error');
      }
    }
  };

  const handleReset = () => {
    setState('idle');
    setResult(null);
    setError(null);
    setOfflineContent(null);
  };

  const handleSuggestedQuestion = (q: string) => {
    setQuestion(q);
    handleReset();
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="animate-fade-in max-w-3xl mx-auto space-y-6">

      {/* Header */}
      <ScreenHeader
        title="Hybrid Health Guide"
        subtitle="Firebase AI Logic — on-device + cloud hybrid inference"
      >
        <StatusBadge variant="teal">
          General Education Only
        </StatusBadge>
      </ScreenHeader>

      {/* Important disclaimer */}
      <div className="flex gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200">
        <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-amber-800">Not a diagnostic tool</p>
          <p className="text-xs text-amber-700 mt-0.5">
            This feature provides general health education only. It cannot diagnose conditions,
            prescribe medication, or replace clinical triage. For medical assessment, use
            the clinical triage feature with licensed staff.
          </p>
          <p className="text-xs font-bold text-red-700 mt-1">
            🚨 For emergencies: call 112 / 108 / 911 immediately.
          </p>
        </div>
      </div>

      {/* AI Status & On-Device Model Manager panel */}
      <HybridAIStatus appCheckReady={appCheckReady} isOnline={isOnline} />

      {/* Connectivity badge */}
      {!isOnline && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200">
          <WifiOff className="w-4 h-4 text-red-600 flex-shrink-0" />
          <p className="text-xs text-red-700 font-medium">
            Offline — cloud inference unavailable. If your device has initialized on-device Gemini Nano,
            your question will be answered locally. Otherwise, offline health resources will be
            shown.
          </p>
        </div>
      )}

      {/* Question input area */}
      <div className="card p-6">
        <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-3 block">
          <span className="flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5" />
            Your health question
          </span>
        </label>

        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder="e.g. What are the symptoms of dehydration and how can I manage them?"
          rows={4}
          disabled={state === 'loading'}
          className="input-field resize-none mb-4"
        />

        {/* Privacy notice */}
        <div className="flex items-start gap-2 mb-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
          <ShieldCheck className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-slate-500 leading-relaxed">
            <strong>Privacy:</strong> Only your typed question text is sent to the AI service.
            No patient records, names, IDs, allergies, or medical history are included.
            When processed <strong>in the cloud</strong>, your question is sent to Google's
            servers via Firebase AI Logic. When processed <strong>on-device</strong>, your
            question stays entirely on your local machine.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSubmit}
            disabled={!question.trim() || state === 'loading'}
            className="btn-primary"
          >
            {state === 'loading' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Processing…
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Ask Health Guide
              </>
            )}
          </button>

          {state !== 'idle' && state !== 'loading' && (
            <button onClick={handleReset} className="btn-secondary">
              <RefreshCw className="w-4 h-4" />
              New question
            </button>
          )}

          <span className="text-xs text-slate-400 ml-auto hidden sm:block">
            Ctrl+Enter to submit
          </span>
        </div>
      </div>

      {/* Suggested questions (shown when idle) */}
      {state === 'idle' && (
        <div className="card p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            Suggested questions
          </p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                onClick={() => handleSuggestedQuestion(q)}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading state */}
      {state === 'loading' && (
        <div className="card p-6 flex items-center gap-4 animate-fade-in">
          <div className="relative">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-teal-500 to-brand-500 p-0.5">
              <div className="w-full h-full bg-white rounded-[10px] flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-teal-500 animate-spin" />
              </div>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Evaluating inference route (PREFER_ON_DEVICE)…
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Firebase AI Logic checks on-device availability first, then falls back to cloud Gemini if needed.
            </p>
          </div>
        </div>
      )}

      {/* Success response */}
      {state === 'success' && result && (
        <div ref={responseRef} className="card p-6 animate-fade-in border-teal-200">
          <div className="flex items-start justify-between mb-4 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center">
                <Heart className="w-4 h-4 text-teal-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Health Guide Response</p>
                <p className="text-xs text-slate-500">
                  {new Date(result.completedAt).toLocaleTimeString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <InferenceSourceBadge source={result.inferenceSource} />
              {result.appCheckActive && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  App Check
                </span>
              )}
            </div>
          </div>

          <div className="prose-sm text-slate-700 leading-relaxed whitespace-pre-wrap border-t border-slate-100 pt-4">
            {result.responseText}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-start gap-2">
            <Info className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-400">
              This is general health education information, not medical advice. Consult a
              qualified healthcare professional for diagnosis and treatment.
              Actual inference source confirmed by Firebase AI Logic SDK response metadata.
            </p>
          </div>
        </div>
      )}

      {/* Offline fallback */}
      {state === 'offline-fallback' && offlineContent && (
        <div ref={responseRef} className="card p-6 animate-fade-in border-amber-200">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
              <WifiOff className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Offline Health Resources</p>
              <p className="text-xs text-amber-600 font-medium">
                Pre-written information — not AI-generated
              </p>
            </div>
          </div>

          <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap border-t border-slate-100 pt-4">
            {offlineContent}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-start gap-2">
            <Info className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-400">
              This is pre-written offline content, not an AI-generated response. It is provided as
              a fallback when both on-device and cloud inference are unavailable.
            </p>
          </div>
        </div>
      )}

      {/* Error state */}
      {state === 'error' && error && (
        <div ref={responseRef} className="card p-6 animate-fade-in border-red-200">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-red-600" />
            </div>
            <p className="text-sm font-bold text-red-800">AI Request Failed</p>
          </div>

          <p className="text-sm text-slate-700 mb-3">{error.message}</p>

          {error.code === 'APP_CHECK_UNAVAILABLE' && (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-700">
              <strong>Setup required:</strong> Firebase App Check must be configured. Set
              VITE_RECAPTCHA_SITE_KEY in your .env file and register the reCAPTCHA site key in
              Firebase Console → App Check.
            </div>
          )}

          {error.code === 'FIREBASE_NOT_CONFIGURED' && (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-700">
              <strong>Setup required:</strong> Set VITE_FIREBASE_* environment variables. See
              .env.example for the required keys and get your config from Firebase Console.
            </div>
          )}

          {error.code === 'QUOTA_EXCEEDED' && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
              The AI quota has been exceeded. Please wait a few minutes before trying again.
            </div>
          )}

          <div className="flex items-start gap-2 mt-3">
            <Info className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-400">
              Error code: <code className="font-mono">{error.code}</code>
            </p>
          </div>
        </div>
      )}

      {/* How it works info box */}
      <div className="card p-5">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5" />
          How hybrid inference works
        </p>
        <div className="space-y-2 text-xs text-slate-600">
          <div className="flex items-start gap-2.5">
            <div className="w-5 h-5 rounded bg-teal-100 text-teal-600 flex items-center justify-center flex-shrink-0 font-bold text-[10px]">1</div>
            <p><strong>On-device first:</strong> When run in desktop Chrome 139+ with Gemini Nano initialized, queries execute locally via the Prompt API with zero network latency.</p>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="w-5 h-5 rounded bg-brand-100 text-brand-600 flex items-center justify-center flex-shrink-0 font-bold text-[10px]">2</div>
            <p><strong>Cloud fallback:</strong> If Gemini Nano is uninitialized, unavailable, or on an unsupported browser, the SDK automatically routes to cloud-hosted <code>gemini-2.5-flash-lite</code>.</p>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="w-5 h-5 rounded bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 font-bold text-[10px]">3</div>
            <p><strong>Confirmed source:</strong> The inference source badge shows the actual backend used, extracted directly from SDK response metadata (<code>response.inferenceSource</code>).</p>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="w-5 h-5 rounded bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0 font-bold text-[10px]">4</div>
            <p><strong>Offline fallback:</strong> When both AI routes are unavailable, verified offline health education resources are provided.</p>
          </div>
        </div>
      </div>

    </div>
  );
}
