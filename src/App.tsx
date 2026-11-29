import { useState, useCallback } from 'react';
import {
  LayoutDashboard,
  Users,
  Clock,
  Send,
  Pill,
  RefreshCw,
  FileText,
  ScanLine,
  HeartPulse,
  Menu,
  X,
  UserPlus,
  Search,
  UserCircle,
  LogOut,
  Stethoscope,
  Briefcase,
  Building2,
  Activity,
  BarChart3,
  BookOpen,
  FlaskConical,
} from 'lucide-react';
import type { ScreenId, Patient, UserRole } from '@/types';
import EmergencyScreen from '@/screens/EmergencyScreen';
import LoginScreen from '@/screens/LoginScreen';
import DashboardScreen from '@/screens/DashboardScreen';
import NFCScreen from '@/screens/NFCScreen';
import RecordScreen from '@/screens/RecordScreen';
import SymptomScreen, { type SymptomData } from '@/screens/SymptomScreen';
import PriorityScreen from '@/screens/PriorityScreen';
import PrescriptionScreen from '@/screens/PrescriptionScreen';
import OfflineScreen from '@/screens/OfflineScreen';
import OfflineUpdateScreen from '@/screens/OfflineUpdateScreen';
import ConflictScreen from '@/screens/ConflictScreen';
import RestoredScreen from '@/screens/RestoredScreen';
import AuditScreen from '@/screens/AuditScreen';
import QRScreen from '@/screens/QRScreen';
import StoryScreen from '@/screens/StoryScreen';
import QueueScreen from '@/screens/QueueScreen';
import ReferralsScreen from '@/screens/ReferralsScreen';
import PharmacyScreen from '@/screens/PharmacyScreen';
import SyncScreen from '@/screens/SyncScreen';
import PatientRecordScreen from '@/screens/PatientRecordScreen';
import RegisterPatientScreen from '@/screens/RegisterPatientScreen';
import SearchPatientScreen from '@/screens/SearchPatientScreen';
import PatientListScreen from '@/screens/PatientListScreen';
import MedicationScreen from '@/screens/MedicationScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import AdminDashboardScreen from '@/screens/AdminDashboardScreen';
import HybridHealthGuideScreen from '@/screens/HybridHealthGuideScreen';
import EvaluateScreen from '@/screens/EvaluateScreen';
import { ConnectivityIndicator } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { updateQueueStatus, getQueueEntryForPatient, addAuditEntry } from '@/data/patientStore';

type Portal = 'hospital' | 'pharmacy' | 'patient' | 'emergency' | 'admin' | null;

// Nav items for each role
const NURSE_NAV: { id: ScreenId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'nfc', label: 'Identify (NFC)', icon: ScanLine },
  { id: 'patients', label: 'Patient List', icon: Users },
  { id: 'register', label: 'Register', icon: UserPlus },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'queue', label: 'Queue', icon: Clock },
  { id: 'sync', label: 'Sync', icon: RefreshCw },
  { id: 'audit', label: 'Audit', icon: FileText },
  { id: 'profile', label: 'Profile', icon: UserCircle },
  { id: 'hybrid-health-guide', label: 'Health Guide AI', icon: BookOpen },
  { id: 'evaluate', label: 'AI Evaluation', icon: FlaskConical },
];

const DOCTOR_NAV: { id: ScreenId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'nfc', label: 'Identify (NFC)', icon: ScanLine },
  { id: 'patients', label: 'Patient List', icon: Users },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'queue', label: 'Queue', icon: Clock },
  { id: 'referrals', label: 'Referrals', icon: Send },
  { id: 'sync', label: 'Sync', icon: RefreshCw },
  { id: 'audit', label: 'Audit', icon: FileText },
  { id: 'profile', label: 'Profile', icon: UserCircle },
  { id: 'hybrid-health-guide', label: 'Health Guide AI', icon: BookOpen },
  { id: 'evaluate', label: 'AI Evaluation', icon: FlaskConical },
];

const PHARMACY_NAV = [
  { id: 'pharmacy' as ScreenId, label: 'Dispensing', icon: Pill },
  { id: 'audit' as ScreenId, label: 'Audit', icon: FileText },
  { id: 'profile' as ScreenId, label: 'Profile', icon: UserCircle },
];

const STAFF_NAV: { id: ScreenId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'nfc', label: 'Identify (NFC)', icon: ScanLine },
  { id: 'patients', label: 'Patient List', icon: Users },
  { id: 'register', label: 'Register', icon: UserPlus },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'queue', label: 'Queue', icon: Clock },
  { id: 'sync', label: 'Sync', icon: RefreshCw },
  { id: 'audit', label: 'Audit', icon: FileText },
  { id: 'profile', label: 'Profile', icon: UserCircle },
  { id: 'hybrid-health-guide', label: 'Health Guide AI', icon: BookOpen },
  { id: 'evaluate', label: 'AI Evaluation', icon: FlaskConical },
];

export default function App() {
  const auth = useAuth();
  const [screen, setScreen] = useState<ScreenId>('dashboard');
  const [portal, setPortal] = useState<Portal>(null);
  const [identificationMethod, setIdentificationMethod] = useState<'nfc' | 'qr'>('nfc');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentPatient, setCurrentPatient] = useState<Patient | null>(null);
  const [triageData, setTriageData] = useState<SymptomData | null>(null);

  const navigate = (id: ScreenId) => { setScreen(id); setSidebarOpen(false); };

  const doLogout = () => {
    auth.signOut();
    setPortal(null);
    setScreen('dashboard');
    setCurrentPatient(null);
  };

  /** Handle patient identification from NFC/QR — resolves patient and manages doctor consultation state */
  const handlePatientIdentified = useCallback(async (patient: Patient, method: 'nfc' | 'qr') => {
    setIdentificationMethod(method);
    setCurrentPatient(patient);

    const staffProfile = auth.staffProfile;
    const role = staffProfile?.role ?? 'nurse';
    const staffId = staffProfile?.staffId ?? 'PHC-STAFF';
    const staffName = staffProfile?.fullName ?? 'Staff';

    if (role === 'doctor') {
      try {
        const entry = await getQueueEntryForPatient(patient.id);
        if (entry && entry.status === 'waiting') {
          await updateQueueStatus(patient.id, 'in-consultation', { assignedDoctor: staffName });
          await addAuditEntry({
            staff: staffId,
            device: 'PHC-TAB-02',
            operation: `Doctor ${method === 'nfc' ? 'NFC' : 'QR'} scan — moved to consultation`,
            patientId: patient.id,
            operationId: `OP-${Date.now()}`,
            status: 'Completed',
          });
        }
      } catch (err) {
        console.error('Failed to update queue for doctor scan:', err);
      }
    }

    setScreen('record');
  }, [auth.staffProfile]);

  // Loading
  if (auth.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // === EMERGENCY PORTAL (no auth needed) ===
  if (portal === 'emergency') {
    return <EmergencyScreen onLogout={() => setPortal(null)} />;
  }

  // === PATIENT PORTAL ===
  if (portal === 'patient') {
    const patientId = auth.patientProfile?.patientId || 'URHC-PAT-8F31A92';
    return (
      <PatientRecordScreen
        patientId={patientId}
        onLogout={doLogout}
      />
    );
  }

  // === NOT LOGGED IN ===
  if (!auth.user || portal === null) {
    return (
      <LoginScreen
        onStaffLogin={(loginRole: UserRole) => {
          if (loginRole === 'pharmacist') {
            setPortal('pharmacy');
            setScreen('pharmacy');
          } else if (loginRole === 'admin') {
            setPortal('admin');
            setScreen('admin');
          } else {
            setPortal('hospital');
            setScreen('dashboard');
          }
        }}
        onPharmacyLogin={() => { setPortal('pharmacy'); setScreen('pharmacy'); }}
        onPatientLogin={() => setPortal('patient')}
        onEmergencyLogin={() => setPortal('emergency')}
        onAdminLogin={() => { setPortal('admin'); setScreen('admin'); }}
        staffSignUp={auth.staffSignUp}
        staffSignIn={auth.staffSignIn}
        patientSignUp={auth.patientSignUp}
        patientSignIn={auth.patientSignIn}
      />
    );
  }

  const staffProfile = auth.staffProfile;
  const role = staffProfile?.role ?? 'nurse';
  const staffId = staffProfile?.staffId ?? 'PHC-STAFF';
  const staffName = staffProfile?.fullName ?? 'Staff';
  const connectivity: 'online' | 'offline' =
    screen === 'offline' || screen === 'offline-update' || screen === 'conflict' ? 'offline' : 'online';

  // === ADMIN PORTAL ===
  if (portal === 'admin' && role === 'admin') {
    const ADMIN_HEADER: Partial<Record<ScreenId, string>> = {
      admin: 'Admin Analytics & Overview',
      'admin-analytics': 'Live Hospital Analytics',
      'admin-patients': 'Patient Management',
      'admin-queue': 'Queue Management',
      'admin-staff': 'Staff Management',
      'admin-wards': 'Wards & Departments',
      'admin-system': 'System Overview',
      'admin-audit': 'Audit Logs',
      evaluate: 'Clinical AI Evaluation',
      register: 'Register New Patient',
      search: 'Search Patients',
      record: 'Patient Record',
      nfc: 'Identify Patient (NFC)',
      profile: 'My Profile',
    };
    const ADMIN_NAV: { id: ScreenId; label: string; icon: typeof LayoutDashboard }[] = [
      { id: 'admin-analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'admin-patients', label: 'Patients', icon: Users },
      { id: 'admin-queue', label: 'Queue', icon: Clock },
      { id: 'admin-staff', label: 'Staff', icon: Briefcase },
      { id: 'admin-wards', label: 'Wards & Depts', icon: Building2 },
      { id: 'admin-system', label: 'System', icon: Activity },
      { id: 'admin-audit', label: 'Audit', icon: FileText },
      { id: 'evaluate', label: 'AI Evaluation', icon: FlaskConical },
      { id: 'profile', label: 'Profile', icon: UserCircle },
    ];

    return (
      <div className="min-h-screen bg-slate-50 flex">
        <aside className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-white border-r border-slate-200 z-50 transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
          <div className="h-16 flex items-center gap-2.5 px-5 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-black leading-tight">
                <span className="text-black">Medi</span><span className="text-emerald-600">Guide</span> <span className="text-xs text-slate-500 font-semibold">Admin</span>
              </p>
              <p className="text-[10px] text-slate-400 leading-tight">System Management</p>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="ml-auto lg:hidden text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
          </div>
          <nav className="p-3 space-y-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 10rem)' }}>
            {ADMIN_NAV.map((item) => (
              <button key={item.id} onClick={() => navigate(item.id)} className={`nav-item w-full ${screen === item.id ? 'nav-item-active' : ''}`}>
                <item.icon className="w-4 h-4" /> {item.label}
              </button>
            ))}
          </nav>
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-100">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                <UserCircle className="w-5 h-5 text-slate-700" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-700 truncate">{staffName}</p>
                <p className="text-[10px] text-slate-400 truncate">{staffId}</p>
              </div>
              <button onClick={doLogout} className="text-slate-400 hover:text-red-500 transition-colors flex-shrink-0" title="Sign out"><LogOut className="w-4 h-4" /></button>
            </div>
          </div>
        </aside>
        {sidebarOpen && <div className="fixed inset-0 bg-slate-900/30 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-slate-500 hover:text-slate-700"><Menu className="w-5 h-5" /></button>
              <div>
                <p className="text-sm font-bold text-slate-900">{ADMIN_HEADER[screen] ?? 'Admin Portal'}</p>
                <p className="text-xs text-slate-400">{staffId} — Administrator</p>
              </div>
            </div>
            <ConnectivityIndicator status="online" />
          </header>
          <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
            {screen === 'profile' ? (
              <ProfileScreen profile={staffProfile} email={auth.user?.email ?? ''} onUpdate={auth.updateProfile} onSignOut={doLogout} />
            ) : screen === 'register' ? (
              <RegisterPatientScreen
                onOpenRecord={(p: Patient) => { setIdentificationMethod('nfc'); setCurrentPatient(p); setScreen('record'); }}
                connectivity={connectivity}
              />
            ) : screen === 'search' ? (
              <SearchPatientScreen
                onOpenRecord={(p: Patient) => { setIdentificationMethod('nfc'); setCurrentPatient(p); setScreen('record'); }}
                connectivity={connectivity}
              />
            ) : screen === 'record' ? (
              <RecordScreen
                onRecordSymptoms={() => setScreen('symptoms')}
                onRecordMedication={() => setScreen('medication')}
                onCreatePrescription={() => setScreen('prescription')}
                onCreateReferral={() => setScreen('referrals')}
                identificationMethod={identificationMethod}
                patient={currentPatient}
                role={role}
                staffId={staffId}
                staffName={staffName}
                onConsultationComplete={() => setScreen('admin-patients')}
              />
            ) : screen === 'nfc' ? (
              <NFCScreen
                onPatientIdentified={(p) => handlePatientIdentified(p, 'nfc')}
                onRecordMedication={(p) => { setIdentificationMethod('nfc'); setCurrentPatient(p); setScreen('medication'); }}
                onSwitchToQR={() => setScreen('qr')}
                connectivity={connectivity}
              />
            ) : screen === 'qr' ? (
              <QRScreen
                onPatientIdentified={(p) => handlePatientIdentified(p, 'qr')}
                onRecordMedication={(p) => { setIdentificationMethod('qr'); setCurrentPatient(p); setScreen('medication'); }}
                connectivity={connectivity}
              />
            ) : screen === 'evaluate' ? (
              <EvaluateScreen role={role} onBack={() => setScreen('dashboard')} />
            ) : screen === 'medication' ? (
              <MedicationScreen
                patient={currentPatient}
                onDone={() => setScreen('record')}
                onBack={() => setScreen('admin-patients')}
                staffId={staffId}
                staffName={staffName}
              />
            ) : (
              <AdminDashboardScreen
                adminName={staffName}
                adminId={staffId}
                activeTab={screen}
                onOpenPatientRecord={(p: Patient) => { setIdentificationMethod('nfc'); setCurrentPatient(p); setScreen('record'); }}
                onRegisterPatient={() => setScreen('register')}
                onSearchPatient={() => setScreen('search')}
              />
            )}
          </main>
        </div>
      </div>
    );
  }

  // === PHARMACY PORTAL ===
  if (portal === 'pharmacy') {
    return (
      <div className="min-h-screen bg-slate-50 flex">
        {/* Pharmacy sidebar */}
        <aside className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-white border-r border-slate-200 z-50 transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
          <div className="h-16 flex items-center gap-2.5 px-5 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg bg-amber-600 flex items-center justify-center">
              <Pill className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-black leading-tight">
                <span className="text-black">Medi</span><span className="text-emerald-600">Guide</span> <span className="text-xs text-slate-500 font-semibold">Pharmacy</span>
              </p>
              <p className="text-[10px] text-slate-400 leading-tight">Dispensing Portal</p>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="ml-auto lg:hidden text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
          </div>
          <nav className="p-3 space-y-1">
            {PHARMACY_NAV.map((item) => (
              <button key={item.id} onClick={() => navigate(item.id)} className={`nav-item w-full ${screen === item.id ? 'nav-item-active' : ''}`}>
                <item.icon className="w-4 h-4" /> {item.label}
              </button>
            ))}
          </nav>
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-100">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0"><UserCircle className="w-5 h-5 text-amber-600" /></div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-700 truncate">{staffName}</p>
                <p className="text-[10px] text-slate-400 truncate capitalize">{role}</p>
              </div>
              <button onClick={doLogout} className="text-slate-400 hover:text-red-500 transition-colors flex-shrink-0" title="Sign out"><LogOut className="w-4 h-4" /></button>
            </div>
          </div>
        </aside>
        {sidebarOpen && <div className="fixed inset-0 bg-slate-900/30 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-slate-500 hover:text-slate-700"><Menu className="w-5 h-5" /></button>
              <div>
                <p className="text-sm font-bold text-slate-900">Pharmacy Portal</p>
                <p className="text-xs text-slate-400">{staffId}</p>
              </div>
            </div>
            <ConnectivityIndicator status={connectivity} />
          </header>
          <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
            {screen === 'audit' ? (
              <AuditScreen onContinue={() => setScreen('pharmacy')} connectivity={connectivity} />
            ) : screen === 'profile' ? (
              <ProfileScreen profile={staffProfile} email={auth.user?.email ?? ''} onUpdate={auth.updateProfile} onSignOut={doLogout} />
            ) : (
              <PharmacyScreen connectivity={connectivity} pharmacistId={staffId} pharmacistName={staffName} onScanPatient={() => setScreen('nfc')} />
            )}
          </main>
        </div>
      </div>
    );
  }

  // === HOSPITAL PORTAL (nurse / doctor) ===
  const isNavActive = (navId: ScreenId): boolean => {
    if (screen === navId) return true;
    if (navId === 'dashboard' && (screen === 'offline' || screen === 'restored')) return true;
    if (navId === 'nfc' && screen === 'qr') return true;
    if (navId === 'patients' && ['record', 'symptoms', 'priority', 'medication', 'prescription'].includes(screen)) return true;
    if (navId === 'sync' && ['offline-update', 'conflict', 'restored'].includes(screen)) return true;
    if (navId === 'queue' && screen === 'priority') return true;
    return false;
  };

  const renderScreen = () => {
    switch (screen) {
      case 'dashboard':
        return (
          <DashboardScreen
            onIdentify={() => setScreen('nfc')}
            onNavigate={(s) => navigate(s as ScreenId)}
            connectivity={connectivity}
            lastSync="10:42 AM"
            role={role}
            staffName={staffName}
            staffId={staffId}
          />
        );
      case 'nfc':
        return (
          <NFCScreen
            onPatientIdentified={(p) => handlePatientIdentified(p, 'nfc')}
            onRecordMedication={(p) => { setIdentificationMethod('nfc'); setCurrentPatient(p); setScreen('medication'); }}
            onSwitchToQR={() => setScreen('qr')}
            connectivity={connectivity}
          />
        );
      case 'record':
        return (
          <RecordScreen
            onRecordSymptoms={() => setScreen('symptoms')}
            onRecordMedication={() => setScreen('medication')}
            onCreatePrescription={() => setScreen('prescription')}
            onCreateReferral={() => setScreen('referrals')}
            identificationMethod={identificationMethod}
            patient={currentPatient}
            role={role}
            staffId={staffId}
            staffName={staffName}
            onConsultationComplete={() => setScreen('dashboard')}
          />
        );
      case 'symptoms':
        return (
          <SymptomScreen
            onAssess={(data) => {
              setTriageData(data);
              setScreen('priority');
            }}
            patient={currentPatient}
            staffId={staffId}
            staffRole={role}
          />
        );
      case 'priority':
        return (
          <PriorityScreen
            onReview={() => setScreen('record')}
            onAddToQueue={() => setScreen('queue')}
            role={role}
            patient={currentPatient}
            staffId={staffId}
            staffName={staffName}
            symptomData={triageData}
          />
        );
      case 'prescription':
        if (role !== 'doctor') {
          return (
            <div className="animate-fade-in">
              <div className="card p-8 text-center">
                <p className="text-sm text-slate-500">Only doctors can create prescriptions.</p>
                <button onClick={() => setScreen('record')} className="btn-primary mt-4">Back to Record</button>
              </div>
            </div>
          );
        }
        return (
          <PrescriptionScreen
            patient={currentPatient}
            doctorId={staffId}
            doctorName={staffName}
            onDone={() => setScreen('record')}
            onBack={() => setScreen('record')}
          />
        );
      case 'offline':
        return <OfflineScreen onIdentify={() => setScreen('offline-update')} onNavigate={(s) => navigate(s as ScreenId)} lastSync="10:42 AM" />;
      case 'offline-update':
        return <OfflineUpdateScreen onContinue={() => setScreen('conflict')} />;
      case 'conflict':
        return <ConflictScreen onContinue={() => setScreen('restored')} />;
      case 'restored':
        return <RestoredScreen onContinue={() => setScreen('audit')} />;
      case 'audit':
        return <AuditScreen onContinue={() => setScreen('story')} connectivity={connectivity} />;
      case 'qr':
        return (
          <QRScreen
            onPatientIdentified={(p) => handlePatientIdentified(p, 'qr')}
            onRecordMedication={(p) => { setIdentificationMethod('qr'); setCurrentPatient(p); setScreen('medication'); }}
            connectivity={connectivity}
          />
        );
      case 'story':
        return <StoryScreen onRestart={doLogout} />;
      case 'queue':
        return <QueueScreen connectivity={connectivity} onIdentify={() => setScreen('nfc')} />;
      case 'referrals':
        return (
          <ReferralsScreen
            connectivity={connectivity}
            onIdentify={() => setScreen('nfc')}
            role={role}
            doctorId={staffId}
            doctorName={staffName}
          />
        );
      case 'pharmacy':
        return (
          <PharmacyScreen
            connectivity={connectivity}
            pharmacistId={staffId}
            pharmacistName={staffName}
            onScanPatient={() => setScreen('nfc')}
          />
        );
      case 'sync':
        return <SyncScreen connectivity={connectivity} onContinue={() => setScreen('restored')} />;
      case 'patients':
        return (
          <PatientListScreen
            onOpenRecord={(p: Patient) => { setIdentificationMethod('nfc'); setCurrentPatient(p); setScreen('record'); }}
            role={role}
          />
        );
      case 'register':
        return (
          <RegisterPatientScreen
            onOpenRecord={(p: Patient) => { setIdentificationMethod('nfc'); setCurrentPatient(p); setScreen('record'); }}
            connectivity={connectivity}
          />
        );
      case 'search':
        return (
          <SearchPatientScreen
            onOpenRecord={(p: Patient) => { setIdentificationMethod('nfc'); setCurrentPatient(p); setScreen('record'); }}
            connectivity={connectivity}
          />
        );
      case 'medication':
        return (
          <MedicationScreen
            patient={currentPatient}
            onDone={() => setScreen('record')}
            onBack={() => setScreen('dashboard')}
            staffId={staffId}
            staffName={staffName}
          />
        );
      case 'profile':
        return <ProfileScreen profile={staffProfile} email={auth.user?.email ?? ''} onUpdate={auth.updateProfile} onSignOut={doLogout} />;
      case 'hybrid-health-guide':
        return <HybridHealthGuideScreen />;
      case 'evaluate':
        return <EvaluateScreen role={role} onBack={() => setScreen('dashboard')} />;
      default:
        return (
          <DashboardScreen
            onIdentify={() => setScreen('nfc')}
            onNavigate={(s) => navigate(s as ScreenId)}
            connectivity={connectivity}
            lastSync="10:42 AM"
            role={role}
            staffName={staffName}
            staffId={staffId}
          />
        );
    }
  };

  const roleColor = role === 'doctor' ? 'bg-teal-600' : role === 'nurse' ? 'bg-brand-600' : role === 'staff' ? 'bg-slate-600' : 'bg-amber-600';
  const RoleHeaderIcon = role === 'doctor' ? Stethoscope : role === 'nurse' ? HeartPulse : role === 'staff' ? Briefcase : Pill;
  const portalLabel = role === 'doctor' ? 'Doctor Portal' : role === 'nurse' ? 'Nurse Portal' : role === 'staff' ? 'Staff Portal' : 'Pharmacy Portal';
  const activeNav = role === 'doctor' ? DOCTOR_NAV : role === 'staff' ? STAFF_NAV : NURSE_NAV;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-white border-r border-slate-200 z-50 transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-slate-100">
          <div className={`w-8 h-8 rounded-lg ${roleColor} flex items-center justify-center`}>
            <RoleHeaderIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-black leading-tight">
              <span className="text-black">Medi</span><span className="text-emerald-600">Guide</span>
            </p>
            <p className="text-[10px] text-slate-400 leading-tight">{portalLabel}</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="ml-auto lg:hidden text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>

        <nav className="p-3 space-y-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 10rem)' }}>
          {activeNav.map((item) => (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`nav-item w-full ${isNavActive(item.id) ? 'nav-item-active' : ''}`}
            >
              <item.icon className="w-4 h-4" /> {item.label}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-100">
          <div className="flex items-center gap-2 mb-2">
            <div className={`w-8 h-8 rounded-lg ${roleColor === 'bg-teal-600' ? 'bg-teal-50' : 'bg-brand-50'} flex items-center justify-center flex-shrink-0`}>
              <UserCircle className={`w-5 h-5 ${role === 'doctor' ? 'text-teal-600' : 'text-brand-600'}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-700 truncate">{staffName}</p>
              <p className="text-[10px] text-slate-400 truncate capitalize">{role} — {staffId}</p>
            </div>
            <button onClick={doLogout} className="text-slate-400 hover:text-red-500 transition-colors flex-shrink-0" title="Sign out"><LogOut className="w-4 h-4" /></button>
          </div>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 bg-slate-900/30 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-slate-500 hover:text-slate-700"><Menu className="w-5 h-5" /></button>
            <div>
              <p className="text-sm font-bold text-slate-900">{portalLabel} — Rural PHC</p>
              <p className="text-xs text-slate-400 capitalize">{staffId} — {role}</p>
            </div>
          </div>
          <ConnectivityIndicator status={connectivity} />
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">{renderScreen()}</main>
      </div>

      {screen !== 'story' && (
        <button
          onClick={() => setScreen('story')}
          className="fixed bottom-4 right-4 lg:bottom-6 lg:right-6 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold shadow-lg hover:bg-slate-800 transition-all active:scale-95"
        >
          <HeartPulse className="w-4 h-4 text-teal-400" /> System Story
        </button>
      )}
    </div>
  );
}
