import { useState, useMemo, useEffect } from 'react';
import {
  Users,
  User,
  AlertTriangle,
  Clock,
  Pill,
  Send,
  CheckCircle2,
  ArrowRight,
  Filter,
  MapPin,
  Phone,
  Stethoscope,
  HeartPulse,
  Fingerprint,
  Loader2,
} from 'lucide-react';
import { ScreenHeader } from '@/components/ui';
import { usePatients } from '@/lib/hooks/usePatients';
import {
  getSymptomsForPatient,
  getActivePrescriptionsForPatient,
  getReferralsForPatient,
} from '@/data/patientStore';
import type { Patient, UserRole, SymptomRecord, Prescription, Referral } from '@/types';

interface PatientListScreenProps {
  onOpenRecord: (patient: Patient) => void;
  role: UserRole;
}

type StatusFilter = 'all' | 'high-priority' | 'awaiting-rx' | 'has-rx' | 'referred';

interface EnrichedPatient {
  patient: Patient;
  latest?: SymptomRecord;
  activeRx: Prescription[];
  referrals: Referral[];
  isHighPriority: boolean;
  hasSymptoms: boolean;
  hasActiveRx: boolean;
  hasReferral: boolean;
  isAwaitingRx: boolean;
}

export default function PatientListScreen({ onOpenRecord, role }: PatientListScreenProps) {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { patients: allPatients, loading: patientsLoading } = usePatients();
  const [enriched, setEnriched] = useState<EnrichedPatient[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadDetails() {
      if (allPatients.length === 0) {
        setEnriched([]);
        return;
      }
      setLoadingDetails(true);
      try {
        const results = await Promise.all(
          allPatients.map(async (p) => {
            const [symptoms, activeRx, referrals] = await Promise.all([
              getSymptomsForPatient(p.id),
              getActivePrescriptionsForPatient(p.id),
              getReferralsForPatient(p.id),
            ]);
            const latest = symptoms[0];
            const isHighPriority = latest?.priority === 'high';
            const hasSymptoms = symptoms.length > 0;
            const hasActiveRx = activeRx.length > 0;
            const hasReferral = referrals.length > 0;
            const isAwaitingRx = hasSymptoms && !hasActiveRx;
            return {
              patient: p,
              latest,
              activeRx,
              referrals,
              isHighPriority,
              hasSymptoms,
              hasActiveRx,
              hasReferral,
              isAwaitingRx,
            };
          })
        );
        if (!cancelled) {
          setEnriched(results);
          setLoadingDetails(false);
        }
      } catch (err) {
        console.error('Failed to load patient list details', err);
        if (!cancelled) {
          setLoadingDetails(false);
        }
      }
    }
    loadDetails();
    return () => {
      cancelled = true;
    };
  }, [allPatients]);

  const counts = {
    all: enriched.length,
    highPriority: enriched.filter((r) => r.isHighPriority).length,
    awaitingRx: enriched.filter((r) => r.isAwaitingRx).length,
    hasRx: enriched.filter((r) => r.hasActiveRx).length,
    referred: enriched.filter((r) => r.hasReferral).length,
  };

  const filtered = useMemo(() => {
    let list = enriched;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        ({ patient: p }) =>
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          (p.village ?? '').toLowerCase().includes(q)
      );
    }
    switch (filter) {
      case 'high-priority': return list.filter((r) => r.isHighPriority);
      case 'awaiting-rx': return list.filter((r) => r.isAwaitingRx);
      case 'has-rx': return list.filter((r) => r.hasActiveRx);
      case 'referred': return list.filter((r) => r.hasReferral);
      default: return list;
    }
  }, [enriched, filter, searchQuery]);

  const statCards: { key: StatusFilter; label: string; value: number; icon: typeof Users; iconBg: string; iconColor: string; ring: string }[] = [
    { key: 'all', label: 'Total Admitted', value: counts.all, icon: Users, iconBg: 'bg-slate-50', iconColor: 'text-slate-600', ring: 'ring-slate-400' },
    { key: 'high-priority', label: 'High Priority', value: counts.highPriority, icon: AlertTriangle, iconBg: 'bg-red-50', iconColor: 'text-red-600', ring: 'ring-red-400' },
    { key: 'awaiting-rx', label: 'Awaiting Doctor', value: counts.awaitingRx, icon: Stethoscope, iconBg: 'bg-amber-50', iconColor: 'text-amber-600', ring: 'ring-amber-400' },
    { key: 'has-rx', label: 'Prescribed', value: counts.hasRx, icon: Pill, iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600', ring: 'ring-emerald-400' },
    { key: 'referred', label: 'Referred', value: counts.referred, icon: Send, iconBg: 'bg-indigo-50', iconColor: 'text-indigo-600', ring: 'ring-indigo-400' },
  ];

  const isNurse = role === 'nurse' || role === 'staff';
  const isLoading = patientsLoading || loadingDetails;

  return (
    <div className="animate-fade-in">
      <ScreenHeader
        title="Admitted Patients"
        subtitle={`${counts.all} patients registered at this PHC`}
      >
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-slate-400" />
          <span className="text-xs text-slate-500">Live ward view</span>
        </div>
      </ScreenHeader>

      {/* Summary stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-5">
        {statCards.map((s) => (
          <button
            key={s.key}
            onClick={() => setFilter(s.key === filter ? 'all' : s.key)}
            className={`card p-4 text-left card-hover transition-all ${filter === s.key ? `ring-2 ${s.ring} border-transparent` : ''}`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className={`w-9 h-9 rounded-lg ${s.iconBg} flex items-center justify-center`}>
                <s.icon className={`w-4 h-4 ${s.iconColor}`} />
              </div>
              {filter === s.key && <span className="text-[10px] font-bold text-slate-400 uppercase">Filtered</span>}
            </div>
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </button>
        ))}
      </div>

      {/* Active filter indicator */}
      {filter !== 'all' && (
        <div className="flex items-center gap-2 mb-4 animate-fade-in-fast">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-semibold text-slate-700">
            Showing: {statCards.find((s) => s.key === filter)?.label}
          </span>
          <button onClick={() => setFilter('all')} className="btn-ghost text-xs text-brand-600 ml-1">
            Clear filter
          </button>
        </div>
      )}

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name, ID, or village..."
          className="input-field"
        />
      </div>

      {/* Loading state */}
      {isLoading ? (
        <div className="card p-10 flex items-center justify-center gap-2 text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
          <span className="text-sm font-medium">Loading patient records...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700">No patients found</p>
          <p className="text-xs text-slate-400 mt-1">Try a different filter or search term.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(({ patient: p, latest, activeRx, referrals, isHighPriority, isAwaitingRx, hasActiveRx, hasReferral }) => (
            <button
              key={p.id}
              onClick={() => onOpenRecord(p)}
              className="card w-full p-5 card-hover text-left group"
            >
              <div className="flex items-start gap-4">
                {/* Avatar */}
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                  isHighPriority ? 'bg-red-100' : isAwaitingRx ? 'bg-amber-50' : hasActiveRx ? 'bg-emerald-50' : 'bg-brand-50'
                }`}>
                  <User className={`w-6 h-6 ${
                    isHighPriority ? 'text-red-600' : isAwaitingRx ? 'text-amber-500' : hasActiveRx ? 'text-emerald-600' : 'text-brand-600'
                  }`} />
                </div>

                {/* Main info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <p className="text-sm font-bold text-slate-900">{p.name}</p>
                    {p.biometricVerified && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-600 font-medium">
                        <Fingerprint className="w-3 h-3" /> Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono text-slate-400 mb-2">{p.id}</p>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span>{p.age}y {p.gender}</span>
                    <span className="w-1 h-1 rounded-full bg-slate-300" />
                    <span className="font-semibold text-slate-700">{p.bloodGroup}</span>
                    {p.village && (
                      <>
                        <span className="w-1 h-1 rounded-full bg-slate-300" />
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{p.village}</span>
                      </>
                    )}
                    {p.phone && (
                      <>
                        <span className="w-1 h-1 rounded-full bg-slate-300" />
                        <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{p.phone}</span>
                      </>
                    )}
                  </div>

                  {/* Clinical status row */}
                  <div className="mt-2.5 flex flex-wrap gap-2 items-center">
                    {isHighPriority && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[11px] font-bold">
                        <AlertTriangle className="w-3 h-3" /> High Priority
                      </span>
                    )}
                    {latest ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                        <HeartPulse className="w-3 h-3" /> {latest.symptoms.slice(0, 2).join(', ')}{latest.symptoms.length > 2 ? ` +${latest.symptoms.length - 2}` : ''}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-50 text-slate-400 text-[11px]">
                        <Clock className="w-3 h-3" /> No symptoms recorded
                      </span>
                    )}
                    {isNurse && isAwaitingRx && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[11px] font-medium">
                        <Stethoscope className="w-3 h-3" /> Awaiting doctor
                      </span>
                    )}
                    {!isNurse && isAwaitingRx && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[11px] font-bold">
                        <Stethoscope className="w-3 h-3" /> Needs your assessment
                      </span>
                    )}
                    {hasActiveRx && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-medium">
                        <Pill className="w-3 h-3" /> {activeRx.length} Active Rx
                      </span>
                    )}
                    {hasReferral && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-medium">
                        <Send className="w-3 h-3" /> {referrals.length} Referral{referrals.length > 1 ? 's' : ''}
                      </span>
                    )}
                    {!latest && !hasActiveRx && !hasReferral && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-50 text-slate-400 text-[11px]">
                        <CheckCircle2 className="w-3 h-3" /> No active clinical data
                      </span>
                    )}
                  </div>
                </div>

                {/* Arrow */}
                <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ArrowRight className="w-5 h-5 text-slate-400" />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
