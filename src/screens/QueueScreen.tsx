import { useState } from 'react';
import {
  Users,
  Clock,
  AlertTriangle,
  ArrowRight,
  User,
  Stethoscope,
  Bed,
  Building2,
  Pill,
  CheckCircle2,
  RefreshCw,
  Filter,
  Loader2,
  Zap,
  Check,
} from 'lucide-react';
import { ScreenHeader, StatusBadge, ConnectivityIndicator } from '@/components/ui';
import { useQueue } from '@/lib/hooks/useQueue';
import { updateQueuePriority, updateQueueStatus, expediteQueueEntry } from '@/lib/repositories';
import type { QueueStatus, PriorityLevel } from '@/types';

interface QueueScreenProps {
  connectivity: 'online' | 'offline';
  onIdentify: () => void;
}

export default function QueueScreen({ connectivity, onIdentify }: QueueScreenProps) {
  const [filter, setFilter] = useState<QueueStatus>('waiting');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const { queue, loading, error, refetch } = useQueue();

  const handlePriorityChange = async (patientId: string, priority: PriorityLevel) => {
    try {
      await updateQueuePriority(patientId, priority);
      setActionMessage(`Updated priority to ${priority.toUpperCase()}`);
      setTimeout(() => setActionMessage(null), 3000);
      refetch();
    } catch (err) {
      console.error('Failed to update priority', err);
    }
  };

  const handleStatusChange = async (patientId: string, status: QueueStatus) => {
    try {
      await updateQueueStatus(patientId, status);
      setActionMessage(`Updated patient status to ${statusLabel(status)}`);
      setTimeout(() => setActionMessage(null), 3000);
      refetch();
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const handleExpedite = async (patientId: string, patientName: string) => {
    try {
      await expediteQueueEntry(patientId, 'Prolonged wait time nurse override');
      setActionMessage(`⚡ Fast-tracked ${patientName} to the top of queue`);
      setTimeout(() => setActionMessage(null), 3500);
      refetch();
    } catch (err) {
      console.error('Failed to expedite patient', err);
    }
  };

  const PRIORITY_ORDER: Record<string, number> = { high: 1, medium: 2, low: 3 };
  const STATUS_ORDER: Record<string, number> = {
    'in-consultation': 1,
    waiting: 2,
    emergency: 3,
    ward: 4,
    department: 5,
    pharmacy: 6,
    discharged: 7,
  };

  const sortedQueue = [...queue].sort((a, b) => {
    const statusA = STATUS_ORDER[a.status] || 99;
    const statusB = STATUS_ORDER[b.status] || 99;
    if (statusA !== statusB) return statusA - statusB;

    if (a.status === 'waiting' && b.status === 'waiting') {
      const pA = PRIORITY_ORDER[a.priority] || 99;
      const pB = PRIORITY_ORDER[b.priority] || 99;
      if (pA !== pB) return pA - pB;
    }
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });

  const filtered = sortedQueue.filter((q) => q.status === filter);

  const stats = {
    waiting: queue.filter((q) => q.status === 'waiting').length,
    consultation: queue.filter((q) => q.status === 'in-consultation').length,
    ward: queue.filter((q) => q.status === 'ward').length,
    department: queue.filter((q) => q.status === 'department').length,
    pharmacy: queue.filter((q) => q.status === 'pharmacy').length,
    emergency: queue.filter((q) => q.status === 'emergency').length,
    discharged: queue.filter((q) => q.status === 'discharged').length,
  };

  const highPriority = queue.filter((q) => q.priority === 'high').length;

  const priorityColor = (p: string) => (p === 'high' ? 'red' : p === 'medium' ? 'amber' : 'gray');
  const statusLabel = (s: QueueStatus) =>
    s === 'waiting' ? 'Waiting' : s === 'in-consultation' ? 'In Consultation' : s === 'ward' ? 'Ward' : s === 'department' ? 'Department' : s === 'pharmacy' ? 'Pharmacy' : s === 'emergency' ? 'Emergency' : 'Discharged';
  const statusColor = (s: QueueStatus): 'gray' | 'blue' | 'teal' | 'amber' | 'red' | 'green' =>
    s === 'waiting' ? 'gray' : s === 'in-consultation' ? 'teal' : s === 'ward' ? 'blue' : s === 'department' ? 'amber' : s === 'pharmacy' ? 'amber' : s === 'emergency' ? 'red' : 'green';

  const filterTabs: { id: QueueStatus; label: string; count: number; icon: typeof Users }[] = [
    { id: 'waiting', label: 'Waiting', count: stats.waiting, icon: Clock },
    { id: 'in-consultation', label: 'In Consultation', count: stats.consultation, icon: Stethoscope },
    { id: 'pharmacy', label: 'Pharmacy', count: stats.pharmacy, icon: Pill },
    { id: 'ward', label: 'Ward', count: stats.ward, icon: Bed },
    { id: 'department', label: 'Department', count: stats.department, icon: Building2 },
    { id: 'emergency', label: 'Emergency', count: stats.emergency, icon: AlertTriangle },
    { id: 'discharged', label: 'Discharged', count: stats.discharged, icon: CheckCircle2 },
  ];

  if (loading) {
    return (
      <div className="animate-fade-in">
        <ScreenHeader title="Patient Queue" subtitle="Loading queue data..." />
        <div className="card p-10 text-center">
          <Loader2 className="w-8 h-8 text-brand-500 mx-auto mb-3 animate-spin" />
          <p className="text-sm text-slate-500">Loading queue...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="animate-fade-in">
        <ScreenHeader title="Patient Queue" subtitle="Error loading queue" />
        <div className="card p-10 text-center">
          <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-3" />
          <p className="text-sm text-red-600">Failed to load queue: {error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Patient Queue" subtitle={`${queue.length} active patients across all stages`}>
        <div className="flex items-center gap-3">
          <ConnectivityIndicator status={connectivity} />
          <span className="text-xs text-emerald-600 font-medium">● Live</span>
        </div>
      </ScreenHeader>

      {actionMessage && (
        <div className="mb-4 p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold flex items-center justify-between animate-fade-in">
          <span>{actionMessage}</span>
          <button onClick={() => setActionMessage(null)} className="text-teal-600 hover:text-teal-900 ml-3">✕</button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Waiting', value: stats.waiting, icon: Users, color: 'text-slate-600', bg: 'bg-slate-50' },
          { label: 'In Consultation', value: stats.consultation, icon: Stethoscope, color: 'text-teal-600', bg: 'bg-teal-50' },
          { label: 'High Priority', value: highPriority, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Discharged', value: stats.discharged, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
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

      {/* Flow diagram */}
      <div className="card p-5 mb-4">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4">Patient Flow</h3>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {['Waiting', 'In Consultation', 'Ward', 'Department', 'Pharmacy', 'Emergency', 'Discharged'].map((step, i, arr) => (
            <div key={step} className="flex items-center gap-2">
              <span className={`px-3 py-1.5 rounded-lg font-semibold ${
                i === 0 ? 'bg-slate-100 text-slate-700' :
                i === 1 ? 'bg-teal-50 text-teal-700' :
                i === 6 ? 'bg-emerald-50 text-emerald-700' :
                'bg-amber-50 text-amber-700'
              }`}>{step}</span>
              {i < arr.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-slate-300" />}
            </div>
          ))}
        </div>
      </div>

      {/* Filter tabs (Categorized, 'All' removed for clean focused view) */}
      <div className="flex gap-1.5 p-1 rounded-xl bg-slate-100 mb-4 overflow-x-auto">
        {filterTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              filter === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
              filter === t.id ? 'bg-teal-50 text-teal-700' : 'bg-slate-200/60 text-slate-600'
            }`}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Queue table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              {statusLabel(filter)} Stage ({filtered.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Staff can update stage, adjust priority, or expedite wait time.</p>
          </div>
          <button onClick={onIdentify} className="btn-ghost text-brand-600">
            Add Patient
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-500">No patients currently in {statusLabel(filter)} stage.</p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    <th className="text-left px-5 py-3">Patient</th>
                    <th className="text-left px-5 py-3">Priority</th>
                    <th className="text-left px-5 py-3">Arrival</th>
                    <th className="text-left px-5 py-3">Status</th>
                    <th className="text-left px-5 py-3">Doctor</th>
                    <th className="text-left px-5 py-3">Dept/Ward</th>
                    <th className="text-right px-5 py-3">Change Stage / Override</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((q) => (
                    <tr key={q.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-900">{q.patientName}</p>
                        <p className="text-xs font-mono text-slate-400">{q.patientId}</p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge variant={priorityColor(q.priority) as 'red' | 'amber' | 'gray'}>{q.priority}</StatusBadge>
                      </td>
                      <td className="px-5 py-4 text-sm font-mono text-slate-500">{q.arrivalTime}</td>
                      <td className="px-5 py-4">
                        <StatusBadge variant={statusColor(q.status)}>{statusLabel(q.status)}</StatusBadge>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-500">{q.assignedDoctor || '—'}</td>
                      <td className="px-5 py-4 text-sm text-slate-500">{q.department || q.ward || '—'}</td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Move Stage Selector */}
                          <select
                            aria-label={`Change stage for ${q.patientName}`}
                            value={q.status}
                            onChange={(e) => handleStatusChange(q.patientId, e.target.value as QueueStatus)}
                            className="text-xs font-medium border border-teal-200 rounded-lg px-2 py-1.5 bg-teal-50/50 text-teal-900 hover:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                          >
                            <option value="waiting">Stage: Waiting</option>
                            <option value="in-consultation">Stage: In Consultation</option>
                            <option value="pharmacy">Stage: Pharmacy</option>
                            <option value="ward">Stage: Ward</option>
                            <option value="department">Stage: Department</option>
                            <option value="emergency">Stage: Emergency</option>
                            <option value="discharged">Stage: Discharged</option>
                          </select>

                          {/* Priority Selector */}
                          <select
                            aria-label={`Change priority for ${q.patientName}`}
                            value={q.priority}
                            onChange={(e) => handlePriorityChange(q.patientId, e.target.value as PriorityLevel)}
                            className="text-xs font-medium border border-slate-200 rounded-lg px-2 py-1.5 bg-white text-slate-700 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                          >
                            <option value="high">🔴 High</option>
                            <option value="medium">🟠 Medium</option>
                            <option value="low">🟢 Low</option>
                          </select>

                          {q.status === 'waiting' && (
                            <button
                              onClick={() => handleExpedite(q.patientId, q.patientName)}
                              title="Fast-track patient to top of queue for prolonged wait"
                              className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                            >
                              <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                              Fast-Track
                            </button>
                          )}
                          {q.status === 'in-consultation' && (
                            <button
                              onClick={() => handleStatusChange(q.patientId, 'discharged')}
                              title="Discharge patient after consultation"
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                            >
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              Discharge
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((q) => (
                <div key={q.id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-slate-900 block">{q.patientName}</span>
                      <span className="font-mono text-xs text-slate-400">{q.patientId}</span>
                    </div>
                    <StatusBadge variant={priorityColor(q.priority) as 'red' | 'amber' | 'gray'}>{q.priority}</StatusBadge>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>Arrival: {q.arrivalTime}</span>
                    <StatusBadge variant={statusColor(q.status)}>{statusLabel(q.status)}</StatusBadge>
                  </div>
                  {q.assignedDoctor && <p className="text-xs text-slate-500">Doctor: {q.assignedDoctor}</p>}
                  
                  {/* Mobile Stage & Priority Controls */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-600">Move Stage:</label>
                      <select
                        aria-label={`Change stage for ${q.patientName}`}
                        value={q.status}
                        onChange={(e) => handleStatusChange(q.patientId, e.target.value as QueueStatus)}
                        className="text-xs font-medium border border-teal-200 rounded-lg px-2 py-1.5 bg-teal-50/50 text-teal-900"
                      >
                        <option value="waiting">Waiting</option>
                        <option value="in-consultation">In Consultation</option>
                        <option value="pharmacy">Pharmacy</option>
                        <option value="ward">Ward</option>
                        <option value="department">Department</option>
                        <option value="emergency">Emergency</option>
                        <option value="discharged">Discharged</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-600">Priority:</label>
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Change priority for ${q.patientName}`}
                          value={q.priority}
                          onChange={(e) => handlePriorityChange(q.patientId, e.target.value as PriorityLevel)}
                          className="text-xs font-medium border border-slate-200 rounded-lg px-2 py-1.5 bg-white text-slate-700"
                        >
                          <option value="high">🔴 High</option>
                          <option value="medium">🟠 Medium</option>
                          <option value="low">🟢 Low</option>
                        </select>
                        {q.status === 'waiting' && (
                          <button
                            onClick={() => handleExpedite(q.patientId, q.patientName)}
                            className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 rounded-lg text-xs font-semibold flex items-center gap-1"
                          >
                            <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                            Fast-Track
                          </button>
                        )}
                        {q.status === 'in-consultation' && (
                          <button
                            onClick={() => handleStatusChange(q.patientId, 'discharged')}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            Discharge
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
