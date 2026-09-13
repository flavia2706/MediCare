import { useState, useMemo } from 'react';
import {
  Pill,
  Check,
  Clock,
  User,
  ArrowRight,
  ArrowLeft,
  Syringe,
  FileText,
  Search,
  IdCard,
  Phone,
  MapPin,
  Fingerprint,
  Loader2,
} from 'lucide-react';
import { ScreenHeader, StatusBadge, SectionCard } from '@/components/ui';
import { usePatients } from '@/lib/hooks/usePatients';
import { useFirestoreQuery } from '@/lib/hooks/useFirestoreQuery';
import { addMedication, getMedicationsForPatient } from '@/data/patientStore';

import type { Patient, MedicationEntry, MedicationRoute } from '@/types';

interface MedicationScreenProps {
  patient: Patient | null;
  onDone: () => void;
  onBack: () => void;
  staffId?: string;
  staffName?: string;
}

const ROUTES: MedicationRoute[] = ['Oral', 'Injection', 'Topical', 'Inhalation', 'Intravenous'];

export default function MedicationScreen({ patient, onDone, onBack, staffId = 'PHC-STAFF' }: MedicationScreenProps) {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(patient);
  const [searchQuery, setSearchQuery] = useState('');
  const [medicationName, setMedicationName] = useState('');
  const [dosage, setDosage] = useState('');
  const [route, setRoute] = useState<MedicationRoute>('Oral');
  const [notes, setNotes] = useState('');
  const [nextDoseAt, setNextDoseAt] = useState('');
  const [saved, setSaved] = useState(false);
  const [savedEntry, setSavedEntry] = useState<MedicationEntry | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const activePatient = selectedPatient ?? patient;
  const { patients: allPatients, loading: patientsLoading } = usePatients();

  const { data: recentMedsData, refetch: refetchRecentMeds } = useFirestoreQuery<MedicationEntry[]>(
    () => (activePatient ? getMedicationsForPatient(activePatient.id, 3) : Promise.resolve([])),
    [activePatient?.id],
  );
  const recentMeds = recentMedsData ?? [];

  const filteredPatients = useMemo(() => {
    if (!searchQuery.trim()) return allPatients;
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    return allPatients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.cardId.toLowerCase().includes(q) ||
        (p.phone ?? '').toLowerCase().includes(q) ||
        (p.village ?? '').toLowerCase().includes(q) ||
        (qDigits.length > 0 && (p.aadhaarNumber ?? '').replace(/\D/g, '').includes(qDigits)),
    );
  }, [allPatients, searchQuery]);

  const handleSave = async () => {
    if (!activePatient) return;
    if (!medicationName.trim() || !dosage.trim()) {
      setError('Medication name and dosage are required.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const entry = await addMedication({
        patientId: activePatient.id,
        medicationName: medicationName.trim(),
        dosage: dosage.trim(),
        route,
        administeredBy: staffId || 'PHC-NURSE-014',
        notes: notes.trim() || '',
        nextDoseAt: nextDoseAt.trim() || '',
      });
      setSavedEntry(entry);
      setSaved(true);
      refetchRecentMeds();
    } catch (err: unknown) {
      console.error('Failed to add medication record', err);
      const msg = err instanceof Error ? err.message : 'Failed to record medication.';
      setError(msg.includes('permission') ? 'Permission error. Please ensure you are logged in.' : 'Failed to record medication. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setMedicationName('');
    setDosage('');
    setRoute('Oral');
    setNotes('');
    setNextDoseAt('');
    setSaved(false);
    setSavedEntry(null);
    setError('');
  };

  // --- Saved confirmation view ---
  if (saved && savedEntry && activePatient) {
    return (
      <div className="animate-fade-in">
        <ScreenHeader title="Medication Recorded" subtitle="Administration logged successfully">
          <StatusBadge variant="green" icon={<Check className="w-3.5 h-3.5" />}>
            Saved
          </StatusBadge>
        </ScreenHeader>

        <div className="card p-6 mb-4 bg-emerald-50 border-emerald-200">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
              <Check className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-emerald-900">Medication Administration Recorded</h3>
              <p className="text-sm text-emerald-700">
                {savedEntry.medicationName} — {savedEntry.dosage} — {savedEntry.route}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-white">
              <p className="text-xs text-slate-500 mb-1">Patient</p>
              <p className="font-semibold text-slate-900">{activePatient.name}</p>
              <p className="text-xs font-mono text-slate-400">{activePatient.id}</p>
            </div>
            <div className="p-3 rounded-xl bg-white">
              <p className="text-xs text-slate-500 mb-1">Administered at</p>
              <p className="font-semibold text-slate-900">
                {new Date(savedEntry.administeredAt).toLocaleString('en-US', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                })}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white">
              <p className="text-xs text-slate-500 mb-1">Given by</p>
              <p className="font-semibold text-slate-900">{savedEntry.administeredBy}</p>
            </div>
            {savedEntry.nextDoseAt && (
              <div className="p-3 rounded-xl bg-white">
                <p className="text-xs text-slate-500 mb-1">Next scheduled dose</p>
                <p className="font-semibold text-slate-900">{savedEntry.nextDoseAt}</p>
              </div>
            )}
          </div>
          {savedEntry.notes && (
            <div className="mt-3 p-3 rounded-xl bg-white">
              <p className="text-xs text-slate-500 mb-1">Notes</p>
              <p className="text-sm text-slate-700">{savedEntry.notes}</p>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button onClick={handleReset} className="btn-secondary flex-1">
            <Pill className="w-4 h-4" />
            Record Another
          </button>
          <button onClick={onDone} className="btn-primary flex-1">
            Back to Patient Record
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // --- No patient selected — show patient picker ---
  if (!activePatient) {
    return (
      <div className="animate-fade-in">
        <ScreenHeader title="Record Medication" subtitle="Select a patient to log medication administration">
          <StatusBadge variant="blue" icon={<Pill className="w-3.5 h-3.5" />}>
            Administration Log
          </StatusBadge>
        </ScreenHeader>

        <div className="card p-6 mb-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
              <Search className="w-5 h-5 text-brand-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Find Patient</h3>
              <p className="text-xs text-slate-500">Search by name, phone, village, Aadhaar, patient ID, or card ID</p>
            </div>
          </div>
          <div className="flex gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g. Ravi, 9876543210, Rampur, URHC-PAT-..."
              className="input-field"
            />
          </div>
        </div>

        {patientsLoading && (
          <div className="card p-8 flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
            <span className="text-sm">Loading patients...</span>
          </div>
        )}

        {!patientsLoading && searchQuery.trim() && filteredPatients.length === 0 && (
          <div className="card p-8 text-center">
            <p className="text-sm font-semibold text-slate-700 mb-1">No patients found</p>
            <p className="text-xs text-slate-500">Try a different name, phone number, or village.</p>
          </div>
        )}

        {!patientsLoading && filteredPatients.length > 0 && (
          <>
            <p className="text-sm text-slate-500 mb-3">
              {filteredPatients.length} patient{filteredPatients.length > 1 ? 's' : ''} found
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredPatients.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPatient(p)}
                  className="card p-5 card-hover text-left"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
                        <User className="w-5 h-5 text-brand-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{p.name}</p>
                        <p className="text-xs font-mono text-slate-400">{p.id}</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                      {p.bloodGroup}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <IdCard className="w-3.5 h-3.5" />
                      <span className="font-mono">{p.cardId}</span>
                    </div>
                    {p.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5" />
                        <span>{p.phone}</span>
                      </div>
                    )}
                    {p.village && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{p.village}</span>
                      </div>
                    )}
                    {p.biometricVerified && (
                      <div className="flex items-center gap-1.5 text-emerald-600">
                        <Fingerprint className="w-3.5 h-3.5" />
                        <span>Biometric on file</span>
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {!patientsLoading && !searchQuery.trim() && allPatients.length === 0 && (
          <div className="card p-8 text-center">
            <User className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700 mb-1">No patients registered</p>
            <p className="text-xs text-slate-500 mb-4">
              Register a patient first, then return here to record medication.
            </p>
            <button onClick={onBack} className="btn-secondary">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
          </div>
        )}

        <div className="mt-6">
          <button onClick={onBack} className="btn-secondary">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // --- Medication recording form ---
  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Record Medication" subtitle="Log medication administration for this visit">
        <StatusBadge variant="blue" icon={<Pill className="w-3.5 h-3.5" />}>
          Administration Log
        </StatusBadge>
      </ScreenHeader>

      {/* Patient context */}
      <div className="card p-4 mb-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
          <User className="w-5 h-5 text-brand-600" />
        </div>
        <div>
          <p className="text-sm font-bold text-slate-900">{activePatient.name}</p>
          <p className="text-xs font-mono text-slate-400">{activePatient.id}</p>
        </div>
        {!patient && (
          <button
            onClick={() => setSelectedPatient(null)}
            className="ml-2 text-xs font-semibold text-brand-600 hover:text-brand-700 px-3 py-1.5 rounded-lg hover:bg-brand-50 transition-colors"
          >
            Change Patient
          </button>
        )}
        <div className="ml-auto text-right">
          <p className="text-xs text-slate-500">Staff</p>
          <p className="text-xs font-semibold text-slate-700">{staffId}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Form */}
        <div className="lg:col-span-2">
          <SectionCard title="Medication Details" icon={<Pill className="w-4 h-4" />}>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">
                  Medication Name *
                </label>
                <input
                  type="text"
                  value={medicationName}
                  onChange={(e) => setMedicationName(e.target.value)}
                  placeholder="e.g. Paracetamol, ORS, Amoxicillin"
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">
                    Dosage *
                  </label>
                  <input
                    type="text"
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    placeholder="e.g. 500 mg, 200 ml"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">
                    Route
                  </label>
                  <select
                    value={route}
                    onChange={(e) => setRoute(e.target.value as MedicationRoute)}
                    className="input-field"
                  >
                    {ROUTES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">
                  Next Scheduled Dose (optional)
                </label>
                <div className="relative">
                  <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={nextDoseAt}
                    onChange={(e) => setNextDoseAt(e.target.value)}
                    placeholder="e.g. 12 Sep, 4:35 PM"
                    className="input-field pl-10"
                  />
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  If clinically instructed, enter when the next dose should be given.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">
                  Notes / Reason (optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. For fever, patient reported 102°F"
                  rows={3}
                  className="input-field resize-none"
                />
              </div>

              {error && (
                <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
                <Syringe className="w-4 h-4 text-slate-500 flex-shrink-0" />
                <p className="text-xs text-slate-600">
                  Patient ID, staff ID, and timestamp are attached automatically.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={onBack} className="btn-secondary">
                  <ArrowLeft className="w-4 h-4" />
                  Cancel
                </button>
                <button onClick={handleSave} disabled={submitting} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Save Medication Record
                </button>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Recent medications sidebar */}
        <div>
          <SectionCard title="Last 3 Medications" icon={<FileText className="w-4 h-4" />}>
            {recentMeds.length === 0 ? (
              <div className="text-center py-6">
                <Pill className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No medications recorded yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Previous administrations will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentMeds.map((med) => (
                  <div key={med.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-start justify-between mb-1">
                      <p className="text-sm font-bold text-slate-900">{med.medicationName}</p>
                      <span className="text-xs font-mono text-slate-400">
                        {new Date(med.administeredAt).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true,
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {med.dosage} &middot; {med.route}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">Given by {med.administeredBy}</p>
                    {med.nextDoseAt && (
                      <div className="mt-2 flex items-center gap-1 text-xs text-amber-600 font-medium">
                        <Clock className="w-3 h-3" />
                        Next: {med.nextDoseAt}
                      </div>
                    )}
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
