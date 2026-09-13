import { useState } from 'react';
import { Search, AlertCircle, ArrowRight, IdCard, Phone, MapPin, User, Fingerprint, ShieldCheck, Loader2 } from 'lucide-react';
import { ScreenHeader, StatusBadge, InfoRow } from '@/components/ui';
import HealthCard from '@/components/HealthCard';
import { searchPatients } from '@/data/patientStore';
import type { Patient } from '@/types';

interface SearchPatientScreenProps {
  onOpenRecord: (patient: Patient) => void;
  connectivity: 'online' | 'offline';
}

export default function SearchPatientScreen({
  onOpenRecord,
}: SearchPatientScreenProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Patient[]>([]);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<Patient | null>(null);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const found = await searchPatients(query);
      setResults(found);
      setSearched(true);
      setSelected(null);
    } catch (err) {
      console.error('Failed to search patients', err);
      setResults([]);
      setSearched(true);
    } finally {
      setSearching(false);
    }
  };

  if (selected) {
    return (
      <div className="animate-fade-in">
        <ScreenHeader title="Patient Found" subtitle="Recovered via database search">
          <StatusBadge variant="green" icon={<IdCard className="w-3.5 h-3.5" />}>
            Record Located
          </StatusBadge>
        </ScreenHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="flex flex-col items-center justify-center gap-6">
            <div className="animate-scale-in">
              <HealthCard
                patientName={selected.name}
                patientId={selected.id}
                cardId={selected.cardId}
              />
            </div>
            <p className="text-xs text-slate-400 max-w-xs text-center">
              Use these details to issue a replacement card if the original is lost.
            </p>
          </div>

          <div className="card p-6">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4">
              Patient Details
            </h3>
            <div className="bg-slate-50 rounded-xl p-4 mb-5">
              <InfoRow label="Patient ID" value={selected.id} mono />
              <InfoRow label="Card ID" value={selected.cardId} mono />
              <InfoRow label="Name" value={selected.name} />
              <InfoRow label="Age / Gender" value={`${selected.age} / ${selected.gender}`} />
              <InfoRow label="Blood Group" value={selected.bloodGroup} />
              <InfoRow label="Phone" value={selected.phone ?? '—'} />
              <InfoRow label="Village" value={selected.village ?? '—'} />
              <InfoRow label="Aadhaar" value={selected.aadhaarNumber ? `XXXX XXXX ${selected.aadhaarNumber.replace(/\D/g, '').slice(-4)}` : '—'} mono />
            </div>

            {selected.biometricVerified && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 mb-5">
                <Fingerprint className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-emerald-800">Biometric Available</p>
                  <p className="text-xs text-emerald-600">
                    Fingerprint on file via Aadhaar. Can verify identity in emergencies without the card.
                  </p>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => setSelected(null)} className="btn-secondary flex-1">
                <Search className="w-4 h-4" />
                Back to Results
              </button>
              <button
                onClick={() => onOpenRecord(selected)}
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
      <ScreenHeader title="Search Patient" subtitle="Find a patient when the card is lost or unavailable">
        <StatusBadge variant="amber" icon={<AlertCircle className="w-3.5 h-3.5" />}>
          Lost Card Recovery
        </StatusBadge>
      </ScreenHeader>

      <div className="card p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
            <Search className="w-5 h-5 text-brand-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              Search Database
            </h3>
            <p className="text-xs text-slate-500">
              Search by name, phone, village, Aadhaar, patient ID, or card ID
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="e.g. Ravi, 9876543210, Rampur, Aadhaar, URHC-PAT-..."
            className="input-field"
          />
          <button onClick={handleSearch} disabled={searching} className="btn-primary whitespace-nowrap flex items-center gap-2">
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Search
          </button>
        </div>
      </div>

      {searching && (
        <div className="card p-10 flex items-center justify-center gap-2 text-slate-500 mb-6">
          <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
          <span className="text-sm font-medium">Searching patient records...</span>
        </div>
      )}

      {!searching && searched && (
        <div>
          {results.length === 0 ? (
            <div className="card p-8 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                <AlertCircle className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">No patients found</h3>
              <p className="text-sm text-slate-500 max-w-sm">
                No records match your search. Try a different name, phone number, or village.
                If the patient has never been registered, use the Register New Patient screen.
              </p>
            </div>
          ) : (
            <>
              <p className="text-sm text-slate-500 mb-3">
                {results.length} patient{results.length > 1 ? 's' : ''} found
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.map((patient) => (
                  <button
                    key={patient.id}
                    onClick={() => setSelected(patient)}
                    className="card p-5 card-hover text-left"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
                          <User className="w-5 h-5 text-brand-600" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{patient.name}</p>
                          <p className="text-xs font-mono text-slate-400">{patient.id}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <StatusBadge variant="gray">{patient.bloodGroup}</StatusBadge>
                        {patient.biometricVerified && (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                            <ShieldCheck className="w-3 h-3" />
                            Biometric
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <IdCard className="w-3.5 h-3.5" />
                        <span className="font-mono">{patient.cardId}</span>
                      </div>
                      {patient.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5" />
                          <span>{patient.phone}</span>
                        </div>
                      )}
                      {patient.village && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{patient.village}</span>
                        </div>
                      )}
                      {patient.aadhaarNumber && (
                        <div className="flex items-center gap-1.5">
                          <Fingerprint className="w-3.5 h-3.5" />
                          <span className="font-mono">XXXX XXXX {patient.aadhaarNumber.replace(/\D/g, '').slice(-4)}</span>
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {!searched && !searching && (
        <div className="card p-6">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-4">
            Search Tips
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50">
              <User className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-700">By Name</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Type any part of the patient's name to find their record.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50">
              <Phone className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-700">By Phone</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Search by the phone number registered with the patient's card.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50">
              <MapPin className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-700">By Village</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Filter by village or area to narrow down results.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50">
              <IdCard className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-700">By Card / Patient ID</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  If the patient remembers their ID, search directly for their record.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50">
              <Fingerprint className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-700">By Aadhaar</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Search by Aadhaar number to find the patient and access their biometrics.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
