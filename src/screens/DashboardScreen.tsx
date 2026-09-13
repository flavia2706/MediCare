import { useState, useMemo, useEffect } from 'react';
import {
  Users,
  Clock,
  RefreshCw,
  Send,
  Pill,
  AlertTriangle,
  ScanLine,
  Activity,
  ArrowRight,
  Stethoscope,
  UserCircle,
  UserPlus,
  Search,
  FileText,
  HeartPulse,
  Loader2,
} from 'lucide-react';
import { ScreenHeader, StatusBadge, ConnectivityIndicator } from '@/components/ui';
import { usePatients } from '@/lib/hooks/usePatients';
import { useFirestoreQuery } from '@/lib/hooks/useFirestoreQuery';
import { useQueue } from '@/lib/hooks/useQueue';
import {
  getSymptomsForPatient,
  getActivePrescriptionsForPatient,
  getAllReferrals,
  getAllInventory,
} from '@/data/patientStore';
import type { Patient, UserRole, SymptomRecord, InventoryItem, Referral } from '@/types';

interface DashboardScreenProps {
  onIdentify: () => void;
  onNavigate: (screen: string) => void;
  connectivity: 'online' | 'offline';
  lastSync: string;
  role: UserRole;
  staffName: string;
  staffId: string;
}

type FilterKey = 'all' | 'high-priority' | 'awaiting-rx' | 'referrals' | 'low-stock' | 'in-queue' | 'awaiting-assessment' | 'active-rx';

export default function DashboardScreen(props: DashboardScreenProps) {
  if (props.role === 'doctor') return <DoctorDashboard {...props} />;
  return <NurseDashboard {...props} />;
}

interface PatientSymptomData {
  patient: Patient;
  hasHighPriority: boolean;
  hasSymptoms: boolean;
  latestSymptom?: SymptomRecord;
  symptomCount: number;
}

// ──────────────────────────────────────────────
// NURSE DASHBOARD
// ──────────────────────────────────────────────
function NurseDashboard({ onIdentify, onNavigate, connectivity, lastSync, staffName }: DashboardScreenProps) {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const { patients: allPatients, loading: patientsLoading, refetch: refetchPatients } = usePatients();
  const { data: inventoryData, loading: inventoryLoading, refetch: refetchInventory } = useFirestoreQuery<InventoryItem[]>(
    () => getAllInventory(),
    [],
  );
  const inventory = inventoryData ?? [];

  const [patientDataList, setPatientDataList] = useState<PatientSymptomData[]>([]);
  const [loadingSymptoms, setLoadingSymptoms] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadSymptoms() {
      if (allPatients.length === 0) {
        setPatientDataList([]);
        return;
      }
      setLoadingSymptoms(true);
      try {
        const results = await Promise.all(
          allPatients.map(async (p) => {
            const symptoms = await getSymptomsForPatient(p.id);
            const latestSymptom = symptoms[0];
            return {
              patient: p,
              hasHighPriority: latestSymptom?.priority === 'high',
              hasSymptoms: symptoms.length > 0,
              latestSymptom,
              symptomCount: symptoms.length,
            };
          })
        );
        if (!cancelled) {
          setPatientDataList(results);
          setLoadingSymptoms(false);
        }
      } catch {
        if (!cancelled) {
          setLoadingSymptoms(false);
        }
      }
    }
    loadSymptoms();
    return () => {
      cancelled = true;
    };
  }, [allPatients]);

  const highPriorityCount = patientDataList.filter((p) => p.hasHighPriority).length;
  const patientsWithSymptomsCount = patientDataList.filter((p) => p.hasSymptoms).length;
  const lowStockCount = inventory.filter((i) => i.stock < i.threshold).length;

  const filteredPatients = useMemo(() => {
    switch (activeFilter) {
      case 'high-priority':
        return patientDataList.filter((p) => p.hasHighPriority);
      case 'in-queue':
        return patientDataList.filter((p) => p.hasSymptoms);
      default:
        return patientDataList;
    }
  }, [activeFilter, patientDataList]);

  const isLoading = patientsLoading || inventoryLoading || loadingSymptoms;

  const nurseStats = [
    { key: 'all' as FilterKey, label: 'Total Patients', value: String(allPatients.length), icon: Users, iconBg: 'bg-brand-50', iconColor: 'text-brand-600', badge: <StatusBadge variant="blue">All</StatusBadge> },
    { key: 'high-priority' as FilterKey, label: 'High Priority', value: String(highPriorityCount), icon: AlertTriangle, iconBg: 'bg-red-50', iconColor: 'text-red-600', badge: <StatusBadge variant="red">Urgent</StatusBadge> },
    { key: 'in-queue' as FilterKey, label: 'Symptoms Recorded', value: String(patientsWithSymptomsCount), icon: Clock, iconBg: 'bg-teal-50', iconColor: 'text-teal-600', badge: <StatusBadge variant="teal">Active</StatusBadge> },
    { key: 'low-stock' as FilterKey, label: 'Low Stock', value: String(lowStockCount), icon: Pill, iconBg: 'bg-amber-50', iconColor: 'text-amber-600', badge: <StatusBadge variant="amber">Low</StatusBadge> },
  ];

  const nurseQuickNav = [
    { label: 'Register Patient', icon: UserPlus, screen: 'register' },
    { label: 'Search Patient', icon: Search, screen: 'search' },
    { label: 'Queue', icon: Clock, screen: 'queue' },
    { label: 'Sync', icon: RefreshCw, screen: 'sync' },
    { label: 'Audit', icon: Activity, screen: 'audit' },
  ];

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Nurse Dashboard" subtitle={`${staffName} — NURSE`}>
        <div className="flex flex-col items-end gap-2">
          <ConnectivityIndicator status={connectivity} />
          <span className="text-xs text-slate-500">Last sync: {lastSync}</span>
        </div>
      </ScreenHeader>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {nurseStats.map((s) => (
          <button
            key={s.key}
            onClick={() => setActiveFilter(s.key)}
            className={`card p-4 card-hover text-left transition-all ${activeFilter === s.key ? 'ring-2 ring-brand-500 border-brand-300' : ''}`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className={`w-9 h-9 rounded-lg ${s.iconBg} flex items-center justify-center`}>
                <s.icon className={`w-4 h-4 ${s.iconColor}`} />
              </div>
              {s.badge}
            </div>
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </button>
        ))}
      </div>

      {/* Identify Patient + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 card p-6 bg-gradient-to-br from-brand-600 to-brand-800 border-0">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="text-lg font-bold text-white">Identify Patient</h3>
              <p className="text-sm text-brand-100 mt-1">Tap NFC card or scan QR code to start the triage flow</p>
              <div className="flex items-center gap-2 mt-3">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10">
                  <ScanLine className="w-3.5 h-3.5 text-brand-200" />
                  <span className="text-xs text-brand-100">NFC</span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10">
                  <FileText className="w-3.5 h-3.5 text-brand-200" />
                  <span className="text-xs text-brand-100">QR Fallback</span>
                </div>
              </div>
            </div>
            <button onClick={onIdentify} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-brand-700 font-bold text-sm shadow-lg hover:bg-brand-50 transition-all active:scale-[0.98]">
              <ScanLine className="w-5 h-5" /> Tap to Scan <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand-500" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Nurse Activity</h3>
            </div>
            <button
              onClick={() => { refetchPatients(); refetchInventory(); }}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              title="Refresh data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <div className="space-y-3">
            {[
              { time: '10:56', text: 'Symptoms recorded — Ravi Naik', color: 'text-brand-600' },
              { time: '10:31', text: 'Patient identified via NFC', color: 'text-slate-500' },
              { time: '10:15', text: 'Queue updated — 3 new check-ins', color: 'text-slate-500' },
              { time: '09:50', text: 'Medication administered — Paracetamol', color: 'text-slate-500' },
            ].map((a, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="text-xs font-mono text-slate-400 mt-0.5">{a.time}</span>
                <span className={`text-sm ${a.color} flex-1`}>{a.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Nurse workflow guide */}
      <div className="card p-5 mb-6 bg-brand-50 border-brand-200">
        <div className="flex items-center gap-2 mb-3">
          <HeartPulse className="w-4 h-4 text-brand-600" />
          <h3 className="text-sm font-bold text-brand-900 uppercase tracking-wide">Nurse Workflow</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {[
            { step: 1, label: 'Identify Patient', icon: ScanLine, detail: 'NFC tap or QR scan' },
            { step: 2, label: 'Record Symptoms', icon: FileText, detail: 'Fever, cough, severity' },
            { step: 3, label: 'Priority Assessment', icon: AlertTriangle, detail: 'Auto-triage + override' },
            { step: 4, label: 'Add to Queue', icon: Clock, detail: 'Doctor picks up next' },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="flex flex-col items-center">
                <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center text-sm font-bold">{s.step}</div>
                {i < 3 && <div className="w-0.5 h-6 bg-brand-200 mt-1" />}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <s.icon className="w-3.5 h-3.5 text-brand-600" />
                  <p className="text-sm font-semibold text-slate-900">{s.label}</p>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{s.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Loading indicator */}
      {isLoading && (
        <div className="card p-6 mb-4 flex items-center justify-center gap-2 text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
          <span className="text-sm font-medium">Updating dashboard data...</span>
        </div>
      )}

      {/* Filtered patient list */}
      {!isLoading && activeFilter !== 'all' && activeFilter !== 'low-stock' && (
        <div className="card p-5 mb-4 animate-fade-in-fast">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              {activeFilter === 'high-priority' && 'High Priority Patients'}
              {activeFilter === 'in-queue' && 'Patients with Symptoms Recorded'}
            </h3>
            <button onClick={() => setActiveFilter('all')} className="btn-ghost text-xs text-brand-600">Show all</button>
          </div>
          {filteredPatients.length === 0 ? (
            <div className="text-center py-6">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-500">No patients match this filter.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPatients.map(({ patient, latestSymptom, symptomCount }) => (
                <div key={patient.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
                    <UserCircle className="w-5 h-5 text-brand-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900">{patient.name}</p>
                    <p className="text-xs font-mono text-slate-400">{patient.id}</p>
                    {latestSymptom && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        Symptoms: {latestSymptom.symptoms.join(', ')} &middot; Priority: <span className="font-semibold capitalize">{latestSymptom.priority}</span>
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {symptomCount > 0 && <StatusBadge variant="teal">{symptomCount} records</StatusBadge>}
                    {latestSymptom?.priority === 'high' && <StatusBadge variant="red">High</StatusBadge>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!isLoading && activeFilter === 'low-stock' && (
        <div className="card p-5 mb-4 animate-fade-in-fast">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Low Stock Items</h3>
            <button onClick={() => setActiveFilter('all')} className="btn-ghost text-xs text-brand-600">Show all</button>
          </div>
          <div className="space-y-3">
            {inventory.filter((i) => i.stock < i.threshold).map((item) => (
              <div key={item.id} className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                  <Pill className="w-5 h-5 text-amber-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">Threshold: {item.threshold} {item.unit}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-amber-600">{item.stock} {item.unit}</p>
                  <StatusBadge variant="amber">Low</StatusBadge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick nav */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {nurseQuickNav.map((item) => (
          <button key={item.label} onClick={() => onNavigate(item.screen)} className="card p-4 flex items-center gap-3 card-hover text-left">
            <div className="w-9 h-9 rounded-lg bg-brand-50 flex items-center justify-center">
              <item.icon className="w-4 h-4 text-brand-600" />
            </div>
            <span className="text-sm font-semibold text-slate-700">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// DOCTOR DASHBOARD
// ──────────────────────────────────────────────
interface DoctorPatientData {
  patient: Patient;
  hasHighPriority: boolean;
  isAwaitingAssessment: boolean;
  hasNurseSymptoms: boolean;
  hasActiveRx: boolean;
  hasReferral: boolean;
  latestSymptom?: SymptomRecord;
  activeRxCount: number;
  referralCount: number;
}

function DoctorDashboard({ onIdentify, onNavigate, connectivity, lastSync, staffName }: DashboardScreenProps) {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const { patients: allPatients, loading: patientsLoading, refetch: refetchPatients } = usePatients();
  const { queue: liveQueue } = useQueue();
  const { data: referralsData, loading: referralsLoading, refetch: refetchReferrals } = useFirestoreQuery<Referral[]>(
    () => getAllReferrals(),
    [],
  );
  const allReferrals = referralsData ?? [];

  const [patientsWithData, setPatientsWithData] = useState<DoctorPatientData[]>([]);
  const [loadingDoctorData, setLoadingDoctorData] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadDoctorData() {
      if (allPatients.length === 0) {
        setPatientsWithData([]);
        return;
      }
      setLoadingDoctorData(true);
      try {
        const results = await Promise.all(
          allPatients.map(async (p) => {
            const [symptoms, activeRx] = await Promise.all([
              getSymptomsForPatient(p.id).catch(() => []),
              getActivePrescriptionsForPatient(p.id).catch(() => []),
            ]);
            const latestSymptom = symptoms[0];
            const referrals = allReferrals.filter((r) => r.patientId === p.id);
            const hasNurseSymptoms = symptoms.length > 0;
            const hasActiveRx = activeRx.length > 0;
            const hasReferral = referrals.length > 0;

            const qEntry = liveQueue.find((q) => q.patientId === p.id);
            const isResolvedInQueue = qEntry && ['ward', 'department', 'pharmacy', 'emergency', 'discharged'].includes(qEntry.status);
            const isAwaitingAssessment = qEntry
              ? (qEntry.status === 'waiting' || qEntry.status === 'in-consultation')
              : (!isResolvedInQueue && hasNurseSymptoms && !hasActiveRx && !hasReferral);

            const hasHighPriority = qEntry
              ? qEntry.priority === 'high'
              : latestSymptom?.priority === 'high';

            return {
              patient: p,
              hasHighPriority,
              isAwaitingAssessment,
              hasNurseSymptoms,
              hasActiveRx,
              hasReferral,
              latestSymptom,
              activeRxCount: activeRx.length,
              referralCount: referrals.length,
            };
          })
        );
        if (!cancelled) {
          setPatientsWithData(results);
          setLoadingDoctorData(false);
        }
      } catch {
        if (!cancelled) {
          setLoadingDoctorData(false);
        }
      }
    }
    loadDoctorData();
    return () => {
      cancelled = true;
    };
  }, [allPatients, allReferrals, liveQueue]);

  const awaitingAssessmentCount = patientsWithData.filter((p) => p.isAwaitingAssessment).length;
  const highPriorityCount = patientsWithData.filter((p) => p.hasHighPriority).length;
  const activeRxCount = patientsWithData.filter((p) => p.hasActiveRx).length;
  const referralCount = allReferrals.filter((r) => r.status === 'awaiting').length;

  const isLoading = patientsLoading || referralsLoading || loadingDoctorData;

  const doctorStats = [
    { key: 'awaiting-assessment' as FilterKey, label: 'Awaiting Assessment', value: String(awaitingAssessmentCount), icon: Stethoscope, iconBg: 'bg-teal-50', iconColor: 'text-teal-600', badge: <StatusBadge variant="amber">Pending</StatusBadge> },
    { key: 'high-priority' as FilterKey, label: 'High Priority', value: String(highPriorityCount), icon: AlertTriangle, iconBg: 'bg-red-50', iconColor: 'text-red-600', badge: <StatusBadge variant="red">Urgent</StatusBadge> },
    { key: 'active-rx' as FilterKey, label: 'Active Prescriptions', value: String(activeRxCount), icon: Pill, iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600', badge: <StatusBadge variant="green">Active</StatusBadge> },
    { key: 'referrals' as FilterKey, label: 'Referrals', value: String(referralCount), icon: Send, iconBg: 'bg-indigo-50', iconColor: 'text-indigo-600', badge: <StatusBadge variant="blue">Open</StatusBadge> },
  ];

  const doctorQuickNav = [
    { label: 'Review Patients', icon: Users, screen: 'patients' },
    { label: 'Referrals', icon: Send, screen: 'referrals' },
    { label: 'Queue', icon: Clock, screen: 'queue' },
    { label: 'Sync', icon: RefreshCw, screen: 'sync' },
    { label: 'Audit', icon: Activity, screen: 'audit' },
  ];

  const filteredPatients = useMemo(() => {
    switch (activeFilter) {
      case 'awaiting-assessment':
        return patientsWithData.filter((p) => p.isAwaitingAssessment);
      case 'high-priority':
        return patientsWithData.filter((p) => p.hasHighPriority);
      case 'active-rx':
        return patientsWithData.filter((p) => p.hasActiveRx);
      case 'referrals':
        return patientsWithData.filter((p) => p.hasReferral);
      default:
        return patientsWithData;
    }
  }, [activeFilter, patientsWithData]);

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Doctor Dashboard" subtitle={`${staffName} — DOCTOR`}>
        <div className="flex flex-col items-end gap-2">
          <ConnectivityIndicator status={connectivity} />
          <span className="text-xs text-slate-500">Last sync: {lastSync}</span>
        </div>
      </ScreenHeader>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {doctorStats.map((s) => (
          <button
            key={s.key}
            onClick={() => setActiveFilter(s.key)}
            className={`card p-4 card-hover text-left transition-all ${activeFilter === s.key ? 'ring-2 ring-teal-500 border-teal-300' : ''}`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className={`w-9 h-9 rounded-lg ${s.iconBg} flex items-center justify-center`}>
                <s.icon className={`w-4 h-4 ${s.iconColor}`} />
              </div>
              {s.badge}
            </div>
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </button>
        ))}
      </div>

      {/* Review Patients + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 card p-6 bg-gradient-to-br from-teal-600 to-teal-800 border-0">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="text-lg font-bold text-white">Review Waiting Patients</h3>
              <p className="text-sm text-teal-100 mt-1">{awaitingAssessmentCount} patient(s) have nurse-recorded symptoms awaiting your assessment</p>
              <div className="flex items-center gap-2 mt-3">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10">
                  <FileText className="w-3.5 h-3.5 text-teal-200" />
                  <span className="text-xs text-teal-100">Nurse symptoms ready</span>
                </div>
                {highPriorityCount > 0 && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-400/20">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-200" />
                    <span className="text-xs text-red-100">{highPriorityCount} high priority</span>
                  </div>
                )}
              </div>
            </div>
            <button onClick={onIdentify} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-teal-700 font-bold text-sm shadow-lg hover:bg-teal-50 transition-all active:scale-[0.98]">
              <Stethoscope className="w-5 h-5" /> Identify Patient <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-500" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Doctor Activity</h3>
            </div>
            <button
              onClick={() => { refetchPatients(); refetchReferrals(); }}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              title="Refresh data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <div className="space-y-3">
            {[
              { time: '11:05', text: 'Prescription created — Amoxicillin', color: 'text-teal-600' },
              { time: '10:48', text: 'Referral sent — District Hospital', color: 'text-indigo-600' },
              { time: '10:35', text: 'Patient assessed — Ravi Naik', color: 'text-slate-500' },
              { time: '10:20', text: 'Priority override — High to Critical', color: 'text-slate-500' },
            ].map((a, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="text-xs font-mono text-slate-400 mt-0.5">{a.time}</span>
                <span className={`text-sm ${a.color} flex-1`}>{a.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Doctor workflow guide */}
      <div className="card p-5 mb-6 bg-teal-50 border-teal-200">
        <div className="flex items-center gap-2 mb-3">
          <Stethoscope className="w-4 h-4 text-teal-600" />
          <h3 className="text-sm font-bold text-teal-900 uppercase tracking-wide">Doctor Workflow</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {[
            { step: 1, label: 'Review Nurse Symptoms', icon: FileText, detail: 'Read nurse observations' },
            { step: 2, label: 'Clinical Assessment', icon: Stethoscope, detail: 'Examine & diagnose' },
            { step: 3, label: 'Create Prescription', icon: Pill, detail: 'Medication + dosage' },
            { step: 4, label: 'Refer if Needed', icon: Send, detail: 'To higher facility' },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="flex flex-col items-center">
                <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center text-sm font-bold">{s.step}</div>
                {i < 3 && <div className="w-0.5 h-6 bg-teal-200 mt-1" />}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <s.icon className="w-3.5 h-3.5 text-teal-600" />
                  <p className="text-sm font-semibold text-slate-900">{s.label}</p>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{s.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Loading indicator */}
      {isLoading && (
        <div className="card p-6 mb-4 flex items-center justify-center gap-2 text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
          <span className="text-sm font-medium">Updating doctor dashboard data...</span>
        </div>
      )}

      {/* Filtered patient list */}
      {!isLoading && activeFilter !== 'all' && (
        <div className="card p-5 mb-4 animate-fade-in-fast">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              {activeFilter === 'awaiting-assessment' && 'Patients Awaiting Your Assessment'}
              {activeFilter === 'high-priority' && 'High Priority Patients'}
              {activeFilter === 'active-rx' && 'Patients with Active Prescriptions'}
              {activeFilter === 'referrals' && 'Patients with Referrals'}
            </h3>
            <button onClick={() => setActiveFilter('all')} className="btn-ghost text-xs text-teal-600">Show all</button>
          </div>
          {filteredPatients.length === 0 ? (
            <div className="text-center py-6">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-500">No patients match this filter.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPatients.map(({ patient, latestSymptom, activeRxCount, referralCount, isAwaitingAssessment }) => (
                <div
                  key={patient.id}
                  onClick={() => onNavigate('patients')}
                  className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 cursor-pointer hover:border-teal-200 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center">
                    <UserCircle className="w-5 h-5 text-teal-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900">{patient.name}</p>
                    <p className="text-xs font-mono text-slate-400">{patient.id}</p>
                    {latestSymptom && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        Nurse symptoms: {latestSymptom.symptoms.join(', ')} &middot; Priority: <span className="font-semibold capitalize">{latestSymptom.priority}</span>
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {isAwaitingAssessment && <StatusBadge variant="amber">Needs Rx</StatusBadge>}
                    {activeRxCount > 0 && <StatusBadge variant="green">{activeRxCount} Rx</StatusBadge>}
                    {referralCount > 0 && <StatusBadge variant="blue">{referralCount} Ref</StatusBadge>}
                    {latestSymptom?.priority === 'high' && <StatusBadge variant="red">High</StatusBadge>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick nav */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {doctorQuickNav.map((item) => (
          <button key={item.label} onClick={() => onNavigate(item.screen)} className="card p-4 flex items-center gap-3 card-hover text-left">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <item.icon className="w-4 h-4 text-teal-600" />
            </div>
            <span className="text-sm font-semibold text-slate-700">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
