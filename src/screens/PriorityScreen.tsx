import { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  User,
  ArrowRight,
  ShieldAlert,
  X,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Shield,
  Activity,
  RefreshCw,
} from 'lucide-react';
import { ScreenHeader, StatusBadge } from '@/components/ui';
import InferenceSourceBadge from '@/components/InferenceSourceBadge';
import { addQueueEntry, getQueueEntryForPatient, updateQueueStatus, getAllQueueEntries } from '@/data/patientStore';
import { requestPriorityAssessment } from '@/lib/geminiService';
import type { PriorityAssessment } from '@/lib/repositories/priorityRepository';
import type { SymptomData } from '@/screens/SymptomScreen';
import type { UserRole, Patient } from '@/types';

interface PriorityScreenProps {
  onReview: () => void;
  onAddToQueue: () => void;
  role?: UserRole;
  patient?: Patient | null;
  staffId?: string;
  staffName?: string;
  symptomData?: SymptomData | null;
}

export default function PriorityScreen({
  onAddToQueue,
  patient,
  staffId,
  symptomData,
}: PriorityScreenProps) {
  const [loading, setLoading] = useState(true);
  const [assessment, setAssessment] = useState<PriorityAssessment | null>(null);
  const [showFactors, setShowFactors] = useState(true);
  const [overrideMode, setOverrideMode] = useState(false);
  const [overridePriority, setOverridePriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [overrideReason, setOverrideReason] = useState('');
  const [overridden, setOverridden] = useState(false);
  const [addedToQueue, setAddedToQueue] = useState(false);

  const fetchAssessment = async () => {
    setLoading(true);
    try {
      const allQueue = await getAllQueueEntries().catch(() => []);
      const waiting = allQueue
        .filter((q) => q.status === 'waiting' && q.patientId !== patient?.id)
        .map((q) => ({
          patientId: q.patientId,
          patientName: q.patientName,
          priority: q.priority,
          arrivalTime: q.arrivalTime,
        }));

      const result = await requestPriorityAssessment({
        patientId: patient?.id || 'URHC-PAT-DEMO',
        patientAge: patient?.age || 52,
        patientName: patient?.name,
        symptoms: symptomData?.symptoms && symptomData.symptoms.length > 0
          ? symptomData.symptoms
          : ['Fever', 'Cough', 'Weakness'],
        duration: symptomData?.duration || '2 days',
        severity: symptomData?.severity || 'high',
        allergies: patient?.allergies,
        recordedBy: staffId || 'PHC-STAFF',
        waitingQueue: waiting,
      });
      setAssessment(result);
      setOverridePriority(result.suggestedPriority);
    } catch (err) {
      console.error('Error fetching priority assessment:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssessment();
  }, [patient?.id, symptomData]);

  const activePriority = overridden
    ? overridePriority
    : assessment?.suggestedPriority || 'medium';

  const isGeminiModel = assessment?.modelVersion.includes('gemini');

  return (
    <div className="animate-fade-in max-w-3xl mx-auto">
      <ScreenHeader
        title="Clinical Triage Priority Assessment"
        subtitle="AI Clinical Decision Support — Explainable & Staff Supervised"
      >
        <button
          onClick={fetchAssessment}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Re-analyze
        </button>
      </ScreenHeader>

      {/* Regulatory & Safety Notice */}
      <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-amber-900 text-xs">
        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Investigational Decision Support:</span> MediGuide Triage Priority is an experimental clinical decision-support tool. <strong>It is NOT a certified medical device and has NOT been clinically validated.</strong> Triage priority suggestions must never override clinical assessment by licensed medical staff.
        </div>
      </div>

      {/* Loading Banner */}
      {loading && (
        <div className="card p-8 mb-4 border-2 border-brand-200 bg-brand-50/50 text-center animate-pulse">
          <div className="w-12 h-12 rounded-2xl bg-brand-600 text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-brand-500/20">
            <Sparkles className="w-6 h-6 animate-spin" />
          </div>
          <h3 className="text-base font-bold text-brand-950 mb-1">
            Firebase AI Logic Clinical Evaluation in Progress...
          </h3>
          <p className="text-xs text-brand-700">
            Checking on-device Gemini Nano model with automatic cloud fallback (gemini-3.5-flash-lite).
          </p>
        </div>
      )}

      {/* Result Card */}
      {!loading && (
        <div
          className={`card p-6 mb-4 border-2 transition-all ${
            overridden
              ? 'border-amber-300 bg-amber-50/30'
              : activePriority === 'high'
              ? 'border-red-300 bg-red-50/20'
              : activePriority === 'medium'
              ? 'border-amber-300 bg-amber-50/20'
              : 'border-emerald-300 bg-emerald-50/20'
          }`}
        >
          <div className="flex items-start gap-4">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-sm ${
                overridden
                  ? 'bg-amber-100 text-amber-700'
                  : activePriority === 'high'
                  ? 'bg-red-100 text-red-600'
                  : activePriority === 'medium'
                  ? 'bg-amber-100 text-amber-600'
                  : 'bg-emerald-100 text-emerald-600'
              }`}
            >
              {overridden ? (
                <ShieldAlert className="w-8 h-8" />
              ) : activePriority === 'high' ? (
                <AlertTriangle className="w-8 h-8" />
              ) : (
                <Activity className="w-8 h-8" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <StatusBadge
                  variant={
                    overridden
                      ? 'amber'
                      : activePriority === 'high'
                      ? 'red'
                      : activePriority === 'medium'
                      ? 'amber'
                      : 'green'
                  }
                >
                  {overridden
                    ? `OVERRIDDEN (${activePriority.toUpperCase()})`
                    : `${activePriority.toUpperCase()} PRIORITY`}
                </StatusBadge>

                <InferenceSourceBadge
                  source={assessment?.inferenceSource ?? (isGeminiModel ? 'IN_CLOUD' : 'RULE_BASED')}
                />

                {assessment && (
                  <span className="text-xs text-slate-500 font-medium">
                    {Math.round(assessment.confidence * 100)}% Confidence
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold text-slate-900 leading-tight">
                {overridden
                  ? `Priority Overridden to ${activePriority.toUpperCase()}`
                  : `${activePriority.toUpperCase()} PRIORITY — CLINICAL TRIAGE`}
              </h2>

              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                {overridden
                  ? `Staff Override: ${overrideReason || 'Overridden based on clinical judgment'}`
                  : assessment?.reasoningSummary ||
                    'Patient exhibits symptoms requiring prompt medical consultation.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Risk Factors & Why This Priority */}
      {!loading && (
        <div className="card p-5 mb-4">
          <button
            onClick={() => setShowFactors(!showFactors)}
            className="flex items-center justify-between w-full mb-3"
          >
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
              <Info className="w-4 h-4 text-brand-500" />
              Identified Risk Factors & Indicators
            </h3>
            {showFactors ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showFactors && (
            <div className="space-y-2 animate-fade-in-fast">
              {assessment?.riskFactors && assessment.riskFactors.length > 0 ? (
                assessment.riskFactors.map((factor, i) => (
                  <div key={i} className="flex items-start gap-3 py-1.5">
                    <div className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5 bg-emerald-100 text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-sm text-slate-700">{factor}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 italic">No acute risk flags identified.</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Input Parameters Summary */}
      {!loading && (
        <div className="card p-5 mb-4 bg-brand-50/30 border-brand-100">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-3">
            Triage Input Parameters
          </h3>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm">
              <p className="text-[11px] text-slate-500 mb-1">Severity</p>
              <p className="text-sm font-bold capitalize text-slate-800">
                {symptomData?.severity || 'High'}
              </p>
            </div>
            <div className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm">
              <p className="text-[11px] text-slate-500 mb-1">Symptoms</p>
              <p className="text-sm font-bold text-brand-700">
                {symptomData?.symptoms ? symptomData.symptoms.length : 3} Recorded
              </p>
            </div>
            <div className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm">
              <p className="text-[11px] text-slate-500 mb-1">Duration</p>
              <p className="text-sm font-bold text-amber-700">
                {symptomData?.duration || '2 days'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Clinical responsibility alert */}
      <div className="rounded-xl p-4 mb-4 bg-slate-900 text-white flex items-center gap-3 shadow-sm">
        <ShieldAlert className="w-5 h-5 text-teal-400 flex-shrink-0" />
        <p className="text-xs sm:text-sm font-medium leading-relaxed">
          AI triage is clinical decision support. Final medical decisions and prioritization remain
          with licensed healthcare personnel.
        </p>
      </div>

      {/* Override panel */}
      {overrideMode && !overridden && (
        <div className="card p-5 mb-4 border-amber-300 bg-amber-50/20 animate-scale-in">
          <h3 className="text-sm font-bold text-amber-900 uppercase tracking-wide mb-2">
            Staff Priority Override
          </h3>
          <p className="text-xs text-slate-600 mb-3">
            Select the new priority level and enter a clinical rationale:
          </p>

          <div className="flex gap-2 mb-3">
            {(['high', 'medium', 'low'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setOverridePriority(p)}
                className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase transition-all ${
                  overridePriority === p
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <textarea
            value={overrideReason}
            onChange={(e) => setOverrideReason(e.target.value)}
            rows={3}
            placeholder="Clinical justification for overriding AI suggested priority (required)..."
            className="input-field resize-none mb-3 text-sm"
          />
          <div className="flex gap-2">
            <button
              onClick={() => {
                setOverridden(true);
                setOverrideMode(false);
              }}
              className="btn-primary bg-amber-600 hover:bg-amber-700 text-sm"
              disabled={!overrideReason.trim()}
            >
              Confirm Override
            </button>
            <button onClick={() => setOverrideMode(false)} className="btn-secondary text-sm">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Added confirmation */}
      {addedToQueue && (
        <div className="card p-4 mb-4 border-emerald-200 bg-emerald-50/50 animate-scale-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <div>
              <p className="text-sm font-bold text-emerald-800">Patient added to queue</p>
              <p className="text-xs text-emerald-600">
                {patient?.name || 'Patient'} dispatched with priority [
                {activePriority.toUpperCase()}].
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Action buttons */}
      {!loading && !overrideMode && !addedToQueue && (
        <div className="flex gap-3">
          <button
            onClick={async () => {
              if (patient) {
                const existing = await getQueueEntryForPatient(patient.id);
                if (existing) {
                  await updateQueueStatus(patient.id, 'waiting', {
                    priority: activePriority,
                    notes: overridden ? `Override: ${overrideReason}` : assessment?.reasoningSummary,
                  });
                } else {
                  await addQueueEntry({
                    patientId: patient.id,
                    patientName: patient.name,
                    priority: activePriority,
                    status: 'waiting',
                    arrivalTime: new Date().toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    }),
                    notes: overridden ? `Override: ${overrideReason}` : assessment?.reasoningSummary,
                  });
                }
              }
              setAddedToQueue(true);
              setTimeout(() => onAddToQueue(), 1200);
            }}
            className="btn-primary flex-1 py-3 text-sm sm:text-base"
          >
            <User className="w-4 h-4" />
            Dispatch to Waiting Queue ({activePriority.toUpperCase()})
            <ArrowRight className="w-4 h-4" />
          </button>
          {!overridden && (
            <button
              onClick={() => setOverrideMode(true)}
              className="btn-secondary text-sm sm:text-base"
            >
              Override Priority
            </button>
          )}
        </div>
      )}
    </div>
  );
}
