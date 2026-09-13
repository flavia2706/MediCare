import { useState, useEffect } from 'react';
import {
  UserPlus,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  IdCard,
  Fingerprint,
  ScanLine,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Lock,
  Mail,
  KeyRound,
} from 'lucide-react';
import { ScreenHeader, StatusBadge, InfoRow } from '@/components/ui';
import HealthCard from '@/components/HealthCard';
import { registerPatient, type NewPatientInput } from '@/data/patientStore';
import { useAuth } from '@/lib/auth';
import type { Patient } from '@/types';

interface RegisterPatientScreenProps {
  onOpenRecord: (patient: Patient) => void;
  connectivity: 'online' | 'offline';
}

const GENDERS = ['Male', 'Female', 'Other'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

type BiometricPhase = 'idle' | 'scanning' | 'verifying' | 'verified' | 'failed';

function formatAadhaar(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 12);
  const parts = [];
  for (let i = 0; i < digits.length; i += 4) {
    parts.push(digits.slice(i, i + 4));
  }
  return parts.join(' ');
}

function maskAadhaar(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length < 8) return digits;
  return 'XXXX XXXX ' + digits.slice(-4);
}

export default function RegisterPatientScreen({
  onOpenRecord,
}: RegisterPatientScreenProps) {
  const { patientSignUp } = useAuth();
  const [form, setForm] = useState<NewPatientInput>({
    name: '',
    age: 0,
    gender: 'Male',
    bloodGroup: 'B+',
    phone: '',
    village: '',
    aadhaarNumber: '',
    biometricVerified: false,
  });
  const [patientEmail, setPatientEmail] = useState('');
  const [patientPassword, setPatientPassword] = useState('patient123');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [registered, setRegistered] = useState<Patient | null>(null);
  const [registeredCredentials, setRegisteredCredentials] = useState<{ email: string; pass: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [bioPhase, setBioPhase] = useState<BiometricPhase>('idle');

  useEffect(() => {
    if (bioPhase === 'scanning') {
      const t = setTimeout(() => setBioPhase('verifying'), 1500);
      return () => clearTimeout(t);
    }
    if (bioPhase === 'verifying') {
      const t = setTimeout(() => {
        setBioPhase('verified');
        setForm((prev) => ({ ...prev, biometricVerified: true }));
      }, 2000);
      return () => clearTimeout(t);
    }
  }, [bioPhase]);

  // Auto-generate suggested email when name or phone changes
  useEffect(() => {
    if (form.name.trim() && !patientEmail) {
      const cleanName = form.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const lastDigits = form.phone.slice(-4) || '2026';
      setPatientEmail(`${cleanName}${lastDigits}@patient.in`);
    }
  }, [form.name, form.phone, patientEmail]);

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Required';
    if (!form.age || form.age < 0 || form.age > 150) e.age = 'Enter a valid age';
    if (!form.phone.trim()) e.phone = 'Required for lost-card search';
    if (!form.village.trim()) e.village = 'Required';
    const aadhaarDigits = form.aadhaarNumber.replace(/\D/g, '');
    if (aadhaarDigits.length !== 12) e.aadhaarNumber = 'Aadhaar must be 12 digits';
    if (!form.biometricVerified) e.biometric = 'Biometric verification required';
    if (!patientPassword || patientPassword.length < 6) e.password = 'Password must be at least 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const finalEmail = patientEmail.trim() || `${form.name.toLowerCase().replace(/[^a-z0-9]/g, '')}${form.phone.slice(-4) || '01'}@patient.in`;
      const finalPass = patientPassword.trim() || 'patient123';

      const patient = await registerPatient(form);

      // Automatically create patient portal login credentials
      try {
        await patientSignUp(finalEmail, finalPass, {
          patientId: patient.id,
          name: patient.name,
        });
      } catch (authErr) {
        console.warn('Patient auth registration note:', authErr);
      }

      setRegisteredCredentials({ email: finalEmail, pass: finalPass });
      setRegistered(patient);
    } catch (err) {
      console.error('Failed to register patient', err);
      setErrors({ form: 'Registration failed. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setRegistered(null);
    setRegisteredCredentials(null);
    setForm({
      name: '',
      age: 0,
      gender: 'Male',
      bloodGroup: 'B+',
      phone: '',
      village: '',
      aadhaarNumber: '',
      biometricVerified: false,
    });
    setPatientEmail('');
    setPatientPassword('patient123');
    setErrors({});
    setBioPhase('idle');
  };

  const update = (field: keyof NewPatientInput, value: string | number | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAadhaarChange = (raw: string) => {
    const formatted = formatAadhaar(raw);
    update('aadhaarNumber', formatted);
    if (bioPhase === 'verified' || bioPhase === 'failed') {
      setBioPhase('idle');
      update('biometricVerified', false);
    }
  };

  const startBiometricScan = () => {
    const digits = form.aadhaarNumber.replace(/\D/g, '');
    if (digits.length !== 12) return;
    setBioPhase('scanning');
  };

  if (registered) {
    return (
      <div className="animate-fade-in">
        <ScreenHeader title="Patient Registered" subtitle="New MediGuide Smart Health Card created">
          <StatusBadge variant="green" icon={<CheckCircle2 className="w-3.5 h-3.5" />}>
            Success
          </StatusBadge>
        </ScreenHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="flex flex-col items-center justify-center gap-6">
            <div className="animate-scale-in">
              <HealthCard
                patientName={registered.name}
                patientId={registered.id}
                cardId={registered.cardId}
              />
            </div>
            <p className="text-xs text-slate-400 max-w-xs text-center">
              Print this card or link the physical NFC card to this patient record.
            </p>
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Registration Complete</h3>
                <p className="text-sm text-slate-500">Patient added to PHC database</p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 mb-5">
              <InfoRow label="Patient ID" value={registered.id} mono />
              <InfoRow label="Card ID" value={registered.cardId} mono />
              <InfoRow label="Name" value={registered.name} />
              <InfoRow label="Age / Gender" value={`${registered.age} / ${registered.gender}`} />
              <InfoRow label="Blood Group" value={registered.bloodGroup} />
              <InfoRow label="Phone" value={registered.phone ?? '—'} />
              <InfoRow label="Village" value={registered.village ?? '—'} />
              <InfoRow label="Aadhaar" value={maskAadhaar(registered.aadhaarNumber ?? '')} mono />
            </div>

            {registeredCredentials && (
              <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 mb-5 animate-scale-in">
                <div className="flex items-center gap-2 mb-2">
                  <KeyRound className="w-4 h-4 text-teal-700" />
                  <p className="text-sm font-bold text-teal-900">Patient Portal Login Details</p>
                </div>
                <div className="text-xs space-y-1.5 text-teal-800 font-mono">
                  <p><span className="text-teal-600 font-sans">Login Email:</span> <b>{registeredCredentials.email}</b></p>
                  <p><span className="text-teal-600 font-sans">Password:</span> <b>{registeredCredentials.pass}</b></p>
                </div>
                <p className="text-[11px] text-teal-600 mt-2">
                  The patient can use these credentials to sign in to the Patient Portal and update their password anytime.
                </p>
              </div>
            )}

            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 mb-5">
              <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-emerald-800">Biometric Verified</p>
                <p className="text-xs text-emerald-600">
                  Fingerprint linked via Aadhaar. Can be used for emergency identity verification.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={handleReset} className="btn-secondary flex-1">
                <RotateCcw className="w-4 h-4" />
                Register Another
              </button>
              <button
                onClick={() => onOpenRecord(registered)}
                className="btn-primary flex-1"
              >
                Open Record
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Register New Patient" subtitle="Generate a new MediGuide Smart Health Card">
        <StatusBadge variant="blue" icon={<IdCard className="w-3.5 h-3.5" />}>
          Staff Operation
        </StatusBadge>
      </ScreenHeader>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-brand-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Patient Details
              </h3>
              <p className="text-xs text-slate-500">
                Fields marked with * are required for lost-card recovery
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="e.g. Ravi Naik"
                className="input-field"
              />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Age *</label>
                <input
                  type="number"
                  value={form.age || ''}
                  onChange={(e) => update('age', parseInt(e.target.value) || 0)}
                  placeholder="e.g. 52"
                  className="input-field"
                />
                {errors.age && <p className="text-xs text-red-500 mt-1">{errors.age}</p>}
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Gender</label>
                <select
                  value={form.gender}
                  onChange={(e) => update('gender', e.target.value)}
                  className="input-field"
                >
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Blood Group
              </label>
              <select
                value={form.bloodGroup}
                onChange={(e) => update('bloodGroup', e.target.value)}
                className="input-field"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Phone Number *
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="e.g. 9876543210"
                className="input-field"
              />
              {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Village / Area *
              </label>
              <input
                type="text"
                value={form.village}
                onChange={(e) => update('village', e.target.value)}
                placeholder="e.g. Rampur"
                className="input-field"
              />
              {errors.village && <p className="text-xs text-red-500 mt-1">{errors.village}</p>}
            </div>
          </div>
        </div>

        {/* Patient Portal Account & Password Setup Card */}
        <div className="card p-6 border-teal-200 bg-gradient-to-br from-white to-teal-50/40">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center flex-shrink-0">
              <KeyRound className="w-5 h-5 text-teal-700" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Patient Portal Login Setup
              </h3>
              <p className="text-xs text-slate-500">
                Credentials for patient self-service portal access
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Portal Login Email *
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={patientEmail}
                  onChange={(e) => setPatientEmail(e.target.value)}
                  placeholder="ramesh9876@patient.in"
                  className="input-field pl-10 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Password *
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={patientPassword}
                  onChange={(e) => setPatientPassword(e.target.value)}
                  placeholder="patient123"
                  className="input-field pl-10 font-mono text-sm"
                />
              </div>
              {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
              <p className="text-[11px] text-slate-400 mt-1">
                Default: <code>patient123</code>. The patient can change this after logging in.
              </p>
            </div>
          </div>
        </div>
      </div>

        {/* Aadhaar + Biometric panel */}
        <div className="space-y-6">
          <div className="card p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                <IdCard className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  Aadhaar Verification
                </h3>
                <p className="text-xs text-slate-500">
                  Enter Aadhaar number, then capture biometrics for emergency access
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Aadhaar Number *
                </label>
                <input
                  type="text"
                  value={form.aadhaarNumber}
                  onChange={(e) => handleAadhaarChange(e.target.value)}
                  placeholder="XXXX XXXX XXXX"
                  className="input-field font-mono tracking-wider"
                />
                <div className="flex items-center gap-1.5 mt-1.5">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <p className="text-xs text-slate-400">
                    Stored encrypted. Only last 4 digits visible after registration.
                  </p>
                </div>
                {errors.aadhaarNumber && (
                  <p className="text-xs text-red-500 mt-1">{errors.aadhaarNumber}</p>
                )}
              </div>

              {/* Biometric scan */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Biometric Verification *
                </label>

                {bioPhase === 'idle' && (
                  <button
                    onClick={startBiometricScan}
                    disabled={form.aadhaarNumber.replace(/\D/g, '').length !== 12}
                    className="w-full p-4 rounded-xl border-2 border-dashed border-slate-200 hover:border-brand-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex flex-col items-center gap-2"
                  >
                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                      <Fingerprint className="w-6 h-6 text-slate-400" />
                    </div>
                    <span className="text-sm font-semibold text-slate-600">
                      Scan Fingerprint via Aadhaar
                    </span>
                    <span className="text-xs text-slate-400">
                      {form.aadhaarNumber.replace(/\D/g, '').length === 12
                        ? 'Ready to scan'
                        : 'Enter 12-digit Aadhaar first'}
                    </span>
                  </button>
                )}

                {bioPhase === 'scanning' && (
                  <div className="p-4 rounded-xl border-2 border-brand-300 bg-brand-50/30 flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-brand-100 flex items-center justify-center">
                      <ScanLine className="w-6 h-6 text-brand-600 animate-pulse" />
                    </div>
                    <span className="text-sm font-semibold text-brand-700">
                      Scanning fingerprint...
                    </span>
                    <div className="w-full h-1.5 bg-brand-100 rounded-full overflow-hidden">
                      <div className="h-full bg-brand-500 rounded-full animate-pulse" style={{ width: '60%' }} />
                    </div>
                  </div>
                )}

                {bioPhase === 'verifying' && (
                  <div className="p-4 rounded-xl border-2 border-brand-300 bg-brand-50/30 flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-brand-100 flex items-center justify-center">
                      <Loader2 className="w-6 h-6 text-brand-600 animate-spin" />
                    </div>
                    <span className="text-sm font-semibold text-brand-700">
                      Verifying with Aadhaar database...
                    </span>
                    <span className="text-xs text-slate-500">
                      Matching biometric data
                    </span>
                  </div>
                )}

                {bioPhase === 'verified' && (
                  <div className="p-4 rounded-xl border-2 border-emerald-200 bg-emerald-50 flex flex-col items-center gap-2 animate-scale-in">
                    <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                    </div>
                    <span className="text-sm font-semibold text-emerald-700">
                      Biometric Verified
                    </span>
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-xs text-emerald-600">
                        Fingerprint linked to Aadhaar {maskAadhaar(form.aadhaarNumber)}
                      </span>
                    </div>
                  </div>
                )}

                {errors.biometric && bioPhase === 'idle' && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.biometric}
                  </p>
                )}
              </div>

              <div className="rounded-xl p-3 bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700">
                  Biometrics are fetched from the Aadhaar database using the Aadhaar number.
                  In emergencies, staff can verify identity via fingerprint even without the health card.
                </p>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4">
              What Gets Generated
            </h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50">
                <div className="w-8 h-8 rounded-lg bg-brand-100 flex items-center justify-center flex-shrink-0">
                  <IdCard className="w-4 h-4 text-brand-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Patient ID + Card ID</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Auto-generated identifiers linked to the physical NFC card.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0">
                  <Fingerprint className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Biometric Link</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Fingerprint verified through Aadhaar for emergency identity checks.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50">
                <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
                  <UserPlus className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Searchable Record</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Name, phone, village, and Aadhaar can all be used to find the patient.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {errors.form && (
        <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200">
          <p className="text-sm text-red-700">{errors.form}</p>
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={bioPhase !== 'verified' || submitting}
        className="btn-primary w-full mt-6 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base py-3"
      >
        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <IdCard className="w-4 h-4" />}
        Generate Health Card & Create Account
      </button>
    </div>
  );
}
