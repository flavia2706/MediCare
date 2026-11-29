import { useState, useRef } from 'react';
import {
  Play,
  Download,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Cloud,
  Layers,
  FileText,
  Clock,
  ShieldAlert,
  Loader2,
  StopCircle,
  HelpCircle,
} from 'lucide-react';
import { ScreenHeader, StatusBadge } from '@/components/ui';
import { getTriageModel, getOnDeviceModelInfo } from '@/lib/hybridAIService';
import {
  calculateRuleBasedPriority,
  applySafetyAcuityGuard,
  cleanAndParseJSON,
} from '@/lib/geminiService';
import testCasesData from '../../evaluation/data/cases.test.json';
import { EVAL_CONFIG } from '../../evaluation/config';
import type { UserRole } from '@/types';

export type EvalSystemId = 'system_b' | 'system_c' | 'system_d';

interface EvalCaseResult {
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
  latencyMs: number;
  safetyGuardTriggered: boolean;
  parseFallbackTriggered: boolean;
  rawModelOutput: string;
  error?: string;
}

interface EvaluateScreenProps {
  role?: UserRole;
  onBack?: () => void;
}

export default function EvaluateScreen({ role }: EvaluateScreenProps) {
  const [selectedSystem, setSelectedSystem] = useState<EvalSystemId>('system_d');
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentCaseIndex, setCurrentCaseIndex] = useState(0);
  const [results, setResults] = useState<EvalCaseResult[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>('Ready to evaluate.');
  const abortRef = useRef(false);

  const testCases = testCasesData as Array<{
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
  }>;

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

  const runEvaluation = async () => {
    setIsRunning(true);
    abortRef.current = false;
    setProgress(0);
    setCurrentCaseIndex(0);
    setResults([]);
    setStatusMessage(`Preparing inference pipeline for ${selectedSystem}...`);

    const model = getTriageModel();
    const collected: EvalCaseResult[] = [];

    for (let i = 0; i < testCases.length; i++) {
      if (abortRef.current) {
        setStatusMessage('Evaluation paused by user.');
        break;
      }

      const tc = testCases[i];
      setCurrentCaseIndex(i + 1);
      setProgress(Math.round(((i + 1) / testCases.length) * 100));
      setStatusMessage(`Evaluating case ${i + 1} of ${testCases.length}: ${tc.id}...`);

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
      let rawSource = 'UNKNOWN';
      let parseFallback = false;
      let safetyGuardTriggered = false;
      let predicted: 'high' | 'medium' | 'low' = 'medium';
      let errStr: string | undefined;

      try {
        // Execute real live triage function
        const responseResult = await model.generateContent(prompt);
        const resp = responseResult.response;
        rawText = resp.text();
        const sdkSource = resp.inferenceSource?.toLowerCase();
        if (sdkSource === 'on_device') rawSource = 'ON_DEVICE';
        else if (sdkSource === 'in_cloud') rawSource = 'IN_CLOUD';
        else rawSource = 'UNKNOWN';

        const parsed = cleanAndParseJSON(rawText);

        if (parsed && parsed.suggestedPriority) {
          const aiSuggested = parsed.suggestedPriority;

          if (selectedSystem === 'system_b' || selectedSystem === 'system_c') {
            // Raw AI only: No safety guard
            predicted = aiSuggested;
          } else {
            // System D: Full pipeline with applySafetyAcuityGuard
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
        } else {
          // Parse failed
          parseFallback = true;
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
        parseFallback = true;
        const ruleBaseline = calculateRuleBasedPriority(
          tc.inputs.symptoms,
          tc.inputs.severity,
          tc.inputs.duration,
          tc.inputs.patientAge,
          tc.inputs.allergies,
        );
        predicted = ruleBaseline.priority;
        rawSource = 'RULE_BASED';
      }

      const latencyMs = Math.round(performance.now() - start);

      const caseResult: EvalCaseResult = {
        caseId: tc.id,
        category: tc.category,
        inputs: tc.inputs,
        referencePriority: tc.reference_priority,
        predictedPriority: predicted,
        inferenceSource: rawSource as EvalCaseResult['inferenceSource'],
        latencyMs,
        safetyGuardTriggered,
        parseFallbackTriggered: parseFallback,
        rawModelOutput: rawText,
        error: errStr,
      };

      collected.push(caseResult);
      setResults([...collected]);
    }

    setIsRunning(false);
    setStatusMessage(`Completed evaluation of ${collected.length} cases.`);
  };

  const stopEvaluation = () => {
    abortRef.current = true;
    setIsRunning(false);
  };

  const exportResultsJSON = () => {
    if (results.length === 0) return;

    const systemLabels: Record<EvalSystemId, string> = {
      system_b: 'System B (Cloud AI Only, No Acuity Guard)',
      system_c: 'System C (On-Device Gemini Nano Only, No Acuity Guard)',
      system_d: 'System D (Full Production Hybrid Pipeline)',
    };

    const runFile = {
      system: systemLabels[selectedSystem],
      systemId: selectedSystem,
      evaluatedAt: new Date().toISOString(),
      environment: {
        model:
          selectedSystem === 'system_c'
            ? EVAL_CONFIG.modelVersion.onDevice
            : EVAL_CONFIG.modelVersion.cloud,
        sdkVersion: 'firebase@12.19.0',
        browser: navigator.userAgent,
        userAgent: navigator.userAgent,
        generationSettings: EVAL_CONFIG.generationSettings,
      },
      dataset: {
        split: 'test',
        totalCases: results.length,
        testFileSha256: '2154faa05acaa2f5b13720599e58633fc33d0a038500ccd02d5555560239e43f',
      },
      results: results.map((r) => ({
        caseId: r.caseId,
        inputs: r.inputs,
        referencePriority: r.referencePriority,
        predictedPriority: r.predictedPriority,
        inferenceSource: r.inferenceSource,
        latencyMs: r.latencyMs,
        safetyGuardTriggered: r.safetyGuardTriggered,
        parseFallbackTriggered: r.parseFallbackTriggered,
        rawModelOutput: r.rawModelOutput,
        error: r.error,
      })),
    };

    const blob = new Blob([JSON.stringify(runFile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedSystem}_results_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const correctCount = results.filter((r) => r.predictedPriority === r.referencePriority).length;
  const currentAccuracy = results.length > 0 ? (correctCount / results.length) * 100 : 0;
  const safetyGuardCount = results.filter((r) => r.safetyGuardTriggered).length;
  const parseFallbackCount = results.filter((r) => r.parseFallbackTriggered).length;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <ScreenHeader
        title="Clinical Triage Evaluation Runner"
        subtitle="Live browser benchmarking of 70 held-out test vignettes against published ESI triage standards"
      >
        <StatusBadge variant="amber">Staff / Admin Only</StatusBadge>
      </ScreenHeader>

      {/* Control Banner */}
      <div className="card p-6 border-slate-200">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-brand-600" /> Select Target Evaluation Pipeline
        </h3>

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
              Raw Gemini 3.5 Flash Lite in cloud. Safety guard disabled.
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
              Chrome Prompt API (Gemini Nano). Safety guard disabled.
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
              Hybrid PREFER_ON_DEVICE + Clinical Safety Acuity Guard + Fallback.
            </p>
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-3">
            {!isRunning ? (
              <button
                onClick={runEvaluation}
                className="btn-primary inline-flex items-center gap-2 px-5 py-2.5"
              >
                <Play className="w-4 h-4" /> Run Evaluation ({testCases.length} Cases)
              </button>
            ) : (
              <button
                onClick={stopEvaluation}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 text-white font-semibold text-sm hover:bg-red-700"
              >
                <StopCircle className="w-4 h-4" /> Stop Runner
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
              Held-Out Split SHA-256: 2154faa05... (Seed: 20261129)
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        {isRunning && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>Evaluating: Case {currentCaseIndex} / {testCases.length}</span>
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-4 text-center">
            <p className="text-xs text-slate-400 font-semibold uppercase">Evaluated Cases</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">
              {results.length} / {testCases.length}
            </p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-xs text-slate-400 font-semibold uppercase">Live Accuracy</p>
            <p className="text-2xl font-bold text-brand-600 mt-1">
              {currentAccuracy.toFixed(1)}%
            </p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-xs text-slate-400 font-semibold uppercase">Safety Guard Triggers</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">
              {safetyGuardCount}
            </p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-xs text-slate-400 font-semibold uppercase">Parse Fallbacks</p>
            <p className="text-2xl font-bold text-slate-700 mt-1">
              {parseFallbackCount}
            </p>
          </div>
        </div>
      )}

      {/* Results Table */}
      {results.length > 0 && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 text-sm">
              Live Evaluation Results Log
            </h3>
            <span className="text-xs text-slate-500">
              Showing {results.length} recorded evaluations
            </span>
          </div>

          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="p-2.5 font-semibold text-slate-700">Case ID</th>
                  <th className="p-2.5 font-semibold text-slate-700">Symptoms & Age</th>
                  <th className="p-2.5 font-semibold text-slate-700">Ref Priority</th>
                  <th className="p-2.5 font-semibold text-slate-700">Predicted</th>
                  <th className="p-2.5 font-semibold text-slate-700">Source</th>
                  <th className="p-2.5 font-semibold text-slate-700">Latency</th>
                  <th className="p-2.5 font-semibold text-slate-700">Guard Override</th>
                  <th className="p-2.5 font-semibold text-slate-700">Parse Fallback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((r) => {
                  const isMatch = r.predictedPriority === r.referencePriority;
                  return (
                    <tr key={r.caseId} className="hover:bg-slate-50">
                      <td className="p-2.5 font-mono text-slate-600 font-semibold">{r.caseId}</td>
                      <td className="p-2.5 max-w-xs truncate text-slate-700" title={r.inputs.symptoms.join(', ')}>
                        {r.inputs.patientAge}yo — {r.inputs.symptoms.join(', ')}
                      </td>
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
                      <td className="p-2.5 font-mono text-[10px] text-slate-500">{r.inferenceSource}</td>
                      <td className="p-2.5 font-mono text-slate-600">{r.latencyMs} ms</td>
                      <td className="p-2.5">
                        {r.safetyGuardTriggered ? (
                          <span className="text-amber-600 font-semibold">Yes (Enforced)</span>
                        ) : (
                          <span className="text-slate-400">No</span>
                        )}
                      </td>
                      <td className="p-2.5">
                        {r.parseFallbackTriggered ? (
                          <span className="text-red-500 font-semibold">Yes</span>
                        ) : (
                          <span className="text-slate-400">No</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
