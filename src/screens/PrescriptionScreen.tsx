import { useState } from 'react';
import { Pill, Check, ArrowRight, ArrowLeft, FileText, Stethoscope, AlertCircle, Clock, Loader2 } from 'lucide-react';
import { ScreenHeader, StatusBadge, SectionCard } from '@/components/ui';
import { useFirestoreQuery } from '@/lib/hooks/useFirestoreQuery';
import { addPrescription, getPrescriptionsForPatient, updateQueueStatus } from '@/data/patientStore';
import type { Patient, MedicationRoute, Prescription } from '@/types';

interface PrescriptionScreenProps {
  patient: Patient | null;
  doctorId: string;
  doctorName: string;
  onDone: () => void;
  onBack: () => void;
}

const ROUTES: MedicationRoute[] = ['Oral', 'Injection', 'Topical', 'Inhalation', 'Intravenous'];

export default function PrescriptionScreen({ patient, doctorId, doctorName, onDone, onBack }: PrescriptionScreenProps) {
  const [medicationName, setMedicationName] = useState('');
  const [dosage, setDosage] = useState('');
  const [route, setRoute] = useState<MedicationRoute>('Oral');
  const [instructions, setInstructions] = useState('');
  const [saved, setSaved] = useState(false);
  const [savedRx, setSavedRx] = useState<Prescription | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { data: existingRxData, loading: rxLoading, refetch: refetchRx } = useFirestoreQuery<Prescription[]>(
    () => (patient ? getPrescriptionsForPatient(patient.id) : Promise.resolve([])),
    [patient?.id],
  );
  const existingRx = existingRxData ?? [];

  const handleSave = async () => {
    if (!patient) return;
    if (!medicationName.trim() || !dosage.trim()) {
      setError('Medication name and dosage are required.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const rx = await addPrescription({
        patientId: patient.id,
        doctorId,
        doctorName,
        medicationName: medicationName.trim(),
        dosage: dosage.trim(),
        route,
        instructions: instructions.trim(),
      });
      setSavedRx(rx);
      setSaved(true);
      refetchRx();
    } catch (err) {
      console.error('Failed to create prescription', err);
      setError('Failed to save prescription. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setMedicationName('');
    setDosage('');
    setRoute('Oral');
    setInstructions('');
    setSaved(false);
    setSavedRx(null);
    setError('');
  };

  if (!patient) {
    return (
      <div className="animate-fade-in">
        <ScreenHeader title="Create Prescription" subtitle="No patient identified" />
        <div className="card p-8 text-center">
          <p className="text-sm text-slate-500">Identify a patient first via NFC or QR.</p>
          <button onClick={onBack} className="btn-secondary mt-4"><ArrowLeft className="w-4 h-4" /> Back</button>
        </div>
      </div>
    );
  }

  if (saved && savedRx) {
    return (
      <div className="animate-fade-in">
        <ScreenHeader title="Prescription Created" subtitle="Linked to your doctor ID and audit trail">
          <StatusBadge variant="green" icon={<Check className="w-3.5 h-3.5" />}>Saved</StatusBadge>
        </ScreenHeader>
        <div className="card p-6 mb-4 bg-emerald-50 border-emerald-200">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
              <Check className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-emerald-900">Prescription Recorded</h3>
              <p className="text-sm text-emerald-700">{savedRx.medicationName} — {savedRx.dosage} — {savedRx.route}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-white">
              <p className="text-xs text-slate-500 mb-1">Patient</p>
              <p className="font-semibold text-slate-900">{patient.name}</p>
              <p className="text-xs font-mono text-slate-400">{patient.id}</p>
            </div>
            <div className="p-3 rounded-xl bg-white">
              <p className="text-xs text-slate-500 mb-1">Prescribed by</p>
              <p className="font-semibold text-slate-900">{doctorName}</p>
              <p className="text-xs font-mono text-slate-400">{doctorId}</p>
            </div>
            {savedRx.instructions && (
              <div className="p-3 rounded-xl bg-white sm:col-span-2">
                <p className="text-xs text-slate-500 mb-1">Instructions</p>
                <p className="text-sm text-slate-700">{savedRx.instructions}</p>
              </div>
            )}
          </div>
        </div>
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={async () => {
                await updateQueueStatus(patient.id, 'pharmacy');
                onDone();
              }}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Pill className="w-4 h-4" /> Send to Pharmacy
            </button>
            <button
              onClick={async () => {
                await updateQueueStatus(patient.id, 'discharged');
                onDone();
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Check className="w-4 h-4" /> Complete & Discharge
            </button>
          </div>
          <div className="flex gap-3">
            <button onClick={handleReset} className="btn-secondary flex-1"><Pill className="w-4 h-4" /> Add Another Medication</button>
            <button onClick={onDone} className="btn-ghost flex-1">Back to Record <ArrowRight className="w-4 h-4" /></button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Create Prescription" subtitle="Doctor-only action — linked to audit trail">
        <StatusBadge variant="blue" icon={<Stethoscope className="w-3.5 h-3.5" />}>Doctor</StatusBadge>
      </ScreenHeader>

      <div className="card p-4 mb-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
          <Pill className="w-5 h-5 text-brand-600" />
        </div>
        <div>
          <p className="text-sm font-bold text-slate-900">{patient.name}</p>
          <p className="text-xs font-mono text-slate-400">{patient.id}</p>
        </div>
        {patient.allergies && patient.allergies !== 'None known' && (
          <div className="ml-auto flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <span className="text-xs font-semibold text-red-700">Allergy: {patient.allergies}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <SectionCard title="Prescription Details" icon={<Pill className="w-4 h-4" />}>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Medication Name *</label>
                <input type="text" value={medicationName} onChange={(e) => setMedicationName(e.target.value)} placeholder="e.g. Amoxicillin 500mg" className="input-field" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Dosage *</label>
                  <input type="text" value={dosage} onChange={(e) => setDosage(e.target.value)} placeholder="e.g. 500 mg, 3x daily" className="input-field" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Route</label>
                  <select value={route} onChange={(e) => setRoute(e.target.value as MedicationRoute)} className="input-field">
                    {ROUTES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Instructions</label>
                <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="e.g. Take after meals. 5-day course." rows={3} className="input-field resize-none" />
              </div>
              {error && (
                <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200"><p className="text-sm text-red-700">{error}</p></div>
              )}
              <div className="flex gap-3 pt-2">
                <button onClick={onBack} className="btn-secondary"><ArrowLeft className="w-4 h-4" /> Cancel</button>
                <button onClick={handleSave} disabled={submitting} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Save Prescription
                </button>
              </div>
            </div>
          </SectionCard>
        </div>

        <div>
          <SectionCard title="Existing Prescriptions" icon={<FileText className="w-4 h-4" />}>
            {rxLoading ? (
              <div className="flex items-center justify-center py-6 gap-2 text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                <span className="text-xs">Loading...</span>
              </div>
            ) : existingRx.length === 0 ? (
              <div className="text-center py-6">
                <Pill className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No prescriptions yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {existingRx.map((rx) => (
                  <div key={rx.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-start justify-between mb-1">
                      <p className="text-sm font-bold text-slate-900">{rx.medicationName}</p>
                      <StatusBadge variant={rx.status === 'active' ? 'green' : 'gray'}>{rx.status}</StatusBadge>
                    </div>
                    <p className="text-xs text-slate-600">{rx.dosage} &middot; {rx.route}</p>
                    {rx.instructions && <p className="text-xs text-slate-400 mt-1">{rx.instructions}</p>}
                    <div className="flex items-center gap-1 mt-2 text-xs text-slate-400">
                      <Clock className="w-3 h-3" /> {new Date(rx.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
