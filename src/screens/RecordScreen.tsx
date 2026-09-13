import { useState, useEffect } from 'react';
import {
  User,
  Clock,
  FileText,
  Heart,
  Accessibility,
  Siren,
  Lock,
  ArrowRight,
  Database,
  CheckCircle2,
  Fingerprint,
  Pill,
  Syringe,
  Stethoscope,
  AlertCircle,
  Send,
  Bed,
  Building2,
  X,
} from 'lucide-react';
import { ScreenHeader, StatusBadge, SecurityLabel, InfoRow, SectionCard } from '@/components/ui';
import { MEDICAL_HISTORY } from '@/data/demoData';
import {
  getMedicationsForPatient,
  getPrescriptionsForPatient,
  getSymptomsForPatient,
  getReferralsForPatient,
  updateQueueStatus,
  getAllWards,
  getAllDepartments,
  addAuditEntry,
} from '@/data/patientStore';
import { useFirestoreQuery } from '@/lib/hooks/useFirestoreQuery';
import type { Patient, MedicationEntry, UserRole, Prescription, SymptomRecord, Referral, QueueStatus, Ward, Department } from '@/types';

interface RecordScreenProps {
  onRecordSymptoms: () => void;
  onRecordMedication: () => void;
  onCreatePrescription: () => void;
  onCreateReferral: () => void;
  identificationMethod: 'nfc' | 'qr';
  patient?: Patient | null;
  role: UserRole;
  staffId: string;
  staffName: string;
  onConsultationComplete?: () => void;
}

export default function RecordScreen({
  onRecordSymptoms,
  onRecordMedication,
  onCreatePrescription,
  onCreateReferral,
  identificationMethod,
  patient,
  role,
  staffId,
  staffName,
  onConsultationComplete,
}: RecordScreenProps) {
  const p = patient ?? null;
  const idMethodLabel = identificationMethod === 'nfc' ? 'NFC tap' : 'QR fallback';

  const [recentMeds, setRecentMeds] = useState<MedicationEntry[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [symptomRecords, setSymptomRecords] = useState<SymptomRecord[]>([]);
  const [, setReferrals] = useState<Referral[]>([]);
  const [showDecision, setShowDecision] = useState(false);
  const [decisionMade, setDecisionMade] = useState<string | null>(null);

  const { data: wardsData } = useFirestoreQuery<Ward[]>(() => getAllWards(), []);
  const { data: deptsData } = useFirestoreQuery<Department[]>(() => getAllDepartments(), []);
  const wards = wardsData ?? [];
  const departments = deptsData ?? [];

  useEffect(() => {
    if (!p) return;
    const patientId = p.id;
    let cancelled = false;
    async function loadData() {
      try {
        const [meds, rx, symptoms, refs] = await Promise.all([
          getMedicationsForPatient(patientId, 3),
          getPrescriptionsForPatient(patientId),
          getSymptomsForPatient(patientId),
          getReferralsForPatient(patientId),
        ]);
        if (!cancelled) {
          setRecentMeds(meds);
          setPrescriptions(rx);
          setSymptomRecords(symptoms);
          setReferrals(refs);
        }
      } catch (err) {
        console.error('Failed to load patient record details', err);
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, [p?.id]);

  const handleClinicalDecision = async (status: QueueStatus, label: string, extra?: Record<string, string>) => {
    if (!p) return;
    try {
      await updateQueueStatus(p.id, status, extra);
      await addAuditEntry({
        staff: staffId,
        device: 'PHC-TAB-02',
        operation: `Clinical decision: ${label}`,
        patientId: p.id,
        operationId: `OP-${Date.now()}`,
        status: 'Completed',
      });
      setDecisionMade(label);
      setShowDecision(false);
      setTimeout(() => {
        if (onConsultationComplete) onConsultationComplete();
      }, 2000);
    } catch (err) {
      console.error('Failed to record clinical decision', err);
    }
  };

  if (!p) {
    return (
      <div className="animate-fade-in">
        <ScreenHeader title="Patient Record" subtitle="No patient identified" />
        <div className="card p-8 text-center">
          <User className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">Identify a patient via NFC or QR to view their record.</p>
        </div>
      </div>
    );
  }

  const isNurse = role === 'nurse';
  const isDoctor = role === 'doctor';
  const isPharmacist = role === 'pharmacist';

  const roleBadge = isNurse ? <StatusBadge variant="blue" icon={<Heart className="w-3.5 h-3.5" />}>Nurse</StatusBadge>
    : isDoctor ? <StatusBadge variant="teal" icon={<Stethoscope className="w-3.5 h-3.5" />}>Doctor</StatusBadge>
    : <StatusBadge variant="amber" icon={<Pill className="w-3.5 h-3.5" />}>Pharmacist</StatusBadge>;

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Patient Record" subtitle={`${role.toUpperCase()} view — ${staffName}`}>
        <div className="flex items-center gap-2">
          {roleBadge}
          <SecurityLabel />
        </div>
      </ScreenHeader>

      {/* Patient header */}
      <div className="card p-6 mb-4">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center">
              <User className="w-7 h-7 text-brand-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{p.name}</h2>
              <p className="text-sm font-mono text-slate-500 mt-0.5">{p.id}</p>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-xs text-slate-500">Age {p.age}</span>
                <span className="w-1 h-1 rounded-full bg-slate-300" />
                <span className="text-xs text-slate-500">{p.gender}</span>
                <span className="w-1 h-1 rounded-full bg-slate-300" />
                <span className="text-xs text-slate-500">Blood: {p.bloodGroup}</span>
                {p.village && <><span className="w-1 h-1 rounded-full bg-slate-300" /><span className="text-xs text-slate-500">{p.village}</span></>}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <StatusBadge variant="blue" icon={<Database className="w-3.5 h-3.5" />}>Cached local record</StatusBadge>
            <span className="text-xs text-slate-400">Last updated: {p.lastUpdated}</span>
            <span className="text-xs text-slate-400">ID method: {idMethodLabel}</span>
            {p.biometricVerified && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                <Fingerprint className="w-3 h-3" /> Biometric on file
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Allergy alert — prominent */}
      {p.allergies && p.allergies !== 'None known' && (
        <div className="rounded-2xl p-4 mb-4 bg-red-50 border border-red-200 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-bold text-red-900">Allergy Alert: {p.allergies}</p>
            <p className="text-xs text-red-600">Check medication safety before prescribing or dispensing.</p>
          </div>
        </div>
      )}

      {/* Nurse: symptom recording section */}
      {isNurse && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          <SectionCard title="Current Visit" icon={<FileText className="w-4 h-4" />}>
            {symptomRecords.length > 0 ? (
              <div className="space-y-2">
                {symptomRecords.slice(0, 2).map((s) => (
                  <div key={s.id} className="p-3 rounded-xl bg-slate-50">
                    <p className="text-sm font-semibold text-slate-900">Symptoms: {s.symptoms.join(', ')}</p>
                    <p className="text-xs text-slate-500 mt-0.5">Duration: {s.duration} &middot; Severity: {s.severity}</p>
                    <div className="mt-1.5">
                      <StatusBadge variant={s.priority === 'high' ? 'red' : s.priority === 'medium' ? 'amber' : 'gray'}>
                        Priority: {s.priority}
                      </StatusBadge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 py-3 px-4 rounded-xl bg-amber-50 border border-amber-200">
                <Clock className="w-5 h-5 text-amber-500" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">Symptoms: Not yet entered</p>
                  <p className="text-xs text-amber-600 mt-0.5">Record symptoms to assess priority</p>
                </div>
              </div>
            )}
            <button onClick={onRecordSymptoms} className="btn-primary w-full mt-3">
              <FileText className="w-4 h-4" /> Record Symptoms
            </button>
          </SectionCard>

          <SectionCard title="Accessibility" icon={<Accessibility className="w-4 h-4" />}>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-slate-700"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Standard assistance available</div>
              <div className="flex items-center gap-2 text-sm text-slate-700"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Large-text print available</div>
              <div className="flex items-center gap-2 text-sm text-slate-700"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Local language support: Hindi, Marathi</div>
            </div>
          </SectionCard>
        </div>
      )}

      {/* Doctor: symptoms review + prescription creation */}
      {isDoctor && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          <SectionCard title="Nurse Observations" icon={<FileText className="w-4 h-4" />}>
            {symptomRecords.length > 0 ? (
              <div className="space-y-3">
                {symptomRecords.slice(0, 3).map((s) => (
                  <div key={s.id} className="p-3 rounded-xl bg-slate-50">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-semibold text-slate-900">{s.symptoms.join(', ')}</p>
                      <StatusBadge variant={s.priority === 'high' ? 'red' : s.priority === 'medium' ? 'amber' : 'gray'}>{s.priority}</StatusBadge>
                    </div>
                    <p className="text-xs text-slate-500">Duration: {s.duration} &middot; Severity: {s.severity}</p>
                    {s.notes && <p className="text-xs text-slate-400 mt-1">{s.notes}</p>}
                    <p className="text-xs text-slate-400 mt-1">Recorded by: {s.recordedBy}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-4">No nurse observations recorded yet.</p>
            )}
          </SectionCard>

          <SectionCard title="Clinical Actions" icon={<Stethoscope className="w-4 h-4" />}>
            {decisionMade ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 animate-scale-in">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <p className="text-sm font-bold text-emerald-800">Decision Recorded: {decisionMade}</p>
                </div>
                <p className="text-xs text-emerald-600">Patient status updated in queue. Returning to dashboard...</p>
              </div>
            ) : showDecision ? (
              <div className="space-y-3 animate-fade-in-fast">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wide">Clinical Decision</p>
                  <button onClick={() => setShowDecision(false)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
                </div>
                <button onClick={onCreatePrescription} className="btn-primary w-full text-sm">
                  <Pill className="w-4 h-4" /> Prescribe Medication
                </button>
                <button onClick={onCreateReferral} className="btn-secondary w-full text-sm">
                  <Send className="w-4 h-4" /> Refer to Another Facility
                </button>
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Move Patient To:</p>
                  <div className="grid grid-cols-1 gap-2">
                    <button onClick={() => handleClinicalDecision('ward', 'Admit to Ward', { ward: wards[0]?.name ?? 'General Ward' })} className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-sm font-semibold text-blue-700 hover:bg-blue-100 transition-colors">
                      <Bed className="w-4 h-4" /> Admit to Ward
                    </button>
                    <button onClick={() => handleClinicalDecision('department', 'Transfer to Department', { department: departments[0]?.name ?? 'General Medicine' })} className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-sm font-semibold text-amber-700 hover:bg-amber-100 transition-colors">
                      <Building2 className="w-4 h-4" /> Transfer to Department
                    </button>
                    <button onClick={() => handleClinicalDecision('pharmacy', 'Send to Pharmacy')} className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-sm font-semibold text-amber-700 hover:bg-amber-100 transition-colors">
                      <Pill className="w-4 h-4" /> Send to Pharmacy
                    </button>
                    <button onClick={() => handleClinicalDecision('emergency', 'Escalate to Emergency')} className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-red-50 border border-red-200 text-sm font-semibold text-red-700 hover:bg-red-100 transition-colors">
                      <Siren className="w-4 h-4" /> Escalate to Emergency
                    </button>
                    <button onClick={() => handleClinicalDecision('discharged', 'Discharge Patient')} className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors">
                      <CheckCircle2 className="w-4 h-4" /> Discharge Patient
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <button onClick={() => setShowDecision(true)} className="btn-primary w-full">
                  <Stethoscope className="w-4 h-4" /> Start Clinical Decision
                </button>
                <button onClick={onCreatePrescription} className="btn-secondary w-full text-sm">
                  <Pill className="w-4 h-4" /> Quick Prescribe
                </button>
                <button onClick={onCreateReferral} className="btn-secondary w-full text-sm">
                  <Send className="w-4 h-4" /> Quick Referral
                </button>
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* Pharmacist: active prescriptions view (no edit) */}
      {isPharmacist && (
        <div className="card p-5 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <Pill className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Active Prescriptions</h3>
          </div>
          {prescriptions.filter((rx) => rx.status === 'active').length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">No active prescriptions for this patient.</p>
          ) : (
            <div className="space-y-3">
              {prescriptions.filter((rx) => rx.status === 'active').map((rx) => (
                <div key={rx.id} className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="flex items-start justify-between mb-1">
                    <p className="text-sm font-bold text-slate-900">{rx.medicationName}</p>
                    <StatusBadge variant="amber">Active</StatusBadge>
                  </div>
                  <p className="text-xs text-slate-600">{rx.dosage} &middot; {rx.route}</p>
                  {rx.instructions && <p className="text-xs text-slate-500 mt-1">{rx.instructions}</p>}
                  <p className="text-xs text-slate-400 mt-1">By {rx.doctorName}</p>
                </div>
              ))}
            </div>
          )}
          <div className="mt-3 flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
            <Lock className="w-4 h-4 text-slate-400" />
            <p className="text-xs text-slate-500">Pharmacists cannot create or modify prescriptions. Use Pharmacy screen to dispense.</p>
          </div>
        </div>
      )}

      {/* Shared sections — medical history, emergency info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <SectionCard title="Relevant History" icon={<Heart className="w-4 h-4" />}>
          <div className="space-y-2.5">
            {MEDICAL_HISTORY.map((h, i) => (
              <div key={i} className="flex items-start justify-between py-2 border-b border-slate-100 last:border-0">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{h.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{h.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Emergency Information" icon={<Siren className="w-4 h-4" />}>
          <div className="space-y-2">
            <InfoRow label="Emergency contact" value={p.emergencyContactName || 'Not recorded'} />
            <InfoRow label="Contact number" value={p.emergencyContactPhone || 'Not recorded'} mono />
            <InfoRow label="Known allergies" value={p.allergies || 'None recorded'} />
            <InfoRow label="Blood group" value={p.bloodGroup} />
          </div>
        </SectionCard>
      </div>

      {/* Recent Medications — full width */}
      <div className="card p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Pill className="w-4 h-4 text-slate-400" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Recent Medications</h3>
            <span className="text-xs text-slate-400">(Last 3)</span>
          </div>
          {isNurse && (
            <button onClick={onRecordMedication} className="btn-primary text-sm py-2 px-4">
              <Syringe className="w-4 h-4" /> Record Medication
            </button>
          )}
        </div>
        {recentMeds.length === 0 ? (
          <div className="text-center py-6">
            <Pill className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-500">No medications recorded yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide py-2 px-2">Time</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide py-2 px-2">Medication</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide py-2 px-2">Dose</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide py-2 px-2">Route</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide py-2 px-2">Given by</th>
                </tr>
              </thead>
              <tbody>
                {recentMeds.map((med) => {
                  const date = new Date(med.administeredAt);
                  const timeLabel = date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) + ', ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
                  return (
                    <tr key={med.id} className="border-b border-slate-50 last:border-0">
                      <td className="py-3 px-2 text-xs font-mono text-slate-500">{timeLabel}</td>
                      <td className="py-3 px-2 text-sm font-semibold text-slate-900">{med.medicationName}</td>
                      <td className="py-3 px-2 text-sm text-slate-600">{med.dosage}</td>
                      <td className="py-3 px-2 text-sm text-slate-600">{med.route}</td>
                      <td className="py-3 px-2 text-sm text-slate-600">{med.administeredBy}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Security footer */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Lock className="w-3.5 h-3.5" />
          <span>This record is protected. Access is logged in the audit trail. Staff: {staffId}</span>
        </div>
        {isNurse && (
          <button onClick={onRecordSymptoms} className="btn-primary">
            Record Symptoms <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
