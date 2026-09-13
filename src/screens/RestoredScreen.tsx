import { useState, useEffect } from 'react';
import {
  Wifi,
  CheckCircle2,
  Clock,
  Loader2,
  Upload,
  GitBranch,
  AlertCircle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { ScreenHeader, StatusBadge, ConnectivityIndicator, FlowStep, FlowConnector } from '@/components/ui';
import { PENDING_OPS } from '@/data/demoData';

interface RestoredScreenProps {
  onContinue: () => void;
}

export default function RestoredScreen({ onContinue }: RestoredScreenProps) {
  const [step, setStep] = useState(0);
  const steps = ['pending', 'uploading', 'conflict-check', 'synced'];

  useEffect(() => {
    if (step < 3) {
      const t = setTimeout(() => setStep(step + 1), 1000);
      return () => clearTimeout(t);
    }
  }, [step]);

  return (
    <div className="animate-fade-in max-w-3xl mx-auto">
      <ScreenHeader title="Connection Restored" subtitle="Synchronizing pending operations">
        <ConnectivityIndicator status="online" />
      </ScreenHeader>

      {/* Restored banner */}
      <div className="rounded-2xl p-5 mb-6 bg-emerald-50 border-2 border-emerald-200 animate-fade-in">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
            <Wifi className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-emerald-900">Connection restored</h3>
            <p className="text-sm text-emerald-700 mt-0.5">
              Internet connection is back. Syncing 2 pending operations...
            </p>
          </div>
        </div>
      </div>

      {/* Sync flow */}
      <div className="card p-6 mb-4">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-5">
          Synchronization Progress
        </h3>

        <div className="flex flex-col items-center">
          <FlowStep
            label="Pending Sync"
            icon={<Clock className="w-4 h-4" />}
            done={step >= 1}
            active={step === 0}
          />
          <FlowConnector active={step >= 1} />
          <FlowStep
            label="Uploading"
            icon={<Upload className="w-4 h-4" />}
            done={step >= 2}
            active={step === 1}
          />
          <FlowConnector active={step >= 2} />
          <FlowStep
            label="Conflict Check"
            icon={<GitBranch className="w-4 h-4" />}
            done={step >= 3}
            active={step === 2}
          />
          <FlowConnector active={step >= 3} />
          <FlowStep
            label="Synced"
            icon={<CheckCircle2 className="w-4 h-4" />}
            done={step >= 3}
            active={step === 3}
          />
        </div>
      </div>

      {/* Operations */}
      <div className="card p-5 mb-4">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4">
          Pending Operations: 2
        </h3>
        <div className="space-y-3">
          {PENDING_OPS.map((op, i) => (
            <div key={op.id} className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center border border-slate-200">
                  {step >= 3 ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : step > i ? (
                    <Loader2 className="w-4 h-4 text-brand-500 animate-spin" />
                  ) : (
                    <Clock className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{op.type}</p>
                  <p className="text-xs font-mono text-slate-400">{op.id}</p>
                </div>
              </div>
              <StatusBadge variant={step >= 3 ? 'green' : step > i ? 'blue' : 'amber'}>
                {step >= 3 ? 'Synced' : step > i ? 'Uploading' : 'Pending'}
              </StatusBadge>
            </div>
          ))}
        </div>
      </div>

      {/* Result */}
      {step >= 3 && (
        <div className="space-y-4 animate-scale-in">
          <div className="rounded-2xl p-5 bg-emerald-50 border border-emerald-200">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              <div>
                <p className="text-base font-bold text-emerald-900">2 operations synchronized successfully</p>
                <p className="text-sm text-emerald-600 mt-0.5">No conflicts detected during sync</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl p-5 bg-amber-50 border border-amber-200">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-6 h-6 text-amber-600" />
              <div>
                <p className="text-base font-bold text-amber-900">1 operation requires staff review</p>
                <p className="text-sm text-amber-700 mt-0.5">
                  Conflict between OP-0042 and OP-0043 flagged for manual resolution
                </p>
              </div>
            </div>
          </div>

          <button onClick={onContinue} className="btn-primary w-full py-3">
            View Audit Trail
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {step < 3 && (
        <div className="flex items-center justify-center gap-2 text-sm text-slate-400">
          <RefreshCw className="w-4 h-4 animate-spin" />
          Synchronizing...
        </div>
      )}
    </div>
  );
}
