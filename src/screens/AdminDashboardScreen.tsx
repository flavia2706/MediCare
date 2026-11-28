import { useState, useMemo, useEffect } from 'react';
import {
  Users,
  Clock,
  Shield,
  Building2,
  Activity,
  FileText,
  UserPlus,
  Search,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Stethoscope,
  HeartPulse,
  Pill,
  Briefcase,
  ArrowRight,
  Bed,
  Plus,
  Trash2,
  UserCheck,
  UserX,
  RefreshCw,
  Wifi,
  CloudOff,
  Server,
  Loader2,
  Lock,
  KeyRound,
} from 'lucide-react';
import { ScreenHeader, StatusBadge, SectionCard } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { usePatients } from '@/lib/hooks/usePatients';
import { useQueue } from '@/lib/hooks/useQueue';
import { useFirestoreQuery } from '@/lib/hooks/useFirestoreQuery';
import {
  getAllStaffAccounts,
  getAllWards,
  getAllDepartments,
  getAllAudit,
  replaceCard,
  findDuplicatePatients,
  mergeDuplicatePatients,
  addStaffAccount,
  updateStaffAccount,
  deleteStaffAccount,
  addWard,
  updateWard,
  deleteWard,
  addDepartment,
  updateDepartment,
  deleteDepartment,
} from '@/lib/repositories';
import AdminAnalyticsScreen from '@/screens/AdminAnalyticsScreen';
import { DEMO_HOSPITALS } from '@/data/demoData';
import type { Patient, QueueStatus, Ward, Department, StaffAccount, UserRole, AuditEntry, HospitalFacility } from '@/types';

type AdminTab = 'analytics' | 'patients' | 'queue' | 'staff' | 'wards' | 'system' | 'audit';

interface AdminDashboardScreenProps {
  adminName: string;
  adminId: string;
  activeTab?: string;
  onOpenPatientRecord: (p: Patient) => void;
  onRegisterPatient: () => void;
  onSearchPatient: () => void;
}

const screenToTab: Record<string, AdminTab> = {
  admin: 'analytics',
  'admin-analytics': 'analytics',
  'admin-patients': 'patients',
  'admin-queue': 'queue',
  'admin-staff': 'staff',
  'admin-wards': 'wards',
  'admin-system': 'system',
  'admin-audit': 'audit',
};

const tabTitleMap: Record<AdminTab, string> = {
  analytics: 'Admin Dashboard & Analytics',
  patients: 'Patient Management',
  queue: 'Queue Management',
  staff: 'Staff & Admin Management',
  wards: 'Wards & Departments',
  system: 'Federated System Architecture',
  audit: 'Audit Logs',
};

export default function AdminDashboardScreen({
  adminName,
  adminId,
  activeTab,
  onOpenPatientRecord,
  onRegisterPatient,
  onSearchPatient,
}: AdminDashboardScreenProps) {
  const [tab, setTab] = useState<AdminTab>(activeTab ? (screenToTab[activeTab] ?? 'analytics') : 'analytics');
  const [selectedHospital, setSelectedHospital] = useState<HospitalFacility | null>(null);

  useEffect(() => {
    if (activeTab && screenToTab[activeTab]) {
      setTab(screenToTab[activeTab]);
    }
  }, [activeTab]);

  const tabTitle = tabTitleMap[tab];
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQ, setSearchQ] = useState('');
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [showAddWard, setShowAddWard] = useState(false);
  const [showAddDept, setShowAddDept] = useState(false);
  const [cardReplaced, setCardReplaced] = useState<string | null>(null);

  const forceRefresh = () => setRefreshKey((k) => k + 1);

  const { patients, loading: patientsLoading, refetch: refetchPatients } = usePatients();
  const { queue, loading: queueLoading } = useQueue();

  const { data: staffData, refetch: refetchStaff } = useFirestoreQuery<StaffAccount[]>(
    () => getAllStaffAccounts(),
    [refreshKey],
  );
  const staff = staffData ?? [];

  const { data: wardsData, refetch: refetchWards } = useFirestoreQuery<Ward[]>(
    () => getAllWards(),
    [refreshKey],
  );
  const wards = wardsData ?? [];

  const { data: deptsData, refetch: refetchDepts } = useFirestoreQuery<Department[]>(
    () => getAllDepartments(),
    [refreshKey],
  );
  const departments = deptsData ?? [];

  const { data: auditData, refetch: refetchAudit } = useFirestoreQuery<AuditEntry[]>(
    () => getAllAudit(),
    [refreshKey],
  );
  const audit = auditData ?? [];

  const { data: dupsData, refetch: refetchDups } = useFirestoreQuery<{ name: string; patients: Patient[] }[]>(
    () => findDuplicatePatients(),
    [refreshKey],
  );
  const duplicates = dupsData ?? [];

  const handleRefreshAll = () => {
    refetchPatients();
    refetchStaff();
    refetchWards();
    refetchDepts();
    refetchAudit();
    refetchDups();
    forceRefresh();
  };

  const filteredPatients = useMemo(() => {
    if (!searchQ.trim()) return patients;
    const q = searchQ.toLowerCase();
    return patients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.cardId.toLowerCase().includes(q) ||
        (p.village ?? '').toLowerCase().includes(q),
    );
  }, [patients, searchQ]);

  const queueStats = {
    waiting: queue.filter((q) => q.status === 'waiting').length,
    consultation: queue.filter((q) => q.status === 'in-consultation').length,
    ward: queue.filter((q) => q.status === 'ward').length,
    department: queue.filter((q) => q.status === 'department').length,
    pharmacy: queue.filter((q) => q.status === 'pharmacy').length,
    emergency: queue.filter((q) => q.status === 'emergency').length,
    discharged: queue.filter((q) => q.status === 'discharged').length,
  };

  const tabs: { id: AdminTab; label: string; icon: typeof Users; count?: number }[] = [
    { id: 'analytics', label: 'Dashboard', icon: Activity },
    { id: 'patients', label: 'Patient List', icon: Users, count: filteredPatients.length },
    { id: 'queue', label: 'Queue', icon: Clock, count: queue.length },
    { id: 'staff', label: 'Staff & Admins', icon: Shield, count: staff.length },
    { id: 'wards', label: 'Wards & Depts', icon: Building2, count: wards.length + departments.length },
    { id: 'system', label: 'Federated System', icon: Server },
    { id: 'audit', label: 'Audit Logs', icon: FileText, count: audit.length },
  ];

  const roleIcon = (role: string) => {
    if (role === 'doctor') return Stethoscope;
    if (role === 'nurse') return HeartPulse;
    if (role === 'pharmacist') return Pill;
    if (role === 'admin') return Shield;
    return Briefcase;
  };

  const handleReplaceCard = async (patientId: string) => {
    await replaceCard(patientId);
    setCardReplaced(patientId);
    setTimeout(() => setCardReplaced(null), 3000);
    refetchPatients();
    forceRefresh();
  };

  const handleMergeDuplicate = async (keepId: string, removeIds: string[]) => {
    await mergeDuplicatePatients(keepId, removeIds);
    refetchPatients();
    refetchDups();
    forceRefresh();
  };

  const priorityColor = (p: string) => (p === 'high' ? 'red' : p === 'medium' ? 'amber' : 'gray');
  const statusLabel = (s: QueueStatus) =>
    s === 'waiting' ? 'Waiting' : s === 'in-consultation' ? 'In Consultation' : s === 'ward' ? 'Ward' : s === 'department' ? 'Department' : s === 'pharmacy' ? 'Pharmacy' : s === 'emergency' ? 'Emergency' : 'Discharged';
  const statusColor = (s: QueueStatus): 'gray' | 'blue' | 'teal' | 'amber' | 'red' | 'green' =>
    s === 'waiting' ? 'gray' : s === 'in-consultation' ? 'teal' : s === 'ward' ? 'blue' : s === 'department' ? 'amber' : s === 'pharmacy' ? 'amber' : s === 'emergency' ? 'red' : 'green';

  return (
    <div className="animate-fade-in">
      <ScreenHeader title={tabTitle} subtitle={`${adminName} — ${adminId}`}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
        </div>
      </ScreenHeader>

      {/* Tab bar */}
      <div className="flex gap-1 p-1 rounded-xl bg-slate-100 mb-5 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${
              tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
            {t.count !== undefined && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab === t.id ? 'bg-slate-100 text-slate-600' : 'bg-slate-200 text-slate-500'}`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* === ANALYTICS / DASHBOARD TAB === */}
      {tab === 'analytics' && (
        <AdminAnalyticsScreen
          adminName={adminName}
          adminId={adminId}
          patients={patients}
          queue={queue}
          staff={staff}
          departments={departments}
          wards={wards}
          selectedHospital={selectedHospital}
          onSelectHospital={setSelectedHospital}
          onNavigateTab={(targetTab) => {
            if (targetTab === 'reports') setTab('audit');
            else if (targetTab in screenToTab) setTab(screenToTab[targetTab]);
          }}
        />
      )}

      {/* === PATIENT LIST TAB === */}
      {tab === 'patients' && (
        <div className="animate-fade-in-fast">
          {/* Admin action bar */}
          <div className="flex flex-wrap gap-3 mb-4">
            <button onClick={onRegisterPatient} className="btn-primary text-sm py-2.5">
              <UserPlus className="w-4 h-4" /> Register New Patient
            </button>
            <button onClick={onSearchPatient} className="btn-secondary text-sm py-2.5">
              <Search className="w-4 h-4" /> Search Patients
            </button>
          </div>

          {/* Duplicate alert */}
          {duplicates.length > 0 && (
            <div className="card p-4 mb-4 border-amber-200 bg-amber-50/50">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <p className="text-sm font-bold text-amber-800">Duplicate Registrations Detected ({duplicates.length})</p>
              </div>
              <div className="space-y-3">
                {duplicates.map((dup, i) => (
                  <div key={i} className="p-3 rounded-xl bg-white border border-amber-200">
                    <p className="text-sm font-semibold text-slate-700 mb-2">{dup.name} — {dup.patients.length} records</p>
                    <div className="flex flex-wrap gap-2">
                      {dup.patients.map((p) => (
                        <div key={p.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                          <div>
                            <p className="text-xs font-mono text-slate-500">{p.id}</p>
                            <p className="text-xs text-slate-400">Card: {p.cardId}</p>
                          </div>
                          <button
                            onClick={() => handleMergeDuplicate(p.id, dup.patients.filter((dp) => dp.id !== p.id).map((dp) => dp.id))}
                            className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                          >
                            Keep this
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search */}
          <div className="mb-4">
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search by name, ID, card ID, or village..."
              className="input-field"
            />
          </div>

          {/* Patient table */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Registered Patients ({filteredPatients.length})</h3>
              {patientsLoading && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
            </div>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    <th className="text-left px-5 py-3">Patient ID</th>
                    <th className="text-left px-5 py-3">Name</th>
                    <th className="text-left px-5 py-3">Age</th>
                    <th className="text-left px-5 py-3">Card Status</th>
                    <th className="text-left px-5 py-3">Current Status</th>
                    <th className="text-left px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPatients.map((p) => {
                    const queueEntry = queue.find((q) => q.patientId === p.id);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-4 text-sm font-mono text-slate-600">{p.id}</td>
                        <td className="px-5 py-4 text-sm font-medium text-slate-900">{p.name}</td>
                        <td className="px-5 py-4 text-sm text-slate-500">{p.age}y {p.gender}</td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono text-slate-500">{p.cardId}</span>
                            {p.biometricVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {queueEntry ? (
                            <StatusBadge variant={statusColor(queueEntry.status)}>{statusLabel(queueEntry.status)}</StatusBadge>
                          ) : (
                            <span className="text-xs text-slate-400">Not in queue</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button onClick={() => onOpenPatientRecord(p)} className="text-xs font-semibold text-brand-600 hover:text-brand-700">View</button>
                            <button onClick={() => handleReplaceCard(p.id)} className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1">
                              <CreditCard className="w-3.5 h-3.5" /> {cardReplaced === p.id ? 'Replaced!' : 'Replace Card'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredPatients.map((p) => {
                const queueEntry = queue.find((q) => q.patientId === p.id);
                return (
                  <div key={p.id} className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-bold text-slate-900">{p.name}</p>
                      {queueEntry && <StatusBadge variant={statusColor(queueEntry.status)}>{statusLabel(queueEntry.status)}</StatusBadge>}
                    </div>
                    <p className="text-xs font-mono text-slate-400 mb-2">{p.id} — {p.cardId}</p>
                    <div className="flex gap-3">
                      <button onClick={() => onOpenPatientRecord(p)} className="text-xs font-semibold text-brand-600">View Record</button>
                      <button onClick={() => handleReplaceCard(p.id)} className="text-xs font-semibold text-amber-600">
                        {cardReplaced === p.id ? 'Card Replaced!' : 'Replace Card'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Boundary note */}
          <div className="mt-4 rounded-xl p-4 bg-slate-900 text-white flex items-center gap-3">
            <Shield className="w-5 h-5 text-teal-400 flex-shrink-0" />
            <p className="text-sm font-medium">
              Admin manages registration, IDs, and card status. Clinical information, prescriptions, and diagnoses are not editable here.
            </p>
          </div>
        </div>
      )}

      {/* === QUEUE TAB === */}
      {tab === 'queue' && (
        <div className="animate-fade-in-fast">
          {/* Queue stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-5">
            {[
              { label: 'Waiting', value: queueStats.waiting, icon: Clock, color: 'text-slate-600', bg: 'bg-slate-50' },
              { label: 'Consultation', value: queueStats.consultation, icon: Stethoscope, color: 'text-teal-600', bg: 'bg-teal-50' },
              { label: 'Ward', value: queueStats.ward, icon: Bed, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'Department', value: queueStats.department, icon: Building2, color: 'text-amber-600', bg: 'bg-amber-50' },
              { label: 'Pharmacy', value: queueStats.pharmacy, icon: Pill, color: 'text-amber-600', bg: 'bg-amber-50' },
              { label: 'Emergency', value: queueStats.emergency, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
              { label: 'Discharged', value: queueStats.discharged, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            ].map((s, i) => (
              <div key={i} className="card p-3">
                <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
                  <s.icon className={`w-4 h-4 ${s.color}`} />
                </div>
                <p className="text-xl font-bold text-slate-900">{s.value}</p>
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

          {/* Queue table */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Live Queue ({queue.length})</h3>
              <button onClick={handleRefreshAll} className="btn-ghost text-xs text-brand-600 flex items-center gap-1">
                <RefreshCw className={`w-3.5 h-3.5 ${queueLoading ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>
            {queue.length === 0 ? (
              <div className="p-10 text-center">
                <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-500">Queue is empty.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      <th className="text-left px-5 py-3">Patient</th>
                      <th className="text-left px-5 py-3">Priority</th>
                      <th className="text-left px-5 py-3">Arrival</th>
                      <th className="text-left px-5 py-3">Status</th>
                      <th className="text-left px-5 py-3">Doctor</th>
                      <th className="text-left px-5 py-3">Dept/Ward</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {queue.map((q) => (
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Boundary note */}
          <div className="mt-4 rounded-xl p-4 bg-slate-900 text-white flex items-center gap-3">
            <Shield className="w-5 h-5 text-teal-400 flex-shrink-0" />
            <p className="text-sm font-medium">
              Admin monitors queue flow. Priority assignment, diagnosis, and clinical decisions remain with healthcare staff.
            </p>
          </div>
        </div>
      )}

      {/* === STAFF TAB === */}
      {tab === 'staff' && (
        <div className="animate-fade-in-fast">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Staff Management ({staff.length})</h3>
            <button onClick={() => setShowAddStaff(true)} className="btn-primary text-sm py-2.5">
              <UserPlus className="w-4 h-4" /> Add Staff
            </button>
          </div>

          {showAddStaff && (
            <AddStaffForm
              onAdd={async (acc) => {
                await addStaffAccount(acc);
                setShowAddStaff(false);
                refetchStaff();
                forceRefresh();
              }}
              onCancel={() => setShowAddStaff(false)}
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {staff.map((s) => {
              const RoleIcon = roleIcon(s.role);
              return (
                <div key={s.id} className="card p-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      s.role === 'doctor' ? 'bg-teal-50' : s.role === 'nurse' ? 'bg-brand-50' : s.role === 'pharmacist' ? 'bg-amber-50' : s.role === 'admin' ? 'bg-slate-100' : 'bg-slate-50'
                    }`}>
                      <RoleIcon className={`w-5 h-5 ${
                        s.role === 'doctor' ? 'text-teal-600' : s.role === 'nurse' ? 'text-brand-600' : s.role === 'pharmacist' ? 'text-amber-600' : s.role === 'admin' ? 'text-slate-700' : 'text-slate-500'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-900">{s.fullName}</p>
                        {s.active ? (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-600 font-medium"><UserCheck className="w-3 h-3" /> Active</span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-red-500 font-medium"><UserX className="w-3 h-3" /> Inactive</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{s.staffId} — {s.designation}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{s.email} · {s.phone}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{s.role}</span>
                        <button
                          onClick={async () => {
                            await updateStaffAccount(s.id, { active: !s.active });
                            refetchStaff();
                            forceRefresh();
                          }}
                          className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                        >
                          {s.active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={async () => {
                            await deleteStaffAccount(s.id);
                            refetchStaff();
                            forceRefresh();
                          }}
                          className="text-xs font-semibold text-red-500 hover:text-red-600"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* === WARDS & DEPTS TAB === */}
      {tab === 'wards' && (
        <div className="animate-fade-in-fast">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Wards */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Wards ({wards.length})</h3>
                <button onClick={() => setShowAddWard(true)} className="btn-primary text-sm py-2">
                  <Plus className="w-4 h-4" /> Add Ward
                </button>
              </div>
              {showAddWard && (
                <AddWardForm
                  onAdd={async (w) => {
                    await addWard(w);
                    setShowAddWard(false);
                    refetchWards();
                    forceRefresh();
                  }}
                  onCancel={() => setShowAddWard(false)}
                />
              )}
              <div className="space-y-3">
                {wards.map((w) => {
                  const pct = Math.round((w.occupiedBeds / w.totalBeds) * 100);
                  return (
                    <div key={w.id} className="card p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{w.name}</p>
                          <p className="text-xs text-slate-500">{w.type}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge variant={w.status === 'available' ? 'green' : w.status === 'full' ? 'red' : 'amber'}>
                            {w.status}
                          </StatusBadge>
                          <button
                            onClick={async () => {
                              await deleteWard(w.id);
                              refetchWards();
                              forceRefresh();
                            }}
                            className="text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <Bed className="w-4 h-4 text-slate-400" />
                        <span className="text-sm font-semibold text-slate-700">{w.occupiedBeds}/{w.totalBeds}</span>
                        <span className="text-xs text-slate-400">beds occupied</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Departments */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Departments ({departments.length})</h3>
                <button onClick={() => setShowAddDept(true)} className="btn-primary text-sm py-2">
                  <Plus className="w-4 h-4" /> Add Dept
                </button>
              </div>
              {showAddDept && (
                <AddDeptForm
                  onAdd={async (d) => {
                    await addDepartment(d);
                    setShowAddDept(false);
                    refetchDepts();
                    forceRefresh();
                  }}
                  onCancel={() => setShowAddDept(false)}
                />
              )}
              <div className="space-y-3">
                {departments.map((d) => (
                  <div key={d.id} className="card p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                          <Building2 className="w-5 h-5 text-amber-600" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{d.name}</p>
                          <p className="text-xs text-slate-500">Head: {d.head}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge variant={d.status === 'active' ? 'green' : 'gray'}>{d.status}</StatusBadge>
                        <button
                          onClick={async () => {
                            await updateDepartment(d.id, { status: d.status === 'active' ? 'inactive' : 'active' });
                            refetchDepts();
                            forceRefresh();
                          }}
                          className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                        >
                          Toggle
                        </button>
                        <button
                          onClick={async () => {
                            await deleteDepartment(d.id);
                            refetchDepts();
                            forceRefresh();
                          }}
                          className="text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === SYSTEM TAB === */}
      {tab === 'system' && (
        <div className="animate-fade-in-fast space-y-4">
          {/* Federated Multi-Hospital Node Architecture Visual */}
          <div className="card p-6 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center">
                  <Server className="w-5 h-5 text-teal-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Federated Hospital Server Architecture</h3>
                  <p className="text-xs text-slate-300">Decentralized edge servers with Central Master Patient Registry</p>
                </div>
              </div>
              <span className="px-3 py-1 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Active & Synced
              </span>
            </div>

            {/* Architecture Node Diagram */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-4">
              {/* Node 1: Hospital X */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-400">Node A (Hospital X)</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                </div>
                <h4 className="text-sm font-semibold text-white">Rampur PHC Server</h4>
                <p className="text-xs text-slate-400 mt-1">Admin: Dr. Suresh Rao</p>
                <div className="mt-3 p-2.5 rounded-lg bg-black/20 text-xs space-y-1 text-slate-300">
                  <p className="flex justify-between"><span>Local Queue:</span> <b className="text-white">Active</b></p>
                  <p className="flex justify-between"><span>Local Patient Records:</span> <b className="text-white">Hospital X Visits Only</b></p>
                  <p className="flex justify-between"><span>Staff Scoped:</span> <b className="text-teal-300">PHC Staff</b></p>
                </div>
              </div>

              {/* Central Master Registry */}
              <div className="p-4 rounded-xl bg-brand-900/40 border border-brand-500/40 backdrop-blur-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-brand-500/10 rounded-full blur-2xl"></div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Central Master Server</span>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                </div>
                <h4 className="text-sm font-semibold text-white">National Health Registry</h4>
                <p className="text-xs text-slate-400 mt-1">Universal Patient Master Record</p>
                <div className="mt-3 p-2.5 rounded-lg bg-black/20 text-xs space-y-1 text-slate-300">
                  <p className="flex justify-between"><span>Universal Health IDs:</span> <b className="text-white">URHC-8F31...</b></p>
                  <p className="flex justify-between"><span>Cross-Hospital Sync:</span> <b className="text-emerald-400">NFC / Cloud</b></p>
                  <p className="flex justify-between"><span>Master Aadhaar Hash:</span> <b className="text-white">SHA-256</b></p>
                </div>
              </div>

              {/* Node 2: Hospital Y */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-400">Node B (Hospital Y)</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                </div>
                <h4 className="text-sm font-semibold text-white">Phaltan SDH Server</h4>
                <p className="text-xs text-slate-400 mt-1">Admin: Dr. Anita Deshmukh</p>
                <div className="mt-3 p-2.5 rounded-lg bg-black/20 text-xs space-y-1 text-slate-300">
                  <p className="flex justify-between"><span>Local Queue:</span> <b className="text-white">Active</b></p>
                  <p className="flex justify-between"><span>Local Patient Records:</span> <b className="text-white">Hospital Y Visits Only</b></p>
                  <p className="flex justify-between"><span>Staff Scoped:</span> <b className="text-teal-300">SDH Staff</b></p>
                </div>
              </div>
            </div>

            {/* Explanatory data flow banner */}
            <div className="p-3 rounded-xl bg-white/10 border border-white/10 text-xs text-slate-300 space-y-1">
              <p className="font-semibold text-white flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-teal-400" /> Patient Transfer Data Isolation Rule:
              </p>
              <p>
                When a patient moves from <b>Hospital X</b> to <b>Hospital Y</b>, the Hospital Y local node reads the patient's card and records the new visit in Hospital Y's isolated datastore. Hospital X maintains its own local audit log, while the <b>Central Master Server</b> updates the patient's global timeline and cross-facility referrals without leaking internal staff logs.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <SectionCard title="Connectivity" icon={<Wifi className="w-4 h-4" />}>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="flex items-center gap-2">
                    <Wifi className="w-4 h-4 text-emerald-600" />
                    <span className="text-sm font-semibold text-emerald-700">Online & Synchronized</span>
                  </div>
                  <span className="text-xs text-emerald-600">All edge nodes connected</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2">
                    <CloudOff className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-semibold text-slate-600">Offline Fallback</span>
                  </div>
                  <span className="text-xs text-slate-500">IndexedDB Local Buffer Active</span>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Synchronization" icon={<RefreshCw className="w-4 h-4" />}>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Last Central Sync</span>
                  <span className="text-sm font-semibold text-slate-900">Just now</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Pending Edge Operations</span>
                  <span className="text-sm font-semibold text-emerald-600">0</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Sync Failures</span>
                  <span className="text-sm font-semibold text-emerald-600">0</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Cross-Hospital Conflict Resolution</span>
                  <span className="text-sm font-semibold text-slate-900">Auto CRDT / Vector Clock</span>
                </div>
              </div>
            </SectionCard>
          </div>

          <SectionCard title="System Overview" icon={<Server className="w-4 h-4" />}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 text-center">
                <p className="text-2xl font-bold text-slate-900">{patients.length}</p>
                <p className="text-xs text-slate-500">Patients (Global)</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 text-center">
                <p className="text-2xl font-bold text-slate-900">{staff.length}</p>
                <p className="text-xs text-slate-500">Staff & Admins</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 text-center">
                <p className="text-2xl font-bold text-slate-900">{DEMO_HOSPITALS.length}</p>
                <p className="text-xs text-slate-500">Connected Hospitals</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 text-center">
                <p className="text-2xl font-bold text-slate-900">{departments.length}</p>
                <p className="text-xs text-slate-500">Departments</p>
              </div>
            </div>
          </SectionCard>

          <div className="mt-4 rounded-xl p-4 bg-slate-900 text-white flex items-center gap-3">
            <Shield className="w-5 h-5 text-teal-400 flex-shrink-0" />
            <p className="text-sm font-medium">
              Admin monitors system health and sync status. Operational oversight only — no clinical data modification.
            </p>
          </div>
        </div>
      )}

      {/* === AUDIT TAB === */}
      {tab === 'audit' && (
        <div className="animate-fade-in-fast">
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Audit Trail ({audit.length})</h3>
              <button onClick={refetchAudit} className="btn-ghost text-xs text-brand-600">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    <th className="text-left px-5 py-3">Time</th>
                    <th className="text-left px-5 py-3">Staff</th>
                    <th className="text-left px-5 py-3">Operation</th>
                    <th className="text-left px-5 py-3">Patient</th>
                    <th className="text-left px-5 py-3">Device</th>
                    <th className="text-left px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {audit.map((a, i) => (
                    <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-4 text-sm font-mono text-slate-500">{a.time}</td>
                      <td className="px-5 py-4 text-sm font-medium text-slate-900">{a.staff}</td>
                      <td className="px-5 py-4 text-sm text-slate-700">{a.operation}</td>
                      <td className="px-5 py-4 text-sm font-mono text-slate-500">{a.patientId}</td>
                      <td className="px-5 py-4 text-sm text-slate-500">{a.device}</td>
                      <td className="px-5 py-4">
                        <StatusBadge variant={a.status === 'Synced' ? 'green' : a.status === 'Completed' ? 'teal' : a.status === 'Reviewed' ? 'blue' : 'amber'}>
                          {a.status}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// === Add Staff Form ===
function AddStaffForm({ onAdd, onCancel }: { onAdd: (acc: Omit<StaffAccount, 'id' | 'createdAt'>) => Promise<void>; onCancel: () => void }) {
  const { staffSignUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [staffId, setStaffId] = useState('');
  const [role, setRole] = useState<Exclude<UserRole, 'patient'>>('nurse');
  const [hospitalId, setHospitalId] = useState(DEMO_HOSPITALS[0].id);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('nurse123');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const roles: { id: Exclude<UserRole, 'patient'>; label: string }[] = [
    { id: 'nurse', label: 'Nurse' },
    { id: 'doctor', label: 'Doctor' },
    { id: 'pharmacist', label: 'Pharmacist' },
    { id: 'staff', label: 'Staff' },
    { id: 'admin', label: 'Hospital Administrator' },
  ];

  const selectedHosp = DEMO_HOSPITALS.find((h) => h.id === hospitalId) || DEMO_HOSPITALS[0];

  const handleRoleChange = (newRole: Exclude<UserRole, 'patient'>) => {
    setRole(newRole);
    if (!password || password.endsWith('123')) {
      setPassword(`${newRole}123`);
    }
  };

  const handleSubmit = async () => {
    if (!fullName.trim() || !staffId.trim()) return;
    setSubmitting(true);
    try {
      const finalEmail = email.trim() || `${staffId.toLowerCase().replace(/[^a-z0-9]/g, '')}@phc.gov.in`;
      const finalPass = password.trim() || `${role}123`;
      const finalDesig = designation.trim() || (roles.find((r) => r.id === role)?.label ?? 'Staff');

      // Create Firebase Auth user
      try {
        await staffSignUp(finalEmail, finalPass, {
          fullName: fullName.trim(),
          staffId: staffId.trim(),
          role,
          phone: phone.trim() || '9876543000',
          phcName: selectedHosp.name,
          designation: finalDesig,
        });
      } catch (authErr) {
        console.warn('Staff auth registration note:', authErr);
      }

      await onAdd({
        fullName: fullName.trim(),
        staffId: staffId.trim(),
        role,
        email: finalEmail,
        phone: phone.trim(),
        designation: finalDesig,
        hospitalId: selectedHosp.id,
        hospitalName: selectedHosp.name,
        active: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card p-5 mb-4 border-brand-200 animate-scale-in">
      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4">
        Register New Staff Member / Administrator
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Full Name</label>
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Dr. Meera Iyer" className="input-field text-sm" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Staff / Admin ID</label>
          <input value={staffId} onChange={(e) => setStaffId(e.target.value)} placeholder="PHC-DOC-008" className="input-field text-sm font-mono" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Role</label>
          <select value={role} onChange={(e) => handleRoleChange(e.target.value as Exclude<UserRole, 'patient'>)} className="input-field text-sm">
            {roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Assigned Hospital / PHC</label>
          <select value={hospitalId} onChange={(e) => setHospitalId(e.target.value)} className="input-field text-sm">
            {DEMO_HOSPITALS.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.code})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Designation</label>
          <input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="General Physician" className="input-field text-sm" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Login Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="meera@phc.gov.in" className="input-field text-sm" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Initial Password</label>
          <input
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="e.g. doctor123"
            className="input-field text-sm font-mono"
          />
          <p className="text-[10px] text-slate-400 mt-0.5">Staff can change their password after signing in.</p>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Phone</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543215" className="input-field text-sm" />
        </div>
      </div>
      <div className="flex gap-3 mt-4">
        <button
          onClick={handleSubmit}
          className="btn-primary flex items-center gap-2"
          disabled={!fullName.trim() || !staffId.trim() || submitting}
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />} Create Account & Login
        </button>
        <button onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </div>
  );
}

// === Add Ward Form ===
function AddWardForm({ onAdd, onCancel }: { onAdd: (w: Omit<Ward, 'id'>) => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('General');
  const [totalBeds, setTotalBeds] = useState(10);
  const [occupiedBeds, setOccupiedBeds] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await onAdd({ name: name.trim(), type: type.trim() || 'General', totalBeds, occupiedBeds, status: occupiedBeds >= totalBeds ? 'full' : 'available' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card p-5 mb-4 border-brand-200 animate-scale-in">
      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4">Add New Ward</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Ward Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="General Ward C" className="input-field text-sm" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Type</label>
          <input value={type} onChange={(e) => setType(e.target.value)} placeholder="General" className="input-field text-sm" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Total Beds</label>
          <input type="number" value={totalBeds} onChange={(e) => setTotalBeds(Number(e.target.value))} className="input-field text-sm" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Occupied Beds</label>
          <input type="number" value={occupiedBeds} onChange={(e) => setOccupiedBeds(Number(e.target.value))} className="input-field text-sm" />
        </div>
      </div>
      <div className="flex gap-3 mt-4">
        <button
          onClick={handleSubmit}
          className="btn-primary flex items-center gap-2"
          disabled={!name.trim() || submitting}
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Add Ward
        </button>
        <button onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </div>
  );
}

// === Add Department Form ===
function AddDeptForm({ onAdd, onCancel }: { onAdd: (d: Omit<Department, 'id'>) => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [head, setHead] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await onAdd({ name: name.trim(), head: head.trim() || 'TBD', status: 'active' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card p-5 mb-4 border-brand-200 animate-scale-in">
      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4">Add New Department</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Department Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Dermatology" className="input-field text-sm" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1 block">Department Head</label>
          <input value={head} onChange={(e) => setHead(e.target.value)} placeholder="Dr. Name" className="input-field text-sm" />
        </div>
      </div>
      <div className="flex gap-3 mt-4">
        <button
          onClick={handleSubmit}
          className="btn-primary flex items-center gap-2"
          disabled={!name.trim() || submitting}
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Add Department
        </button>
        <button onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </div>
  );
}
