import {
  Save,
  Clock,
  Tablet,
  Hash,
  ArrowRight,
  CheckCircle2,
  FileEdit,
  WifiOff,
} from 'lucide-react';
import { ScreenHeader, StatusBadge, ConnectivityIndicator, InfoRow } from '@/components/ui';
import { DEMO_PATIENT } from '@/data/demoData';

interface OfflineUpdateScreenProps {
  onContinue: () => void;
}

export default function OfflineUpdateScreen({ onContinue }: OfflineUpdateScreenProps) {
  return (
    <div className="animate-fade-in max-w-3xl mx-auto">
      <ScreenHeader title="Offline Record Update" subtitle="Changes saved to local database">
        <ConnectivityIndicator status="offline" />
      </ScreenHeader>

      {/* Patient context */}
      <div className="card p-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
            <FileEdit className="w-5 h-5 text-brand-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{DEMO_PATIENT.name}</p>
            <p className="text-xs font-mono text-slate-500">{DEMO_PATIENT.id}</p>
          </div>
        </div>
      </div>

      {/* Change visualization */}
      <div className="card p-6 mb-4">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4">
          Symptom Update
        </h3>
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Previous</p>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-sm font-medium">
                Cough
              </span>
            </div>
          </div>
          <div className="flex items-center justify-center">
            <div className="w-px h-6 bg-slate-300" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Updated</p>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 text-sm font-semibold border border-brand-200">
                Cough
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 text-sm font-semibold border border-brand-200">
                + Fever
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Saved locally */}
      <div className="rounded-2xl p-5 mb-4 bg-emerald-50 border border-emerald-200 animate-fade-in">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
            <Save className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-emerald-800">Saved locally</p>
            <p className="text-xs text-emerald-600 mt-0.5">
              Change stored in local PHC database. Will sync when connection is restored.
            </p>
          </div>
        </div>
      </div>

      {/* Sync Status */}
      <div className="card p-6 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Sync Status</h3>
          <StatusBadge variant="amber" icon={<Clock className="w-3.5 h-3.5" />}>
            Pending Sync
          </StatusBadge>
        </div>

        <div className="space-y-1">
          <InfoRow label="Operation ID" value="OP-2026-0911-0042" mono />
          <InfoRow label="Timestamp" value="10:56 AM" />
          <InfoRow label="Device" value="PHC-TAB-02" mono />
          <InfoRow label="Patient ID" value={DEMO_PATIENT.id} mono />
          <InfoRow label="Operation type" value="Symptom update" />
          <InfoRow label="Record version" value="v3 → v4 (pending)" />
        </div>

        <div className="mt-4 flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50">
          <WifiOff className="w-4 h-4 text-slate-400" />
          <p className="text-xs text-slate-500">
            This operation is queued locally. No data has been lost — it will be uploaded
            when the connection is restored.
          </p>
        </div>
      </div>

      <button onClick={onContinue} className="btn-primary w-full py-3">
        Continue to Next Operation
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
