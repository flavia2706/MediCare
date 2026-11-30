import { useState, useRef } from 'react';
import {
  Play,
  Pause,
  Download,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Cloud,
  Layers,
  Clock,
  ShieldAlert,
  Loader2,
  StopCircle,
  RefreshCw,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { ScreenHeader, StatusBadge } from '@/components/ui';
import {
  getTriageModel,
  getEvalCloudTriageModel,
  getEvalOnDeviceTriageModel,
  checkBrowserCompatibility,
} from '@/lib/hybridAIService';
import {
  calculateRuleBasedPriority,
  applySafetyAcuityGuard,
  cleanAndParseJSON,
} from '@/lib/geminiService';
import testCasesData from '../../evaluation/data/cases.test.json';
import devCasesData from '../../evaluation/data/cases.dev.json';
import { EVAL_CONFIG } from '../../evaluation/config';
import type { UserRole } from '@/types';

// SDK version read from dependencies
const FIREBASE_SDK_VERSION = '12.19.0';

export type EvalSystemId = 'system_b' | 'system_c' | 'system_d';
export type EvalSplit = 'test' | 'dev';

const TEST_SHA256 = '2154faa05acaa2f5b13720599e58633fc33d0a038500ccd02d5555560239e43f';
const DEV_SHA256 = '47b50926b89427cf8cea1d039cae0eef369d8db193b6ea1497e05a4d3dcbf9bc';

interface TestCase {
  id: string;
  category: string;
  inputs: {
    patientId: string;
    patientAge: number;
    patientName: string;
    symptoms: string[];
    duration: string;
    severity: 'high' | 'moderate' | 'mild';
    allergies?: string;
  };
  reference_priority: 'high' | 'medium' | 'low';
  reference_rationale: string;
}

export interface EvalCaseResult {
  caseId: string;
  category: string;
  inputs: {
    patientId: string;
    patientAge: number;
    patientName: string;
    symptoms: string[];
    duration: string;
    severity: string;
    allergies?: string;
  };
  referencePriority: 'high' | 'medium' | 'low';
  predictedPriority: 'high' | 'medium' | 'low';
  inferenceSource: 'ON_DEVICE' | 'IN_CLOUD' | 'RULE_BASED' | 'UNKNOWN';
  sourceUsed: 'ai' | 'rule_fallback';
  latencyMs: number;
  safetyGuardTriggered: boolean;
  parseFallbackTriggered: boolean;
  rawModelOutput: string;
  error?: string;
  status: 'completed' | 'failed';
}

interface EvaluateScreenProps {
  role?: UserRole;
  onBack?: () => void;
}

export default function EvaluateScreen({ role }: EvaluateScreenProps) {
  const [selectedSystem, setSelectedSystem] = useState<EvalSystemId>('system_d');
  const [selectedSplit, setSelectedSplit] = useState<EvalSplit>('test');
  const [delayMs, setDelayMs] = useState<number>(300);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentCaseIndex, setCurrentCaseIndex] = useState(0);
  const [results, setResults] = useState<EvalCaseResult[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>('Ready to evaluate.');
  const [fatalError, setFatalError] = useState<string | null>(null);

  const abortRef = useRef(false);
  const pauseRef = useRef(false);

  const activeCases: TestCase[] = selectedSplit === 'test'
    ? (testCasesData as TestCase[])
    : (devCasesData as TestCase[]);

  const activeSha256 = selectedSplit === 'test' ? TEST_SHA256 : DEV_SHA256;

  // Strict Staff/Admin Access Control
  const isAuthorized = role === 'admin' || role === 'doctor' || role === 'nurse' || role === 'staff';
  if (!isAuthorized) {
    return (
      <div className="card p-8 text-center max-w-lg mx-auto mt-10">
        <ShieldAlert className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-800 mb-2">Restricted Access</h2>
        <p className="text-sm text-slate-600 mb-4">
          The Clinical Evaluation Runner is restricted to authorized medical staff and administrators.
        </p>
      </div>
    );
  }

  const runEvaluation = async (indicesToRun?: number[]) => {
    setIsRunning(true);
    setIsPaused(false);
    abortRef.current = false;
    pauseRef.current = false;
    setFatalError(null);

    // Pre-flight check for System C (On-Device Nano)
    if (selectedSystem === 'system_c') {
      const compat = checkBrowserCompatibility();
      if (!compat.hasPromptAPI) {
        setIsRunning(false);
        const errMsg = 'On-device model unavailable: Chrome Prompt API is not ready on this browser. Ensure Chrome 139+ with chrome://flags/#prompt-api-for-gemini-nano-multimodal-input enabled and model downloaded.';
        setFatalError(errMsg);
        setStatusMessage(errMsg);
        return;
      }
    }

    // Select the appropriate dedicated model instance
    let modelInstance;
    try {
      if (selectedSystem === 'system_b') {
        modelInstance = getEvalCloudTriageModel();
      } else if (selectedSystem === 'system_c') {
        modelInstance = getEvalOnDeviceTriageModel();
      } else {
        modelInstance = getTriageModel(); // Production PREFER_ON_DEVICE
      }
    } catch (e: unknown) {
      const errStr = e instanceof Error ? e.message : String(e);
      setIsRunning(false);
      setFatalError(`Failed to initialize model instance: ${errStr}`);
      return;
    }

    const currentResultsMap = new Map<string, EvalCaseResult>();
    for (const r of results) {
      currentResultsMap.set(r.caseId, r);
    }

    const targetIndices = indicesToRun && indicesToRun.length > 0
      ? indicesToRun
      : activeCases.map((_, idx) => idx);

    setStatusMessage(`Running evaluation on ${targetIndices.length} cases for ${selectedSystem}...`);

    for (let step = 0; step < targetIndices.length; step++) {
      if (abortRef.current) {
        setStatusMessage('Evaluation stopped by user.');
        break;
      }

      while (pauseRef.current) {
        setStatusMessage('Evaluation paused. Click Resume to continue.');
        await new Promise((resolve) => setTimeout(resolve, 300));
        if (abortRef.current) break;
      }

      if (abortRef.current) break;

      const caseIdx = targetIndices[step];
      const tc = activeCases[caseIdx];

      setCurrentCaseIndex(caseIdx + 1);
      setProgress(Math.round(((step + 1) / targetIndices.length) * 100));
      setStatusMessage(`Evaluating case ${caseIdx + 1} of ${activeCases.length}: ${tc.id}...`);

      const prompt = `Patient:
- Name: ${tc.inputs.patientName || 'Patient'}
- Age: ${tc.inputs.patientAge} yrs
- Symptoms: ${tc.inputs.symptoms.join(', ')}
- Duration: ${tc.inputs.duration}
- Severity: ${tc.inputs.severity}
${tc.inputs.allergies ? `- Allergies: ${tc.inputs.allergies}` : ''}

Evaluate clinical acuity and return ONLY a JSON object:
{"suggestedPriority": "high" | "medium" | "low", "confidence": number, "reasoningSummary": string, "riskFactors": string[]}`;

      const start = performance.now();
      let rawText = '';
      let rawSource: 'ON_DEVICE' | 'IN_CLOUD' | 'RULE_BASED' | 'UNKNOWN' = 'UNKNOWN';
      let sourceUsed: 'ai' | 'rule_fallback' = 'ai';
      let parseFallback = false;
      let safetyGuardTriggered = false;
      let predicted: 'high' | 'medium' | 'low' = 'medium';
      let errStr: string | undefined;
      let status: 'completed' | 'failed' = 'completed';

      try {
        const responseResult = await modelInstance.generateContent(prompt);
        const resp = responseResult.response;
        rawText = resp.text();
        const sdkSource = resp.inferenceSource?.toLowerCase();
        if (sdkSource === 'on_device') rawSource = 'ON_DEVICE';
        else if (sdkSource === 'in_cloud') rawSource = 'IN_CLOUD';
        else rawSource = 'UNKNOWN';

        // Strict validity check for System C
        if (selectedSystem === 'system_c' && rawSource !== 'ON_DEVICE') {
          throw new Error(`System C requires ON_DEVICE execution, but SDK reported inferenceSource '${rawSource}'. Stopping run.`);
        }

        const parsed = cleanAndParseJSON(rawText);

        if (parsed && parsed.suggestedPriority) {
          const aiSuggested = parsed.suggestedPriority;

          if (selectedSystem === 'system_b' || selectedSystem === 'system_c') {
            predicted = aiSuggested;
          } else {
            // System D: Full pipeline with safety guard
            const ruleBaseline = calculateRuleBasedPriority(
              tc.inputs.symptoms,
              tc.inputs.severity,
              tc.inputs.duration,
              tc.inputs.patientAge,
              tc.inputs.allergies,
            );
            predicted = applySafetyAcuityGuard(
              aiSuggested,
              ruleBaseline.priority,
              tc.inputs.symptoms,
            );
            if (predicted !== aiSuggested) {
              safetyGuardTriggered = true;
            }
          }
          sourceUsed = 'ai';
        } else {
          // Parse failed
          parseFallback = true;
          sourceUsed = 'rule_fallback';
          const ruleBaseline = calculateRuleBasedPriority(
            tc.inputs.symptoms,
            tc.inputs.severity,
            tc.inputs.duration,
            tc.inputs.patientAge,
            tc.inputs.allergies,
          );
          predicted = ruleBaseline.priority;
        }
      } catch (err: unknown) {
        errStr = err instanceof Error ? err.message : String(err);
        status = 'failed';
        parseFallback = true;
        sourceUsed = 'rule_fallback';
        rawSource = 'RULE_BASED';

        const ruleBaseline = calculateRuleBasedPriority(
          tc.inputs.symptoms,
          tc.inputs.severity,
          tc.inputs.duration,
          tc.inputs.patientAge,
          tc.inputs.allergies,
        );
        predicted = ruleBaseline.priority;

        // If System C encountered an on-device fatal unavailability, halt the entire run
        if (selectedSystem === 'system_c' && (errStr.includes('on_device') || errStr.includes('unavailable') || errStr.includes('not ready'))) {
          setFatalError(`On-device model execution aborted: ${errStr}`);
          setIsRunning(false);
          return;
        }
      }

      const latencyMs = Math.round(performance.now() - start);

      const caseResult: EvalCaseResult = {
        caseId: tc.id,
        category: tc.category,
        inputs: tc.inputs,
        referencePriority: tc.reference_priority,
        predictedPriority: predicted,
        inferenceSource: rawSource,
        sourceUsed,
        latencyMs,
        safetyGuardTriggered,
        parseFallbackTriggered: parseFallback,
        rawModelOutput: rawText,
        error: errStr,
        status,
      };

      currentResultsMap.set(tc.id, caseResult);
      setResults(Array.from(currentResultsMap.values()));

      // Configurable delay between API calls to prevent rate limits
      if (delayMs > 0 && step < targetIndices.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    setIsRunning(false);
    setIsPaused(false);
    setStatusMessage(`Finished run. Recorded ${currentResultsMap.size} cases.`);
  };

  const handlePauseResume = () => {
    if (isPaused) {
      pauseRef.current = false;
      setIsPaused(false);
    } else {
      pauseRef.current = true;
      setIsPaused(true);
    }
  };

  const handleStop = () => {
    abortRef.current = true;
    pauseRef.current = false;
    setIsRunning(false);
    setIsPaused(false);
  };

  const handleRetryFailed = () => {
    const failedIndices: number[] = [];
    activeCases.forEach((tc, idx) => {
      const res = results.find((r) => r.caseId === tc.id);
      if (!res || res.status === 'failed') {
        failedIndices.push(idx);
      }
    });
    if (failedIndices.length > 0) {
      runEvaluation(failedIndices);
    }
  };

  const exportResultsJSON = () => {
    if (results.length === 0) return;

    const systemLabels: Record<EvalSystemId, string> = {
      system_b: 'System B (Cloud AI Only, No Acuity Guard)',
      system_c: 'System C (On-Device Gemini Nano Only, No Acuity Guard)',
      system_d: 'System D (Full Production Hybrid Pipeline)',
    };

    const browserInfo = checkBrowserCompatibility();

    const runFile = {
      system: systemLabels[selectedSystem],
      systemId: selectedSystem,
      evaluatedAt: new Date().toISOString(),
      environment: {
        model:
          selectedSystem === 'system_c'
            ? EVAL_CONFIG.modelVersion.onDevice
            : EVAL_CONFIG.modelVersion.cloud,
        sdkVersion: `firebase@${FIREBASE_SDK_VERSION}`,
        browser: browserInfo.browser || navigator.userAgent,
        userAgent: navigator.userAgent,
        chromeMajor: browserInfo.chromeMajor,
        generationSettings: EVAL_CONFIG.generationSettings,
      },
      dataset: {
        split: selectedSplit,
        totalCases: results.length,
        testFileSha256: activeSha256,
      },
      results: results.map((r) => ({
        caseId: r.caseId,
        inputs: r.inputs,
        referencePriority: r.referencePriority,
        predictedPriority: r.predictedPriority,
        inferenceSource: r.inferenceSource,
        sourceUsed: r.sourceUsed,
        latencyMs: r.latencyMs,
        safetyGuardTriggered: r.safetyGuardTriggered,
        parseFallbackTriggered: r.parseFallbackTriggered,
        rawModelOutput: r.rawModelOutput,
        error: r.error,
        status: r.status,
      })),
    };

    const blob = new Blob([JSON.stringify(runFile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedSystem}_${selectedSplit}_results_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const completedCount = results.filter((r) => r.status === 'completed').length;
  const failedCount = results.filter((r) => r.status === 'failed').length;
  const fallbackCount = results.filter((r) => r.sourceUsed === 'rule_fallback').length;
  const correctCount = results.filter((r) => r.predictedPriority === r.referencePriority).length;
  const liveAccuracy = results.length > 0 ? (correctCount / results.length) * 100 : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <ScreenHeader
        title="Clinical Triage Evaluation Runner"
        subtitle="In-browser benchmark runner with SDK mode enforcement, resilience controls, and export"
      >
        <StatusBadge variant="amber">Staff / Admin Only</StatusBadge>
      </ScreenHeader>

      {/* Dataset Split Banner */}
      {selectedSplit === 'test' ? (
        <div className="p-4 bg-red-50 border-2 border-red-300 rounded-2xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-red-900">
              TEST SPLIT LOADED — STRICT HELD-OUT COHORT
            </h4>
            <p className="text-xs text-red-700 mt-0.5">
              Do NOT tune prompts or heuristic rules on this split. The 70 held-out cases must only be evaluated once for final submission reporting.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 bg-blue-50 border-2 border-blue-300 rounded-2xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-blue-900">
              DEVELOPMENT SPLIT (30 CASES)
            </h4>
            <p className="text-xs text-blue-700 mt-0.5">
              Safe for testing, tuning prompts, verifying connectivity, and debugging inference settings.
            </p>
          </div>
        </div>
      )}

      {/* Fatal Error Notice */}
      {fatalError && (
        <div className="p-4 bg-red-100 border border-red-400 text-red-900 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-700 flex-shrink-0 mt-0.5" />
          <div className="text-xs font-semibold">{fatalError}</div>
        </div>
      )}

      {/* Control Banner */}
      <div className="card p-6 border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <Layers className="w-4 h-4 text-brand-600" /> 1. Select Pipeline & Split
          </h3>

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">Dataset Split:</label>
            <select
              value={selectedSplit}
              onChange={(e) => {
                if (!isRunning) {
                  setSelectedSplit(e.target.value as EvalSplit);
                  setResults([]);
                }
              }}
              disabled={isRunning}
              className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
            >
              <option value="test">Test Split (70 cases — Held-out)</option>
              <option value="dev">Dev Split (30 cases — Tuning)</option>
            </select>
          </div>
        </div>

        {/* System Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
          <button
            onClick={() => !isRunning && setSelectedSystem('system_b')}
            disabled={isRunning}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              selectedSystem === 'system_b'
                ? 'border-brand-600 bg-brand-50'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <Cloud className="w-4 h-4 text-brand-600" />
              <span className="font-semibold text-sm text-slate-900">System B: Cloud AI Only</span>
            </div>
            <p className="text-xs text-slate-500">
              Forced <code className="font-mono text-[10px] bg-slate-100 px-1">ONLY_IN_CLOUD</code>. Raw Gemini 3.5 Flash Lite. Safety guard disabled.
            </p>
          </button>

          <button
            onClick={() => !isRunning && setSelectedSystem('system_c')}
            disabled={isRunning}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              selectedSystem === 'system_c'
                ? 'border-brand-600 bg-brand-50'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <Cpu className="w-4 h-4 text-brand-600" />
              <span className="font-semibold text-sm text-slate-900">System C: On-Device Nano</span>
            </div>
            <p className="text-xs text-slate-500">
              Forced <code className="font-mono text-[10px] bg-slate-100 px-1">ONLY_ON_DEVICE</code>. Chrome Prompt API. Fails cleanly if model is unavailable.
            </p>
          </button>

          <button
            onClick={() => !isRunning && setSelectedSystem('system_d')}
            disabled={isRunning}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              selectedSystem === 'system_d'
                ? 'border-emerald-600 bg-emerald-50'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <ShieldAlert className="w-4 h-4 text-emerald-600" />
              <span className="font-semibold text-sm text-slate-900">System D: Full Pipeline</span>
            </div>
            <p className="text-xs text-slate-500">
              Production <code className="font-mono text-[10px] bg-slate-100 px-1">PREFER_ON_DEVICE</code> + Safety Acuity Guard + Rule Fallback.
            </p>
          </button>
        </div>

        {/* Pace & Execution Settings */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-3 px-4 bg-slate-50 rounded-xl mb-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-700">Pace Control:</span>
            <label className="flex items-center gap-1.5 text-slate-600">
              Delay between calls:
              <input
                type="number"
                min="0"
                max="5000"
                step="100"
                value={delayMs}
                onChange={(e) => setDelayMs(Math.max(0, parseInt(e.target.value) || 0))}
                disabled={isRunning}
                className="w-20 px-2 py-1 border border-slate-300 rounded font-mono text-center"
              />
              ms
            </label>
          </div>
          <div className="text-slate-500">
            SHA-256: <code className="font-mono text-[11px]">{activeSha256.slice(0, 16)}...</code>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            {!isRunning ? (
              <button
                onClick={() => runEvaluation()}
                className="btn-primary inline-flex items-center gap-2 px-5 py-2.5"
              >
                <Play className="w-4 h-4" /> Start Evaluation ({activeCases.length} Cases)
              </button>
            ) : (
              <>
                <button
                  onClick={handlePauseResume}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm text-white ${
                    isPaused ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {isPaused ? <><Play className="w-4 h-4" /> Resume</> : <><Pause className="w-4 h-4" /> Pause</>}
                </button>
                <button
                  onClick={handleStop}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 text-white font-semibold text-sm hover:bg-red-700"
                >
                  <StopCircle className="w-4 h-4" /> Stop
                </button>
              </>
            )}

            {failedCount > 0 && !isRunning && (
              <button
                onClick={handleRetryFailed}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 text-white font-semibold text-sm hover:bg-amber-600"
              >
                <RotateCcw className="w-4 h-4" /> Retry Failed Cases ({failedCount})
              </button>
            )}

            <button
              onClick={exportResultsJSON}
              disabled={results.length === 0 || isRunning}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="w-4 h-4" /> Export Results JSON ({results.length})
            </button>
          </div>

          <div className="text-right">
            <p className="text-xs font-semibold text-slate-700">{statusMessage}</p>
            <p className="text-[11px] text-slate-400">
              SDK: firebase@{FIREBASE_SDK_VERSION}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        {isRunning && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>Progress: Case {currentCaseIndex} / {activeCases.length}</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-brand-600 h-2 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Live Metrics Summary */}
      {results.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="card p-3 text-center">
            <p className="text-[11px] text-slate-400 font-semibold uppercase">Total / Completed</p>
            <p className="text-xl font-bold text-slate-800 mt-1">
              {completedCount} / {activeCases.length}
            </p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-[11px] text-slate-400 font-semibold uppercase">Failed Cases</p>
            <p className={`text-xl font-bold mt-1 ${failedCount > 0 ? 'text-red-600' : 'text-slate-700'}`}>
              {failedCount}
            </p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-[11px] text-slate-400 font-semibold uppercase">Rule Fallbacks</p>
            <p className="text-xl font-bold text-amber-600 mt-1">
              {fallbackCount}
            </p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-[11px] text-slate-400 font-semibold uppercase">Live Accuracy</p>
            <p className="text-xl font-bold text-brand-600 mt-1">
              {liveAccuracy.toFixed(1)}%
            </p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-[11px] text-slate-400 font-semibold uppercase">Safety Overrides</p>
            <p className="text-xl font-bold text-emerald-600 mt-1">
              {results.filter((r) => r.safetyGuardTriggered).length}
            </p>
          </div>
        </div>
      )}

      {/* Results Table */}
      {results.length > 0 && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 text-sm">
              Live Case Execution Log
            </h3>
            <span className="text-xs text-slate-500">
              Showing {results.length} cases
            </span>
          </div>

          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="p-2.5 font-semibold text-slate-700">Case ID</th>
                  <th className="p-2.5 font-semibold text-slate-700">Ref Priority</th>
                  <th className="p-2.5 font-semibold text-slate-700">Predicted</th>
                  <th className="p-2.5 font-semibold text-slate-700">Inference Source</th>
                  <th className="p-2.5 font-semibold text-slate-700">Decision Origin</th>
                  <th className="p-2.5 font-semibold text-slate-700">Latency</th>
                  <th className="p-2.5 font-semibold text-slate-700">Status</th>
                  <th className="p-2.5 font-semibold text-slate-700">Guard Override</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((r) => (
                  <tr key={r.caseId} className="hover:bg-slate-50">
                    <td className="p-2.5 font-mono text-slate-600 font-semibold">{r.caseId}</td>
                    <td className="p-2.5 uppercase font-semibold">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${
                          r.referencePriority === 'high'
                            ? 'bg-red-100 text-red-700'
                            : r.referencePriority === 'medium'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {r.referencePriority}
                      </span>
                    </td>
                    <td className="p-2.5 uppercase font-semibold">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${
                          r.predictedPriority === 'high'
                            ? 'bg-red-100 text-red-700'
                            : r.predictedPriority === 'medium'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {r.predictedPriority}
                      </span>
                    </td>
                    <td className="p-2.5 font-mono text-[10px] text-slate-600">{r.inferenceSource}</td>
                    <td className="p-2.5 text-slate-600 font-medium">
                      {r.sourceUsed === 'ai' ? 'AI' : 'Rule Fallback'}
                    </td>
                    <td className="p-2.5 font-mono text-slate-600">{r.latencyMs} ms</td>
                    <td className="p-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          r.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="p-2.5">
                      {r.safetyGuardTriggered ? (
                        <span className="text-amber-600 font-semibold">Yes (Enforced)</span>
                      ) : (
                        <span className="text-slate-400">No</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
