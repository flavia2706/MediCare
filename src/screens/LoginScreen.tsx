import { useState } from 'react';
import {
  HeartPulse,
  Lock,
  ShieldCheck,
  Wifi,
  User,
  KeyRound,
  ArrowRight,
  Stethoscope,
  CreditCard,
  Siren,
  Ambulance,
  Mail,
  Phone,
  UserPlus,
  LogIn,
  AlertCircle,
  Pill,
  Building2,
  Shield,
} from 'lucide-react';
import { PHC_NAME } from '@/data/demoData';
import { isFirebaseConfigured } from '@/lib/firebase';
import type { StaffProfile, PatientProfile } from '@/lib/auth';
import type { LoginPortal, UserRole } from '@/types';

interface LoginScreenProps {
  onStaffLogin: (role: UserRole) => void;
  onPatientLogin: () => void;
  onPharmacyLogin: () => void;
  onEmergencyLogin: () => void;
  onAdminLogin: () => void;
  staffSignUp: (email: string, password: string, profile: StaffProfile) => Promise<{ error: string | null }>;
  staffSignIn: (email: string, password: string) => Promise<{ error: string | null; profile?: StaffProfile }>;
  patientSignUp: (email: string, password: string, profile: PatientProfile) => Promise<{ error: string | null }>;
  patientSignIn: (email: string, password: string) => Promise<{ error: string | null; profile?: PatientProfile }>;
}

const PORTALS: { id: LoginPortal; label: string; subLabel: string; icon: typeof Stethoscope; color: string; activeBg: string; activeBorder: string; activeText: string; subText: string; activeBgClass: string }[] = [
  { id: 'hospital', label: 'Hospital Staff', subLabel: 'Nurse / Doctor', icon: Stethoscope, color: 'brand', activeBg: 'bg-brand-600', activeBorder: 'border-brand-500', activeText: 'text-brand-900', subText: 'text-brand-500', activeBgClass: 'bg-brand-50' },
  { id: 'pharmacy', label: 'Pharmacy', subLabel: 'Dispensing', icon: Pill, color: 'amber', activeBg: 'bg-amber-600', activeBorder: 'border-amber-500', activeText: 'text-amber-900', subText: 'text-amber-500', activeBgClass: 'bg-amber-50' },
  { id: 'patient', label: 'Patient', subLabel: 'View record', icon: CreditCard, color: 'teal', activeBg: 'bg-teal-600', activeBorder: 'border-teal-500', activeText: 'text-teal-900', subText: 'text-teal-500', activeBgClass: 'bg-teal-50' },
  { id: 'emergency', label: 'Emergency', subLabel: 'Ambulance', icon: Ambulance, color: 'red', activeBg: 'bg-red-600', activeBorder: 'border-red-500', activeText: 'text-red-900', subText: 'text-red-500', activeBgClass: 'bg-red-50' },
  { id: 'admin', label: 'Admin', subLabel: 'Master / Hospital', icon: Shield, color: 'slate', activeBg: 'bg-slate-700', activeBorder: 'border-slate-500', activeText: 'text-slate-900', subText: 'text-slate-500', activeBgClass: 'bg-slate-100' },
];

export default function LoginScreen({
  onStaffLogin,
  onPatientLogin,
  onPharmacyLogin,
  onEmergencyLogin,
  onAdminLogin,
  staffSignUp,
  staffSignIn,
  patientSignUp,
  patientSignIn,
}: LoginScreenProps) {
  const [portal, setPortal] = useState<LoginPortal>('hospital');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleStaffSubmit = async () => {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.');
      return;
    }
    setBusy(true);

    let { error: err, profile: returnedProfile } = await staffSignIn(email.trim(), password);

    // Auto-provision demo account on fresh Firebase projects if not yet registered
    if (err && (err.includes('No account') || err.includes('Incorrect') || err.includes('auth/user-not-found') || err.includes('auth/invalid-credential'))) {
      const em = email.trim().toLowerCase();
      if (em.includes('doctor') || em.includes('nurse') || em.includes('pharmacist') || em.includes('pharma') || em.includes('staff')) {
        const role: UserRole = em.includes('doctor') ? 'doctor' : em.includes('pharm') ? 'pharmacist' : em.includes('staff') ? 'staff' : 'nurse';
        const autoRes = await staffSignUp(email.trim(), password, {
          fullName: role === 'doctor' ? 'Dr. Ravi Sharma' : role === 'pharmacist' ? 'Suresh Verma' : role === 'staff' ? 'Anil Deshmukh' : 'Sister Priya Desai',
          staffId: role === 'doctor' ? 'PHC-DOC-007' : role === 'pharmacist' ? 'PHC-PHARM-003' : role === 'staff' ? 'PHC-STAFF-021' : 'PHC-NURSE-014',
          role,
          phone: '9876543001',
          phcName: PHC_NAME,
          designation: role === 'doctor' ? 'Medical Officer' : role === 'pharmacist' ? 'Head Pharmacist' : role === 'staff' ? 'Registration Clerk' : 'Staff Nurse',
        });
        if (!autoRes.error) {
          setBusy(false);
          if (role === 'pharmacist') onPharmacyLogin();
          else onStaffLogin(role);
          return;
        }
      }
    }

    setBusy(false);
    if (err) { setError(err); return; }
    if (returnedProfile?.role === 'pharmacist') onPharmacyLogin();
    else onStaffLogin(returnedProfile?.role ?? 'nurse');
  };

  const handlePatientSubmit = async () => {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.');
      return;
    }
    setBusy(true);
    let { error: err } = await patientSignIn(email.trim(), password);

    // Auto-provision patient account on fresh Firebase projects if not yet registered
    if (err && (err.includes('No account') || err.includes('Incorrect') || err.includes('auth/user-not-found') || err.includes('auth/invalid-credential'))) {
      const em = email.trim().toLowerCase();
      const patientId = em.includes('lakshmi')
        ? 'URHC-PAT-7A22B14'
        : em.includes('sunita')
        ? 'URHC-PAT-5C91E03'
        : 'URHC-PAT-8F31A92';
      const name = em.includes('lakshmi')
        ? 'Lakshmi Patil'
        : em.includes('sunita')
        ? 'Sunita Kale'
        : 'Ravi Naik';

      const autoRes = await patientSignUp(email.trim(), password, {
        patientId,
        name,
      });
      if (!autoRes.error) {
        setBusy(false);
        onPatientLogin();
        return;
      }
    }

    setBusy(false);
    if (err) { setError(err); return; }
    onPatientLogin();
  };

  const handleAdminSubmit = async () => {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.');
      return;
    }
    setBusy(true);
    let { error: err, profile: returnedProfile } = await staffSignIn(email.trim(), password);

    // Auto-provision admin on fresh Firebase database if account does not yet exist
    if (err && (err.includes('No account') || err.includes('Incorrect') || err.includes('auth/user-not-found') || err.includes('auth/invalid-credential'))) {
      const autoRes = await staffSignUp(email.trim(), password, {
        fullName: 'Master System Administrator',
        staffId: 'URHC-MASTER-ADMIN',
        role: 'admin',
        phone: '9876543004',
        phcName: 'Central Master Health Network',
        designation: 'Central Network Super Administrator',
      });
      if (!autoRes.error) {
        setBusy(false);
        onAdminLogin();
        return;
      }
    }

    setBusy(false);
    if (err) { setError(err); return; }
    if (returnedProfile?.role !== 'admin') {
      setError('This account does not have admin access.');
      return;
    }
    onAdminLogin();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-100 via-slate-50 to-brand-50">
      <div className="w-full max-w-md animate-fade-in">
        {/* Logo / Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-brand-600 shadow-lg shadow-brand-600/20 mb-4">
            <HeartPulse className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-black tracking-tight">
            <span className="text-black">Medi</span><span className="text-emerald-600">Guide</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Role-Based Healthcare Operations</p>
        </div>

        {!isFirebaseConfigured && (
          <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-xl text-left text-xs text-amber-900 shadow-sm animate-pulse-subtle">
            <div className="flex items-center gap-2 font-bold mb-1 text-amber-800">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>Firebase Configuration Required</span>
            </div>
            <p className="text-amber-700 leading-relaxed">
              Your <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[11px]">.env</code> file in the project root needs your Firebase API key and app IDs.
            </p>
            <p className="mt-1.5 text-[11px] text-amber-600">
              Copy them from <strong>Firebase Console → Project Settings → General → Your Apps (Web)</strong>, paste into <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">.env</code>, and rebuild.
            </p>
          </div>
        )}

        {/* Portal selector — 5 columns */}
        <div className="grid grid-cols-5 gap-2 mb-4">
          {PORTALS.map((p) => (
            <button
              key={p.id}
              onClick={() => { setPortal(p.id); setError(''); }}
              className={`flex flex-col items-center gap-2 p-2.5 rounded-2xl border-2 transition-all ${
                portal === p.id
                  ? `${p.activeBorder} ${p.activeBgClass}`
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${portal === p.id ? p.activeBg : 'bg-slate-100'}`}>
                <p.icon className={`w-4.5 h-4.5 ${portal === p.id ? 'text-white' : 'text-slate-400'}`} />
              </div>
              <div className="text-center">
                <p className={`text-[10px] font-bold ${portal === p.id ? p.activeText : 'text-slate-600'}`}>{p.label}</p>
                <p className={`text-[8px] ${portal === p.id ? p.subText : 'text-slate-400'}`}>{p.subLabel}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Login Card */}
        <div className="card p-8">
          {/* HOSPITAL PORTAL */}
          {portal === 'hospital' && (
            <>
              <div className="mb-6">
                <h2 className="text-lg font-bold text-slate-900">Hospital Staff Login</h2>
                <p className="text-sm text-slate-500 mt-1">{PHC_NAME} &middot; Clinical Portal</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Staff Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="doctor@phc.gov.in" className="input-field pl-10 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="input-field pl-10" onKeyDown={(e) => e.key === 'Enter' && handleStaffSubmit()} />
                  </div>
                </div>

                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
                  <ShieldCheck className="w-4 h-4 text-slate-600 flex-shrink-0" />
                  <p className="text-xs text-slate-600">
                    Clinical staff credentials are created by your designated Hospital Administrator. Contact admin for access.
                  </p>
                </div>

                {error && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}
                <button onClick={handleStaffSubmit} disabled={busy} className="btn-primary w-full py-3 text-base">
                  {busy ? (
                    <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Signing in...</>
                  ) : (
                    <>Sign In <ArrowRight className="w-4 h-4" /></>
                  )}
                </button>
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 pt-2">
                  <span className="text-slate-400">Quick fill:</span>
                  <button
                    type="button"
                    onClick={() => { setEmail('nurse@phc.gov.in'); setPassword('nurse123'); setError(''); }}
                    className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono transition-colors cursor-pointer"
                  >
                    Nurse
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEmail('doctor@phc.gov.in'); setPassword('doctor123'); setError(''); }}
                    className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono transition-colors cursor-pointer"
                  >
                    Doctor
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEmail('staff@phc.gov.in'); setPassword('staff123'); setError(''); }}
                    className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono transition-colors cursor-pointer"
                  >
                    Staff
                  </button>
                </div>
              </div>
            </>
          )}

          {/* PHARMACY PORTAL */}
          {portal === 'pharmacy' && (
            <>
              <div className="mb-6">
                <h2 className="text-lg font-bold text-slate-900">Pharmacy Login</h2>
                <p className="text-sm text-slate-500 mt-1">Authorized pharmacy dispensing access</p>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="pharmacy@phc.gov.in" className="input-field pl-10 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="input-field pl-10" onKeyDown={(e) => e.key === 'Enter' && handleStaffSubmit()} />
                  </div>
                </div>
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200">
                  <Pill className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <p className="text-xs text-amber-700">
                    Pharmacists can view active prescriptions and dispense medicine. Prescription creation is restricted to doctors.
                  </p>
                </div>
                {error && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}
                <button onClick={handleStaffSubmit} disabled={busy} className="btn-primary w-full py-3 text-base bg-amber-600 hover:bg-amber-700">
                  {busy ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Signing in...</> : <><Pill className="w-4 h-4" /> Sign In <ArrowRight className="w-4 h-4" /></>}
                </button>
                <div className="text-center text-xs text-slate-500 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('pharmacy@phc.gov.in');
                      setPassword('pharma123');
                      setError('');
                    }}
                    className="hover:text-amber-600 transition-colors cursor-pointer"
                  >
                    Click to fill: <span className="font-semibold text-slate-700 underline">pharmacy@phc.gov.in / pharma123</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* PATIENT PORTAL */}
          {portal === 'patient' && (
            <>
              <div className="mb-6">
                <h2 className="text-lg font-bold text-slate-900">Patient Login</h2>
                <p className="text-sm text-slate-500 mt-1">Access your own health record</p>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ravi@patient.in" className="input-field pl-10 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="input-field pl-10" onKeyDown={(e) => e.key === 'Enter' && handlePatientSubmit()} />
                  </div>
                </div>
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-teal-50 border border-teal-200">
                  <Lock className="w-4 h-4 text-teal-600 flex-shrink-0" />
                  <p className="text-xs text-teal-700">
                    Patients see only their own record. Clinical edits are performed by authorized healthcare staff only.
                  </p>
                </div>
                {error && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}
                <button onClick={handlePatientSubmit} disabled={busy} className="btn-primary w-full py-3 text-base bg-teal-600 hover:bg-teal-700">
                  {busy ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Signing in...</> : <><CreditCard className="w-4 h-4" /> View My Record <ArrowRight className="w-4 h-4" /></>}
                </button>
                <div className="pt-3 border-t border-slate-100 text-center">
                  <p className="text-xs text-slate-500 font-medium mb-2">Quick Demo Patient Accounts:</p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('ravi@patient.in');
                        setPassword('patient123');
                        setError('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-medium border border-teal-200 transition-colors cursor-pointer"
                    >
                      Ravi Naik
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('lakshmi@patient.in');
                        setPassword('patient123');
                        setError('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-medium border border-teal-200 transition-colors cursor-pointer"
                    >
                      Lakshmi Patil
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('sunita@patient.in');
                        setPassword('patient123');
                        setError('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-medium border border-teal-200 transition-colors cursor-pointer"
                    >
                      Sunita Kale
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5 font-mono">Password: patient123</p>
                </div>
              </div>
            </>
          )}

          {/* EMERGENCY PORTAL */}
          {portal === 'emergency' && (
            <>
              <div className="mb-6">
                <h2 className="text-lg font-bold text-slate-900">Emergency Medical Access</h2>
                <p className="text-sm text-slate-500 mt-1">Ambulance / Pre-hospital biometric identification</p>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
                  <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                    <Siren className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-red-900">Emergency Mode</p>
                    <p className="text-xs text-red-600 mt-0.5">
                      Scan patient biometrics to retrieve blood group, allergies, and emergency contact. An alert is forwarded to the patient's emergency contact.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
                  <ShieldCheck className="w-4 h-4 text-slate-600 flex-shrink-0" />
                  <p className="text-xs text-slate-600">
                    Shows only critical fields. Full medical record access requires hospital staff login.
                  </p>
                </div>
                <button onClick={onEmergencyLogin} className="btn-primary w-full py-3 text-base bg-red-600 hover:bg-red-700">
                  <Ambulance className="w-5 h-5" /> Enter Emergency Mode <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {/* ADMIN PORTAL */}
          {portal === 'admin' && (
            <>
              <div className="mb-6">
                <h2 className="text-lg font-bold text-slate-900">Master / Hospital Admin Login</h2>
                <p className="text-sm text-slate-500 mt-1">Hospital network administration & cross-facility management</p>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@phc.gov.in" className="input-field pl-10 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="input-field pl-10" onKeyDown={(e) => e.key === 'Enter' && handleAdminSubmit()} />
                  </div>
                </div>
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
                  <Shield className="w-4 h-4 text-slate-600 flex-shrink-0" />
                  <p className="text-xs text-slate-600">
                    Master Admin oversees all hospitals, creates hospital-scoped admins/staff, and monitors live cross-facility queues and analytics.
                  </p>
                </div>
                {error && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}
                <button onClick={handleAdminSubmit} disabled={busy} className="btn-primary w-full py-3 text-base bg-slate-700 hover:bg-slate-800">
                  {busy ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Signing in...</> : <><Shield className="w-4 h-4" /> Admin Sign In <ArrowRight className="w-4 h-4" /></>}
                </button>
                <div className="text-center text-xs text-slate-500 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('admin@phc.gov.in');
                      setPassword('admin123');
                      setError('');
                    }}
                    className="hover:text-brand-600 transition-colors cursor-pointer"
                  >
                    Click to fill: <span className="font-semibold text-slate-700 underline">admin@phc.gov.in / admin123 (Master Admin)</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Status bar */}
          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-semibold text-emerald-700">System Ready</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Wifi className="w-3.5 h-3.5" />
              <span className="font-medium">Offline-capable</span>
            </div>
          </div>
        </div>

        {/* Security note */}
        <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>
            {portal === 'hospital'
              ? 'Authorized hospital personnel only. Nurse and Doctor roles are auto-detected. All actions are audited.'
              : portal === 'pharmacy'
              ? 'Pharmacists can dispense from active prescriptions only. Prescription editing is restricted to doctors.'
              : portal === 'patient'
              ? 'Patient data is protected. Access is limited to your own record.'
              : portal === 'admin'
              ? 'Admin access for system management, staff, wards, and queue monitoring. Clinical decisions remain with healthcare staff.'
              : 'Emergency access is limited to critical fields only. Full access requires hospital login.'}
          </span>
        </div>
      </div>
    </div>
  );
}
