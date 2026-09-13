import { useState, useEffect } from 'react';
import {
  HeartPulse,
  LogOut,
  FileText,
  Clock,
  Pill,
  Activity,
  AlertCircle,
  Syringe,
  Send,
  Lock,
  Phone,
  Loader2,
  Check,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import HealthCard from '@/components/HealthCard';
import { InfoRow, StatusBadge } from '@/components/ui';
import { MEDICAL_HISTORY, DEMO_PATIENT, ALL_DEMO_PATIENTS } from '@/data/demoData';
import { getMedicationsForPatient, getPrescriptionsForPatient, getReferralsForPatient, getPatientById, getAllAudit } from '@/data/patientStore';
import { useAuth } from '@/lib/auth';
import type { Patient, MedicationEntry, Prescription, Referral, AuditEntry } from '@/types';

interface PatientRecordScreenProps {
  patientId: string;
  onLogout: () => void;
}

export default function PatientRecordScreen({ patientId, onLogout }: PatientRecordScreenProps) {
  const { changePassword } = useAuth();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [recentMeds, setRecentMeds] = useState<MedicationEntry[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'prescriptions' | 'referrals' | 'visits' | 'security'>('overview');

  // Change password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordChanging, setPasswordChanging] = useState(false);

  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess(false);
    if (!newPassword) {
      setPasswordError('Please enter a new password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }
    setPasswordChanging(true);
    try {
      const res = await changePassword(newPassword);
      if (res.error) {
        setPasswordError(res.error);
      } else {
        setPasswordSuccess(true);
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPasswordSuccess(false), 4000);
      }
    } finally {
      setPasswordChanging(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      setLoading(true);
      try {
        let p = patientId ? await getPatientById(patientId) : null;
        if (!p) {
          p = ALL_DEMO_PATIENTS.find((dp) => dp.id === patientId || dp.cardId === patientId) || DEMO_PATIENT;
        }
        if (cancelled) return;
        setPatient(p);
        if (p) {
          try {
            const [meds, rx, refs, allAud] = await Promise.all([
              getMedicationsForPatient(p.id, 5).catch(() => []),
              getPrescriptionsForPatient(p.id).catch(() => []),
              getReferralsForPatient(p.id).catch(() => []),
              getAllAudit().catch(() => []),
            ]);
            if (!cancelled) {
              setRecentMeds(meds || []);
              setPrescriptions(rx || []);
              setReferrals(refs || []);
              setAuditEntries((allAud || []).filter((a) => a.patientId === p.id).slice(0, 5));
            }
          } catch (innerErr) {
            console.warn('Subcollection loading non-fatal error:', innerErr);
          }
        }
      } catch (err) {
        console.error('Failed to load patient record', err);
        if (!cancelled) {
          setPatient(DEMO_PATIENT);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, [patientId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="card p-8 text-center max-w-sm flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
          <p className="text-sm font-medium text-slate-600">Loading health record...</p>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="card p-8 text-center max-w-sm">
          <AlertCircle className="w-12 h-12 text-teal-600 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-2">Patient Record</h2>
          <p className="text-sm text-slate-500 mb-4">Click below to load your demo health record.</p>
          <div className="flex flex-col gap-2">
            <button onClick={() => setPatient(DEMO_PATIENT)} className="btn-primary bg-teal-600 hover:bg-teal-700">
              Load Demo Record
            </button>
            <button onClick={onLogout} className="btn-secondary justify-center"><LogOut className="w-4 h-4" /> Sign Out</button>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: Activity },
    { id: 'prescriptions' as const, label: 'Prescriptions', icon: Pill },
    { id: 'referrals' as const, label: 'Referrals', icon: Send },
    { id: 'visits' as const, label: 'Visit History', icon: Clock },
    { id: 'security' as const, label: 'Password & Security', icon: Lock },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center">
            <HeartPulse className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-black leading-tight">
              <span className="text-black">Medi</span><span className="text-emerald-600">Guide</span> <span className="text-xs text-slate-500 font-semibold">Patient Portal</span>
            </p>
            <p className="text-xs text-slate-400">My Health Record — Confidential</p>
          </div>
        </div>
        <button onClick={onLogout} className="btn-ghost text-slate-600">
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </header>

      <div className="max-w-3xl mx-auto p-4 lg:p-6 animate-fade-in">
        {/* Health card */}
        <div className="flex justify-center mb-6">
          <HealthCard patientName={patient.name} patientId={patient.id} cardId={patient.cardId} />
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Prescriptions', value: String(prescriptions.length), icon: Pill, color: 'text-teal-600', bg: 'bg-teal-50' },
            { label: 'Active Rx', value: String(prescriptions.filter((p) => p.status === 'active').length), icon: Syringe, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Referrals', value: String(referrals.length), icon: Send, color: 'text-brand-600', bg: 'bg-brand-50' },
            { label: 'Medications', value: String(recentMeds.length), icon: Activity, color: 'text-slate-600', bg: 'bg-slate-100' },
          ].map((s, i) => (
            <div key={i} className="card p-4">
              <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
                <s.icon className={`w-4 h-4 ${s.color}`} />
              </div>
              <p className="text-xl font-bold text-slate-900">{s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Tab navigation */}
        <div className="flex gap-1 p-1 rounded-xl bg-slate-100 mb-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === tab.id ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" /> {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Personal Details</h3>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1">
                <InfoRow label="Full Name" value={patient.name} />
                <InfoRow label="Patient ID" value={patient.id} mono />
                <InfoRow label="Age" value={String(patient.age)} />
                <InfoRow label="Gender" value={patient.gender} />
                <InfoRow label="Blood Group" value={patient.bloodGroup} />
                <InfoRow label="Card ID" value={patient.cardId} mono />
                {patient.village && <InfoRow label="Village" value={patient.village} />}
                {patient.phone && <InfoRow label="Phone" value={patient.phone} />}
              </div>
            </div>

            {patient.allergies && patient.allergies !== 'None known' && (
              <div className="rounded-2xl p-4 bg-red-50 border border-red-200 flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                <div>
                  <p className="text-sm font-bold text-red-900">Known Allergy: {patient.allergies}</p>
                  <p className="text-xs text-red-600">Always inform healthcare providers of this allergy.</p>
                </div>
              </div>
            )}

            <div className="card p-5">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Medical History</h3>
              </div>
              <div className="space-y-3">
                {MEDICAL_HISTORY.map((h, i) => (
                  <div key={i} className="flex items-start gap-3 px-4 py-3 rounded-xl bg-slate-50">
                    <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0">
                      <AlertCircle className="w-4 h-4 text-teal-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{h.label}</p>
                      <p className="text-xs text-slate-500">{h.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {patient.emergencyContactName && (
              <div className="card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Phone className="w-4 h-4 text-teal-600" />
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Emergency Contact</h3>
                </div>
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-50">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{patient.emergencyContactName}</p>
                    {patient.emergencyContactPhone && (
                      <p className="text-sm font-mono text-slate-600 mt-0.5">{patient.emergencyContactPhone}</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* PRESCRIPTIONS TAB */}
        {activeTab === 'prescriptions' && (
          <div className="space-y-4">
            {prescriptions.length === 0 ? (
              <div className="card p-8 text-center">
                <Pill className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-700 mb-1">No prescriptions yet</p>
                <p className="text-xs text-slate-500">Prescriptions created by your doctor will appear here.</p>
              </div>
            ) : (
              prescriptions.map((rx) => (
                <div key={rx.id} className="card p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${rx.status === 'active' ? 'bg-teal-50' : 'bg-slate-100'}`}>
                        <Pill className={`w-5 h-5 ${rx.status === 'active' ? 'text-teal-600' : 'text-slate-400'}`} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{rx.medicationName}</p>
                        <p className="text-xs text-slate-500">{rx.dosage} &middot; {rx.route}</p>
                      </div>
                    </div>
                    <StatusBadge variant={rx.status === 'active' ? 'green' : rx.status === 'dispensed' ? 'blue' : 'gray'}>
                      {rx.status}
                    </StatusBadge>
                  </div>
                  {rx.instructions && (
                    <div className="px-4 py-3 rounded-xl bg-slate-50 mb-3">
                      <p className="text-xs text-slate-500 mb-1">Instructions</p>
                      <p className="text-sm text-slate-700">{rx.instructions}</p>
                    </div>
                  )}
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span>Prescribed by {rx.doctorName}</span>
                    <span>&middot;</span>
                    <Clock className="w-3 h-3" />
                    <span>{new Date(rx.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </div>
                </div>
              ))
            )}
            <div className="rounded-2xl p-4 bg-teal-50 border border-teal-200 flex items-center gap-3">
              <Lock className="w-5 h-5 text-teal-600 flex-shrink-0" />
              <p className="text-sm text-teal-800">Prescriptions are created by authorized doctors only. This is a read-only view.</p>
            </div>
          </div>
        )}

        {/* REFERRALS TAB */}
        {activeTab === 'referrals' && (
          <div className="space-y-4">
            {referrals.length === 0 ? (
              <div className="card p-8 text-center">
                <Send className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-700 mb-1">No referrals yet</p>
                <p className="text-xs text-slate-500">If your doctor refers you to another facility, it will appear here.</p>
              </div>
            ) : (
              referrals.map((ref) => (
                <div key={ref.id} className="card p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
                        <Send className="w-5 h-5 text-brand-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{ref.referredTo}</p>
                        <p className="text-xs font-mono text-slate-400">{ref.id}</p>
                      </div>
                    </div>
                    <StatusBadge variant={ref.status === 'accepted' ? 'green' : ref.status === 'awaiting' ? 'amber' : 'gray'}>
                      {ref.status}
                    </StatusBadge>
                  </div>
                  <div className="px-4 py-3 rounded-xl bg-slate-50 mb-3">
                    <p className="text-xs text-slate-500 mb-1">Reason</p>
                    <p className="text-sm text-slate-700">{ref.reason}</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span>By {ref.doctorName}</span>
                    <span>&middot;</span>
                    <Clock className="w-3 h-3" />
                    <span>{new Date(ref.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* VISIT HISTORY TAB */}
        {activeTab === 'visits' && (
          <div className="space-y-4">
            {recentMeds.length === 0 && auditEntries.length === 0 ? (
              <div className="card p-8 text-center">
                <Clock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-700 mb-1">No visit history yet</p>
                <p className="text-xs text-slate-500">Your visit records will appear here after your first appointment.</p>
              </div>
            ) : (
              <>
                {recentMeds.length > 0 && (
                  <div className="card p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <Syringe className="w-4 h-4 text-teal-600" />
                      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Medications Administered</h3>
                    </div>
                    <div className="space-y-3">
                      {recentMeds.map((med) => (
                        <div key={med.id} className="flex items-start gap-3 px-4 py-3 rounded-xl bg-slate-50">
                          <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0">
                            <Pill className="w-4 h-4 text-teal-600" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-semibold text-slate-900">{med.medicationName}</p>
                              <span className="text-xs font-mono text-slate-400">
                                {new Date(med.administeredAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">{med.dosage} &middot; {med.route}</p>
                            <p className="text-xs text-slate-400 mt-0.5">Given by {med.administeredBy}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {auditEntries.length > 0 && (
                  <div className="card p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <Clock className="w-4 h-4 text-teal-600" />
                      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Recent Operations</h3>
                    </div>
                    <div className="space-y-2">
                      {auditEntries.map((a, i) => (
                        <div key={i} className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                              <FileText className="w-4 h-4 text-slate-500" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{a.operation}</p>
                              <p className="text-xs text-slate-400 font-mono">{a.operationId}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-slate-400 font-mono">{a.time}</span>
                            <StatusBadge variant={a.status === 'Pending' ? 'amber' : 'green'}>{a.status}</StatusBadge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* SECURITY TAB */}
        {activeTab === 'security' && (
          <div className="space-y-4 animate-fade-in-fast">
            <div className="card p-6">
              <div className="flex items-center gap-2 mb-4">
                <KeyRound className="w-5 h-5 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  Account Security & Password
                </h3>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 mb-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Patient ID</span>
                  <span className="text-xs font-mono font-bold text-slate-800">{patient.id}</span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Card ID</span>
                  <span className="text-xs font-mono font-bold text-teal-700">{patient.cardId}</span>
                </div>
              </div>

              {passwordSuccess && (
                <div className="rounded-xl p-3 mb-4 bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800 animate-fade-in-fast">
                  <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Password updated successfully! You can now use your new password.</span>
                </div>
              )}

              {passwordError && (
                <div className="rounded-xl p-3 mb-4 bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-700 animate-fade-in-fast">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5 block">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password (min. 6 chars)"
                      className="input-field pl-10 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5 block">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="input-field pl-10 text-sm"
                    />
                  </div>
                </div>

                <button
                  onClick={handleChangePassword}
                  disabled={passwordChanging || !newPassword}
                  className="btn-primary w-full py-2.5 bg-teal-600 hover:bg-teal-700 flex items-center justify-center gap-2 text-sm disabled:opacity-40"
                >
                  {passwordChanging ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  Change Password
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 rounded-2xl p-4 bg-teal-50 border border-teal-200 flex items-center gap-3">
          <Lock className="w-5 h-5 text-teal-600 flex-shrink-0" />
          <p className="text-sm text-teal-800">
            This is a read-only view of your health record. Any clinical changes must be made by authorized healthcare staff during your visit.
          </p>
        </div>
      </div>
    </div>
  );
}
