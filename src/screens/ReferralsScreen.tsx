import { useState, useMemo } from 'react';
import { Send, ArrowRight, Building2, Clock, CheckCircle2, Plus, X, User, Loader2 } from 'lucide-react';
import { ScreenHeader, StatusBadge, ConnectivityIndicator } from '@/components/ui';
import { usePatients } from '@/lib/hooks/usePatients';
import { useFirestoreQuery } from '@/lib/hooks/useFirestoreQuery';
import { getAllReferrals, addReferral } from '@/data/patientStore';
import { FACILITIES } from '@/data/demoData';
import type { Referral, UserRole } from '@/types';

interface ReferralsScreenProps {
  connectivity: 'online' | 'offline';
  onIdentify: () => void;
  role: UserRole;
  doctorId: string;
  doctorName: string;
}

export default function ReferralsScreen({ connectivity, role, doctorId, doctorName }: ReferralsScreenProps) {
  const { data: referralsData, loading: referralsLoading, refetch: refetchReferrals } = useFirestoreQuery<Referral[]>(
    () => getAllReferrals(),
    [],
  );
  const referrals = referralsData ?? [];
  const { patients: allPatients } = usePatients();

  const [showForm, setShowForm] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedPatientName, setSelectedPatientName] = useState('');
  const [facility, setFacility] = useState(FACILITIES[0]);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isDoctor = role === 'doctor';

  const filteredPatients = useMemo(() => {
    if (!patientSearch.trim()) return [];
    return allPatients.filter(
      (p) =>
        p.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
        p.id.toLowerCase().includes(patientSearch.toLowerCase())
    );
  }, [allPatients, patientSearch]);

  const statusVariant = (s: string) => (s === 'accepted' ? 'green' : s === 'awaiting' ? 'amber' : 'gray') as 'green' | 'amber' | 'gray';

  const handleSubmit = async () => {
    if (!selectedPatientId || !reason.trim()) {
      setError('Select a patient and provide a reason for referral.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await addReferral({
        patientId: selectedPatientId,
        patientName: selectedPatientName,
        doctorId,
        doctorName,
        referredTo: facility,
        reason: reason.trim(),
      });
      refetchReferrals();
      setShowForm(false);
      setPatientSearch('');
      setSelectedPatientId('');
      setSelectedPatientName('');
      setFacility(FACILITIES[0]);
      setReason('');
    } catch (err) {
      console.error('Failed to create referral', err);
      setError('Failed to create referral. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeCount = referrals.filter((r) => r.status !== 'completed').length;
  const acceptedCount = referrals.filter((r) => r.status === 'accepted').length;
  const awaitingCount = referrals.filter((r) => r.status === 'awaiting').length;

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Referrals" subtitle={`${activeCount} active referrals to higher facilities`}>
        <ConnectivityIndicator status={connectivity} />
      </ScreenHeader>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        {[
          { label: 'Active', value: String(activeCount), icon: Send, color: 'text-brand-600', bg: 'bg-brand-50' },
          { label: 'Accepted', value: String(acceptedCount), icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Awaiting', value: String(awaitingCount), icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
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

      {/* New referral form — doctor only */}
      {showForm && isDoctor && (
        <div className="card p-6 mb-6 animate-fade-in-fast">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-brand-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">New Referral</h3>
            </div>
            <button onClick={() => setShowForm(false)} className="btn-ghost"><X className="w-4 h-4" /></button>
          </div>

          <div className="space-y-4">
            {/* Patient picker */}
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Search Patient *</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={selectedPatientId ? selectedPatientName : patientSearch}
                  onChange={(e) => { setPatientSearch(e.target.value); setSelectedPatientId(''); setSelectedPatientName(''); }}
                  placeholder="Type patient name or ID..."
                  className="input-field pl-10"
                />
              </div>
              {filteredPatients.length > 0 && !selectedPatientId && (
                <div className="mt-1 rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden max-h-40 overflow-y-auto">
                  {filteredPatients.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => { setSelectedPatientId(p.id); setSelectedPatientName(p.name); setPatientSearch(''); }}
                      className="w-full text-left px-4 py-2.5 hover:bg-slate-50 border-b border-slate-100 last:border-0"
                    >
                      <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                      <p className="text-xs font-mono text-slate-400">{p.id}</p>
                    </button>
                  ))}
                </div>
              )}
              {selectedPatientId && (
                <p className="text-xs text-emerald-600 mt-1 font-medium">Selected: {selectedPatientName} ({selectedPatientId})</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Refer To *</label>
              <select value={facility} onChange={(e) => setFacility(e.target.value)} className="input-field">
                {FACILITIES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Reason for Referral *</label>
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Clinical reason for referral..." rows={3} className="input-field resize-none" />
            </div>

            {error && (
              <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200"><p className="text-sm text-red-700">{error}</p></div>
            )}

            <div className="flex gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSubmit} disabled={submitting} className="btn-primary flex-1 flex items-center justify-center gap-2">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Create Referral
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Referral list */}
      <div className="space-y-4">
        {referralsLoading ? (
          <div className="card p-8 flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
            <span className="text-sm">Loading referrals...</span>
          </div>
        ) : referrals.length === 0 ? (
          <div className="card p-8 text-center">
            <Send className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700">No referrals yet</p>
            {isDoctor && <p className="text-xs text-slate-500 mt-1">Create a referral after examining a patient.</p>}
          </div>
        ) : (
          referrals.map((r) => (
            <div key={r.id} className="card p-5">
              <div className="flex items-start justify-between flex-wrap gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-brand-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{r.referredTo}</p>
                    <p className="text-xs font-mono text-slate-400">{r.id}</p>
                  </div>
                </div>
                <StatusBadge variant={statusVariant(r.status)}>{r.status}</StatusBadge>
              </div>
              <div className="ml-13 space-y-1">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-slate-500">Patient:</span>
                  <span className="font-semibold text-slate-900">{r.patientName}</span>
                  <span className="font-mono text-xs text-slate-400">{r.patientId}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-slate-500">Reason:</span>
                  <span className="text-slate-700">{r.reason}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-slate-500">By:</span>
                  <span className="text-slate-700">{r.doctorName}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Clock className="w-3 h-3" />
                  <span>{new Date(r.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {isDoctor && (
        <div className="mt-6 flex justify-end">
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> New Referral <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
