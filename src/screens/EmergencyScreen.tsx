import { useState, useEffect } from 'react';
import {
  Siren,
  Fingerprint,
  Loader2,
  CheckCircle2,
  Droplet,
  AlertTriangle,
  Phone,
  User,
  MapPin,
  Clock,
  ArrowRight,
  RotateCcw,
  ShieldCheck,
  HeartPulse,
  Ambulance,
  Pill,
  Bell,
} from 'lucide-react';
import { ScreenHeader, StatusBadge } from '@/components/ui';
import { DEMO_PATIENT } from '@/data/demoData';
import { getAllPatients, getMedicationsForPatient } from '@/data/patientStore';
import type { Patient, MedicationEntry } from '@/types';

interface EmergencyScreenProps {
  onLogout: () => void;
}

type Phase = 'idle' | 'scanning' | 'verifying' | 'matched';
type AlertStatus = 'not-sent' | 'sending' | 'sent' | 'failed';

export default function EmergencyScreen({ onLogout }: EmergencyScreenProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [recentMeds, setRecentMeds] = useState<MedicationEntry[]>([]);
  const [alertStatus, setAlertStatus] = useState<AlertStatus>('not-sent');
  const [alertTime, setAlertTime] = useState('');

  useEffect(() => {
    if (phase === 'scanning') {
      setScanProgress(0);
      const interval = setInterval(() => {
        setScanProgress((prev) => {
          if (prev >= 100) { clearInterval(interval); return 100; }
          return prev + 5;
        });
      }, 40);
      const t = setTimeout(() => setPhase('verifying'), 2200);
      return () => { clearTimeout(t); clearInterval(interval); };
    }
    if (phase === 'verifying') {
      let cancelled = false;
      const runVerification = async () => {
        try {
          const patients = await getAllPatients();
          const biometricPatients = patients.filter((p) => p.biometricVerified);
          const matched = biometricPatients[0] ?? DEMO_PATIENT;
          const meds = await getMedicationsForPatient(matched.id, 3);
          if (!cancelled) {
            setPatient(matched);
            setRecentMeds(meds);
            setPhase('matched');
            setAlertStatus('not-sent');
            if (matched.emergencyContactPhone) {
              setAlertStatus('sending');
              setTimeout(() => {
                if (!cancelled) {
                  setAlertStatus('sent');
                  setAlertTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }));
                }
              }, 1500);
            }
          }
        } catch (err) {
          console.error('Emergency verification error', err);
          if (!cancelled) {
            setPatient(DEMO_PATIENT);
            setPhase('matched');
          }
        }
      };
      const t = setTimeout(runVerification, 1200);
      return () => {
        cancelled = true;
        clearTimeout(t);
      };
    }
  }, [phase]);

  const handleReset = () => {
    setPhase('idle');
    setPatient(null);
    setScanProgress(0);
    setAlertStatus('not-sent');
    setAlertTime('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-slate-50 to-orange-50">
      {/* Emergency header bar */}
      <div className="bg-red-600 text-white">
        <div className="max-w-5xl mx-auto px-4 lg:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
              <Ambulance className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">Emergency Medical Access</p>
              <p className="text-[10px] text-red-100 leading-tight">Ambulance / Pre-hospital</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              <span className="text-xs font-semibold">Active</span>
            </div>
            <button onClick={onLogout} className="text-xs font-semibold text-red-100 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/10">Exit</button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-4 lg:p-6">
        {/* Biometric scan section */}
        {phase !== 'matched' && (
          <div className="animate-fade-in">
            <ScreenHeader title="Biometric Patient Identification" subtitle="Scan patient fingerprint via Aadhaar to retrieve critical medical data">
              <StatusBadge variant="red" icon={<Siren className="w-3.5 h-3.5" />}>Emergency Mode</StatusBadge>
            </ScreenHeader>

            <div className="card p-8 lg:p-12">
              <div className="flex flex-col items-center justify-center text-center">
                {phase === 'idle' && (
                  <>
                    <div className="relative mb-8" style={{ width: 128, height: 128 }}>
                      <div className="w-32 h-32 rounded-3xl bg-red-50 border-2 border-dashed border-red-200 flex items-center justify-center">
                        <Fingerprint className="w-14 h-14 text-red-400" />
                      </div>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">Scan Patient Biometrics</h3>
                    <p className="text-sm text-slate-500 max-w-md mb-8">
                      Place the patient's finger on the biometric scanner. The system will match their fingerprint against Aadhaar-linked records and display critical medical information. An emergency alert will be sent to the patient's emergency contact.
                    </p>
                    <button onClick={() => setPhase('scanning')} className="btn-primary py-3 px-8 text-base bg-red-600 hover:bg-red-700">
                      <Fingerprint className="w-5 h-5" /> Start Biometric Scan
                    </button>
                    <div className="grid grid-cols-3 gap-4 mt-10 w-full max-w-lg">
                      <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-50">
                        <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center"><Droplet className="w-4.5 h-4.5 text-red-600" /></div>
                        <p className="text-xs font-semibold text-slate-700 text-center">Blood Group</p>
                      </div>
                      <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-50">
                        <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center"><AlertTriangle className="w-4.5 h-4.5 text-amber-600" /></div>
                        <p className="text-xs font-semibold text-slate-700 text-center">Allergies</p>
                      </div>
                      <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-50">
                        <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center"><Bell className="w-4.5 h-4.5 text-emerald-600" /></div>
                        <p className="text-xs font-semibold text-slate-700 text-center">Auto Alert Sent</p>
                      </div>
                    </div>
                  </>
                )}

                {phase === 'scanning' && (
                  <>
                    <div className="w-32 h-32 rounded-3xl bg-red-50 border-2 border-red-300 flex items-center justify-center mb-8">
                      <Fingerprint className="w-14 h-14 text-red-500 animate-pulse" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">Scanning Fingerprint...</h3>
                    <p className="text-sm text-slate-500 mb-6">Reading biometric data via Aadhaar</p>
                    <div className="w-full max-w-xs">
                      <div className="h-2 bg-red-100 rounded-full overflow-hidden">
                        <div className="h-full bg-red-500 rounded-full transition-all duration-75" style={{ width: `${scanProgress}%` }} />
                      </div>
                      <p className="text-xs text-slate-400 mt-2 font-mono">{scanProgress}%</p>
                    </div>
                  </>
                )}

                {phase === 'verifying' && (
                  <>
                    <div className="w-32 h-32 rounded-3xl bg-red-50 border-2 border-red-300 flex items-center justify-center mb-8">
                      <Loader2 className="w-14 h-14 text-red-500 animate-spin" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">Matching Biometric...</h3>
                    <p className="text-sm text-slate-500">Searching Aadhaar-linked health records</p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Patient matched — critical data display */}
        {phase === 'matched' && patient && (
          <div className="animate-fade-in space-y-4">
            {/* Success banner */}
            <div className="card p-5 bg-emerald-50 border-emerald-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-emerald-900">Patient Identified</h3>
                  <p className="text-sm text-emerald-700">Biometric match confirmed via Aadhaar. Critical data ready for hospital handoff.</p>
                </div>
                <button onClick={handleReset} className="btn-secondary flex-shrink-0"><RotateCcw className="w-4 h-4" /> New Scan</button>
              </div>
            </div>

            {/* Emergency Alert Panel */}
            <div className={`card p-5 border-2 ${alertStatus === 'sent' ? 'border-emerald-300 bg-emerald-50' : alertStatus === 'sending' ? 'border-amber-300 bg-amber-50' : alertStatus === 'failed' ? 'border-red-300 bg-red-50' : 'border-slate-200'}`}>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${alertStatus === 'sent' ? 'bg-emerald-100' : alertStatus === 'sending' ? 'bg-amber-100' : 'bg-slate-100'}`}>
                    {alertStatus === 'sending' ? <Loader2 className="w-5 h-5 text-amber-600 animate-spin" /> : alertStatus === 'sent' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <Bell className="w-5 h-5 text-slate-500" />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">Emergency Contact Alert</p>
                    {alertStatus === 'not-sent' && !patient.emergencyContactPhone && (
                      <p className="text-xs text-slate-500">No emergency contact on file for this patient.</p>
                    )}
                    {alertStatus === 'not-sent' && patient.emergencyContactPhone && (
                      <p className="text-xs text-slate-500">
                        Alert to: {patient.emergencyContactName || 'Not recorded'} ({patient.emergencyContactPhone})
                      </p>
                    )}
                    {alertStatus === 'sending' && <p className="text-xs text-amber-700">Auto-forwarding SMS alert to {patient.emergencyContactName}...</p>}
                    {alertStatus === 'sent' && (
                      <p className="text-xs text-emerald-700">
                        Alert auto-forwarded to {patient.emergencyContactName} at {alertTime}. They have been notified of the emergency.
                      </p>
                    )}
                  </div>
                </div>
                {alertStatus === 'not-sent' && !patient?.emergencyContactPhone && (
                  <span className="text-xs text-slate-400 italic">No emergency contact on file</span>
                )}
                {alertStatus === 'sent' && (
                  <StatusBadge variant="green" icon={<CheckCircle2 className="w-3.5 h-3.5" />}>Auto-sent</StatusBadge>
                )}
              </div>
            </div>

            {/* Patient identity */}
            <div className="card p-6">
              <div className="flex items-center gap-4 mb-5">
                <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center">
                  <User className="w-7 h-7 text-red-600" />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-slate-900">{patient.name}</h2>
                  <p className="text-sm font-mono text-slate-500 mt-0.5">{patient.id}</p>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-xs text-slate-500">Age {patient.age}</span>
                    <span className="w-1 h-1 rounded-full bg-slate-300" />
                    <span className="text-xs text-slate-500">{patient.gender}</span>
                    {patient.village && (
                      <><span className="w-1 h-1 rounded-full bg-slate-300" /><span className="text-xs text-slate-500 flex items-center gap-1"><MapPin className="w-3 h-3" />{patient.village}</span></>
                    )}
                  </div>
                </div>
                <div className="hidden sm:flex flex-col items-end gap-1">
                  <span className="text-xs text-slate-400 flex items-center gap-1"><Clock className="w-3 h-3" />{new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium"><ShieldCheck className="w-3 h-3" /> Verified</span>
                </div>
              </div>
            </div>

            {/* Critical data cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="card p-5 border-l-4 border-l-red-500">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center"><Droplet className="w-5 h-5 text-red-600" /></div>
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Blood Group</h3>
                </div>
                <p className="text-4xl font-bold text-red-600 mb-1">{patient.bloodGroup}</p>
                <p className="text-xs text-slate-500">Critical for transfusion</p>
              </div>

              <div className="card p-5 border-l-4 border-l-amber-500">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center"><AlertTriangle className="w-5 h-5 text-amber-600" /></div>
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Allergies</h3>
                </div>
                {patient.allergies && patient.allergies !== 'None known' ? (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <p className="text-sm font-bold text-amber-800">{patient.allergies}</p>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">None recorded</p>
                )}
                <p className="text-xs text-slate-500 mt-2">Alert hospital pharmacy</p>
              </div>

              <div className="card p-5 border-l-4 border-l-emerald-500">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center"><Phone className="w-5 h-5 text-emerald-600" /></div>
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Emergency Contact</h3>
                </div>
                <p className="text-base font-bold text-slate-900 mb-0.5">{patient.emergencyContactName || 'Not recorded'}</p>
                <p className="text-sm font-mono font-semibold text-emerald-700">{patient.emergencyContactPhone || '—'}</p>
                {alertStatus === 'sent' && (
                  <div className="mt-2 flex items-center gap-1 text-xs text-emerald-600 font-medium">
                    <CheckCircle2 className="w-3 h-3" /> Alert sent at {alertTime}
                  </div>
                )}
              </div>
            </div>

            {/* Medical history snapshot */}
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-4">
                <HeartPulse className="w-5 h-5 text-slate-400" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Relevant Medical History</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50">
                  <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
                  <div><p className="text-sm font-semibold text-slate-900">Hypertension</p><p className="text-xs text-slate-500">Diagnosed 2019, managed</p></div>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50">
                  <div className="w-2 h-2 rounded-full bg-amber-500 mt-1.5 flex-shrink-0" />
                  <div><p className="text-sm font-semibold text-slate-900">Type 2 Diabetes</p><p className="text-xs text-slate-500">Diagnosed 2021, oral medication</p></div>
                </div>
                {patient.allergies && patient.allergies !== 'None known' && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-100">
                    <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
                    <div><p className="text-sm font-semibold text-slate-900">{patient.allergies} Allergy</p><p className="text-xs text-slate-500">Severe — avoid all {patient.allergies}-based medications</p></div>
                  </div>
                )}
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50">
                  <div className="w-2 h-2 rounded-full bg-slate-400 mt-1.5 flex-shrink-0" />
                  <div><p className="text-sm font-semibold text-slate-900">Last Visit</p><p className="text-xs text-slate-500">14 Aug 2026 — Routine follow-up</p></div>
                </div>
              </div>
            </div>

            {/* Recent medications */}
            {recentMeds.length > 0 && (
              <div className="card p-5 border-l-4 border-l-teal-500">
                <div className="flex items-center gap-2 mb-4">
                  <Pill className="w-5 h-5 text-teal-600" />
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Recent Medications</h3>
                  <span className="text-xs text-slate-400">(Last 3)</span>
                </div>
                <div className="space-y-3">
                  {recentMeds.map((med) => (
                    <div key={med.id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50">
                      <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0"><Pill className="w-4 h-4 text-teal-600" /></div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-bold text-slate-900">{med.medicationName}</p>
                          <span className="text-xs font-mono text-slate-400">{new Date(med.administeredAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{med.dosage} &middot; {med.route} &middot; {med.administeredBy}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-400 mt-3">Limited view — authorized emergency information only.</p>
              </div>
            )}

            {/* Hospital prep checklist */}
            <div className="card p-5 bg-blue-50 border-blue-200">
              <div className="flex items-center gap-2 mb-4">
                <Ambulance className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-bold text-blue-900 uppercase tracking-wide">Hospital Preparation Checklist</h3>
              </div>
              <div className="space-y-2.5">
                {[
                  `Notify blood bank: ${patient.bloodGroup} blood on standby`,
                  patient.allergies && patient.allergies !== 'None known' ? `Alert pharmacy: ${patient.allergies} allergy — prepare alternative medications` : 'No known medication allergies',
                  `Notify emergency contact: ${patient.emergencyContactName || 'Not recorded'} — ${alertStatus === 'sent' ? `auto-alert sent at ${alertTime}` : alertStatus === 'sending' ? 'sending...' : 'no contact on file'}`,
                  'Prepare ICU/ward bed based on presenting condition',
                  'Have diabetes and hypertension medication history ready',
                ].filter(Boolean).map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <div className="w-5 h-5 rounded-md bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                    <p className="text-sm text-blue-900 font-medium">{item as string}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button onClick={handleReset} className="btn-secondary flex-1"><RotateCcw className="w-4 h-4" /> New Scan</button>
              <button onClick={onLogout} className="btn-primary flex-1 bg-red-600 hover:bg-red-700"><ArrowRight className="w-4 h-4" /> End Emergency Session</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
