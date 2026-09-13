import { ShieldCheck, Clock, User, Tablet, Hash, CheckCircle2, AlertCircle, FileText, Loader2 } from 'lucide-react';
import { ScreenHeader, StatusBadge, ConnectivityIndicator } from '@/components/ui';
import { useFirestoreQuery } from '@/lib/hooks/useFirestoreQuery';
import { getAllAudit } from '@/data/patientStore';
import type { AuditEntry } from '@/types';

interface AuditScreenProps {
  onContinue: () => void;
  connectivity: 'online' | 'offline';
}

export default function AuditScreen({ onContinue, connectivity }: AuditScreenProps) {
  const { data: auditData, loading } = useFirestoreQuery<AuditEntry[]>(
    () => getAllAudit(),
    [],
  );
  const auditEntries = auditData ?? [];

  const statusVariant = (status: string) => {
    switch (status) {
      case 'Synced': return 'green';
      case 'Completed': return 'teal';
      case 'Reviewed': return 'blue';
      case 'Pending': return 'amber';
      default: return 'gray';
    }
  };

  const syncedCount = auditEntries.filter((a) => a.status === 'Synced').length;
  const reviewCount = auditEntries.filter((a) => a.status === 'Reviewed' || a.status === 'Pending').length;
  const completedCount = auditEntries.filter((a) => a.status === 'Completed').length;

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Audit Trail" subtitle="Traceable. Accountable. Auditable.">
        <ConnectivityIndicator status={connectivity} />
      </ScreenHeader>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total Operations', value: String(auditEntries.length), icon: FileText, color: 'text-brand-600', bg: 'bg-brand-50' },
          { label: 'Synced', value: String(syncedCount), icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Requires Review', value: String(reviewCount), icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Completed', value: String(completedCount), icon: ShieldCheck, color: 'text-teal-600', bg: 'bg-teal-50' },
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

      {/* Audit table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-slate-400" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Operation Log</h3>
          </div>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
        </div>

        {loading ? (
          <div className="p-8 flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
            <span className="text-sm">Loading audit logs...</span>
          </div>
        ) : auditEntries.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <p className="text-sm">No audit logs recorded yet.</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    <th className="text-left px-5 py-3">Time</th>
                    <th className="text-left px-5 py-3">Staff / Device</th>
                    <th className="text-left px-5 py-3">Operation</th>
                    <th className="text-left px-5 py-3">Patient</th>
                    <th className="text-left px-5 py-3">Op ID</th>
                    <th className="text-left px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditEntries.map((entry, i) => (
                    <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-sm font-mono text-slate-700">{entry.time}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-sm text-slate-700">{entry.staff}</span>
                          <Tablet className="w-3.5 h-3.5 text-slate-300 ml-1" />
                          <span className="text-xs font-mono text-slate-400">{entry.device}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm font-medium text-slate-900">{entry.operation}</span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-xs font-mono text-slate-500">{entry.patientId}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <Hash className="w-3 h-3 text-slate-300" />
                          <span className="text-xs font-mono text-slate-500">{entry.operationId}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge variant={statusVariant(entry.status) as 'green' | 'teal' | 'blue' | 'amber' | 'gray'}>
                          {entry.status}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {auditEntries.map((entry, i) => (
                <div key={i} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-slate-900">{entry.operation}</span>
                    <StatusBadge variant={statusVariant(entry.status) as 'green' | 'teal' | 'blue' | 'amber' | 'gray'}>
                      {entry.status}
                    </StatusBadge>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {entry.time}</span>
                    <span className="flex items-center gap-1"><User className="w-3 h-3" /> {entry.staff}</span>
                    <span className="flex items-center gap-1"><Tablet className="w-3 h-3" /> {entry.device}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono text-slate-400 mt-1">
                    <span>{entry.patientId}</span>
                    <span>{entry.operationId}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="mt-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-400 max-w-lg">
          <ShieldCheck className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <span>
            Every operation is logged with who performed it, what happened, when it happened,
            and its synchronization status. This ensures full accountability.
          </span>
        </div>
        <button onClick={onContinue} className="btn-primary">
          Continue
        </button>
      </div>
    </div>
  );
}
