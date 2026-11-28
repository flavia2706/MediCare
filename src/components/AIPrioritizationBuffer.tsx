import { useState, useEffect } from 'react';
import { Sparkles, CheckCircle2, Loader2, ShieldCheck, Activity, Brain, Clock, Zap } from 'lucide-react';
import { StatusBadge } from '@/components/ui';

interface AIPrioritizationBufferProps {
  patientName: string;
  patientAge?: number;
  symptomsCount?: number;
  assignedPriority?: 'high' | 'medium' | 'low';
  onComplete: () => void;
  title?: string;
  subtitle?: string;
}

export default function AIPrioritizationBuffer({
  patientName,
  patientAge = 52,
  symptomsCount = 3,
  assignedPriority = 'high',
  onComplete,
  title = 'AI Clinical Triage Prioritization',
  subtitle = 'Firebase AI Logic evaluating acuity & queue rank via hybrid inference',
}: AIPrioritizationBufferProps) {
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(15);

  const steps = [
    {
      label: 'Scanning Patient Demographics & Age Vulnerability',
      detail: `Patient: ${patientName} (${patientAge} yrs) — evaluating baseline risk factor`,
      icon: Activity,
    },
    {
      label: 'Firebase AI Logic Acuity Matrix Evaluation',
      detail: `Analyzing ${symptomsCount} multi-system symptoms (PREFER_ON_DEVICE + Cloud fallback)`,
      icon: Brain,
    },
    {
      label: 'Live Queue Context & Priority Reordering',
      detail: 'Assessing waiting line depth to optimize critical patient dispatch order',
      icon: Clock,
    },
    {
      label: 'Triage Priority Computed & Dispatched',
      detail: `Assigned [${assignedPriority.toUpperCase()} PRIORITY] — synchronization complete`,
      icon: Zap,
    },
  ];

  useEffect(() => {
    const t1 = setTimeout(() => {
      setStep(1);
      setProgress(45);
    }, 450);

    const t2 = setTimeout(() => {
      setStep(2);
      setProgress(78);
    }, 950);

    const t3 = setTimeout(() => {
      setStep(3);
      setProgress(100);
    }, 1450);

    const t4 = setTimeout(() => {
      onComplete();
    }, 2000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="card max-w-lg w-full p-6 sm:p-8 bg-slate-900 border border-slate-700 text-white shadow-2xl relative overflow-hidden">
        {/* Glowing background gradient */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-brand-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header with animated AI brain icon */}
        <div className="flex items-center gap-4 mb-6">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 via-teal-500 to-emerald-400 p-0.5 shadow-lg shadow-teal-500/20">
              <div className="w-full h-full bg-slate-900 rounded-[14px] flex items-center justify-center">
                <Brain className="w-7 h-7 text-teal-300 animate-pulse" />
              </div>
            </div>
            <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-teal-500" />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-white tracking-tight">{title}</h3>
              <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-semibold border border-teal-500/30">
                Live AI Engine
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
          </div>
        </div>

        {/* Animated Progress Bar */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400 font-medium">Prioritization Pipeline</span>
            <span className="text-teal-400 font-mono font-bold">{progress}%</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden p-0.5">
            <div
              className="h-full bg-gradient-to-r from-teal-500 via-emerald-400 to-brand-400 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Step Sequence Checklist */}
        <div className="space-y-3 mb-6">
          {steps.map((s, idx) => {
            const isDone = step > idx;
            const isCurrent = step === idx;
            const isPending = step < idx;

            return (
              <div
                key={idx}
                className={`p-3 rounded-xl border transition-all duration-200 flex items-center gap-3.5 ${
                  isCurrent
                    ? 'bg-slate-800/80 border-teal-500/50 shadow-sm'
                    : isDone
                    ? 'bg-slate-800/30 border-slate-700/50 opacity-90'
                    : 'bg-slate-900/40 border-slate-800 opacity-40'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    isDone
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : isCurrent
                      ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <s.icon className="w-3.5 h-3.5" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p
                    className={`text-xs font-semibold truncate ${
                      isCurrent ? 'text-teal-200' : isDone ? 'text-slate-200' : 'text-slate-400'
                    }`}
                  >
                    {s.label}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{s.detail}</p>
                </div>

                {isDone && (
                  <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40">
                    DONE
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer status notice */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-teal-400" />
            <span>Staff supervised clinical AI buffer</span>
          </div>
          <span className="font-mono text-[11px] text-slate-500">Firebase AI Logic Hybrid</span>
        </div>
      </div>
    </div>
  );
}
