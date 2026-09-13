import { RefreshCw, Clock, CheckCircle2, AlertCircle, ArrowRight, Database, Wifi, WifiOff } from 'lucide-react';
import { ScreenHeader, StatusBadge, ConnectivityIndicator, InfoRow } from '@/components/ui';
import { PENDING_OPS, AUDIT_TRAIL } from '@/data/demoData';

interface SyncScreenProps {
  connectivity: 'online' | 'offline';
  onContinue: () => void;
}

export default function SyncScreen({ connectivity, onContinue }: SyncScreenProps) {
  const pendingCount = connectivity === 'offline' ? PENDING_OPS.length : 0;
  const syncedCount = AUDIT_TRAIL.filter((a) => a.status === 'Synced').length;

  return (
    <div className="animate-fade-in max-w-3xl mx-auto">
      <ScreenHeader title="Synchronization" subtitle="Local-to-cloud sync status">
        <ConnectivityIndicator status={connectivity} />
      </ScreenHeader>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        {[
          { label: 'Pending', value: String(pendingCount), icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Synced Today', value: String(syncedCount), icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Requires Review', value: '1', icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50' },
        ].map((s, i) => (
          <div key={i} className="card p-4">
            <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
              <s.icon className={`w-4 h-4 ${s.color}`} />
            </div>
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      {connectivity === 'offline' ? (
        <div className="rounded-2xl p-5 mb-6 bg-red-50 border-2 border-red-200">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center">
              <WifiOff className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-red-900">Offline — sync paused</h3>
              <p className="text-sm text-red-700 mt-0.5">
                {pendingCount} operations queued locally. Sync will resume automatically when connection is restored.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl p-5 mb-6 bg-emerald-50 border-2 border-emerald-200">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
              <Wifi className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-emerald-900">All synced</h3>
              <p className="text-sm text-emerald-700 mt-0.5">
                No pending operations. Last sync: 10:42 AM
              </p>
            </div>
          </div>
        </div>
      )}

      {pendingCount > 0 && (
        <div className="card p-5 mb-6">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4">
            Pending Operations
          </h3>
          <div className="space-y-3">
            {PENDING_OPS.map((op) => (
              <div key={op.id} className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{op.type}</p>
                    <p className="text-xs font-mono text-slate-400">{op.id}</p>
                  </div>
                </div>
                <StatusBadge variant="amber">Pending</StatusBadge>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card p-5 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Database className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Sync Information</h3>
        </div>
        <div className="space-y-1">
          <InfoRow label="Last successful sync" value="10:42 AM" />
          <InfoRow label="Sync device" value="PHC-TAB-02" mono />
          <InfoRow label="Conflict resolution" value="Manual review required" />
          <InfoRow label="Duplicate prevention" value="Idempotency by operation ID" />
        </div>
      </div>

      {connectivity === 'offline' ? (
        <button onClick={onContinue} className="btn-primary w-full py-3">
          Simulate Connection Restore
          <ArrowRight className="w-4 h-4" />
        </button>
      ) : (
        <div className="flex items-center justify-center gap-2 text-sm text-slate-400">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          System is in sync
        </div>
      )}
    </div>
  );
}
