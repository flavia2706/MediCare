import {
  AlertTriangle,
  GitBranch,
  Clock,
  Tablet,
  CheckCircle2,
  Copy,
  ArrowRight,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import { ScreenHeader, StatusBadge, ConnectivityIndicator, InfoRow } from '@/components/ui';
import { CONFLICT_OPS, DEMO_PATIENT } from '@/data/demoData';

interface ConflictScreenProps {
  onContinue: () => void;
}

export default function ConflictScreen({ onContinue }: ConflictScreenProps) {
  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
      <ScreenHeader title="Synchronization Check" subtitle="Conflict detection and duplicate prevention">
        <ConnectivityIndicator status="offline" />
      </ScreenHeader>

      {/* Conflict detection */}
      <div className="rounded-2xl p-5 mb-6 bg-amber-50 border-2 border-amber-200">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
            <GitBranch className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-amber-900">Potential record conflict detected</h3>
            <p className="text-sm text-amber-700 mt-1">
              Two operations affect the same patient record while offline.
              The system will not silently overwrite either change.
            </p>
          </div>
        </div>
      </div>

      {/* Operations comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {CONFLICT_OPS.map((op, i) => (
          <div key={i} className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <StatusBadge variant={i === 0 ? 'blue' : 'teal'} icon={<Layers className="w-3.5 h-3.5" />}>
                {op.label}
              </StatusBadge>
              <span className="text-xs font-mono text-slate-400">{op.id}</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 mb-3">{op.type}</p>
            <div className="space-y-1">
              <InfoRow label="Timestamp" value={op.timestamp} />
              <InfoRow label="Device" value={op.device} mono />
              <InfoRow label="Change" value={op.detail} />
            </div>
          </div>
        ))}
      </div>

      {/* Record context */}
      <div className="card p-5 mb-6">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-3">
          Affected Record
        </h3>
        <div className="space-y-1">
          <InfoRow label="Patient ID" value={DEMO_PATIENT.id} mono />
          <InfoRow label="Patient name" value={DEMO_PATIENT.name} />
          <InfoRow label="Current record version" value="v4 (pending sync)" />
          <InfoRow label="Conflicting operations" value="2" />
        </div>
      </div>

      {/* Resolution options */}
      <div className="card p-5 mb-6">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4">
          Resolution Options
        </h3>
        <div className="space-y-3">
          <button className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 border-slate-200 hover:border-brand-300 hover:bg-brand-50/30 transition-all text-left">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Keep Newer Valid Version</p>
              <p className="text-xs text-slate-500 mt-0.5">Retain Operation B (10:57 AM) as the latest update</p>
            </div>
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 border-slate-200 hover:border-amber-300 hover:bg-amber-50/30 transition-all text-left">
            <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Send for Staff Review</p>
              <p className="text-xs text-slate-500 mt-0.5">Flag both operations for manual review by authorized staff</p>
            </div>
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 border-slate-200 hover:border-slate-300 transition-all text-left">
            <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center">
              <GitBranch className="w-5 h-5 text-slate-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Resolve Conflict Manually</p>
              <p className="text-xs text-slate-500 mt-0.5">Open detailed comparison view to merge changes</p>
            </div>
          </button>
        </div>
      </div>

      {/* Idempotency demo */}
      <div className="rounded-2xl p-5 mb-6 bg-slate-900 text-white">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center flex-shrink-0">
            <Copy className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wide mb-1">
              Duplicate Operation Detected
            </h3>
            <p className="text-sm text-slate-300">
              The same operation (OP-2026-0911-0042) was submitted twice.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-teal-500/20 text-teal-300 text-xs font-semibold border border-teal-500/30">
                No duplicate update applied
              </span>
              <span className="text-xs text-slate-400">— Idempotency enforced by operation ID</span>
            </div>
          </div>
        </div>
      </div>

      <button onClick={onContinue} className="btn-primary w-full py-3">
        Continue to Sync
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
