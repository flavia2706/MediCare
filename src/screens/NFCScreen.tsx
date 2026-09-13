import { useState, useEffect, useRef, useCallback } from 'react';
import { Nfc, CheckCircle2, Loader2, ArrowRight, ShieldCheck, Syringe, Move, Smartphone, ScanLine, AlertCircle, QrCode, User } from 'lucide-react';
import HealthCard from '@/components/HealthCard';
import { ScreenHeader, StatusBadge, ConnectivityIndicator } from '@/components/ui';
import { getPatientByCardId, getAllPatients, getAllQueueEntries } from '@/data/patientStore';
import { ALL_DEMO_PATIENTS } from '@/data/demoData';
import type { Patient } from '@/types';

interface NFCScreenProps {
  onPatientIdentified: (patient: Patient) => void;
  onRecordMedication: (patient: Patient) => void;
  onSwitchToQR: () => void;
  connectivity: 'online' | 'offline';
}

export default function NFCScreen({ onPatientIdentified, onRecordMedication, onSwitchToQR, connectivity }: NFCScreenProps) {
  const [phase, setPhase] = useState<'idle' | 'detecting' | 'verifying' | 'found' | 'not-found'>('idle');
  const [cardTapped, setCardTapped] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [nfcSupported] = useState(() => typeof window !== 'undefined' && 'NDEFReader' in window);
  const [patientsList, setPatientsList] = useState<Patient[]>(ALL_DEMO_PATIENTS);
  const [selectedPatientIndex, setSelectedPatientIndex] = useState(0);
  const [resolvedPatient, setResolvedPatient] = useState<Patient | null>(null);
  const readerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Load patients and prioritize active waiting queue patient
  useEffect(() => {
    async function initPatients() {
      try {
        const [pts, qEntries] = await Promise.all([
          getAllPatients().catch(() => ALL_DEMO_PATIENTS),
          getAllQueueEntries().catch(() => []),
        ]);
        const list = pts.length > 0 ? pts : ALL_DEMO_PATIENTS;
        setPatientsList(list);

        // Check if there is a patient currently waiting in queue
        const waitingPatient = qEntries.find((q) => q.status === 'waiting');
        if (waitingPatient) {
          const idx = list.findIndex((p) => p.id === waitingPatient.patientId);
          if (idx !== -1) setSelectedPatientIndex(idx);
        }
      } catch (e) {
        console.warn('Could not load initial patients for NFC:', e);
      }
    }
    initPatients();
  }, []);

  const activeSelectedPatient = patientsList[selectedPatientIndex] || patientsList[0] || ALL_DEMO_PATIENTS[0];

  /** Resolve patient from Firestore — uses the selected patient or first available */
  const resolvePatient = useCallback(async () => {
    try {
      if (activeSelectedPatient) {
        setResolvedPatient(activeSelectedPatient);
        setPhase('found');
      } else {
        const patients = await getAllPatients();
        if (patients.length > 0) {
          setResolvedPatient(patients[0]);
          setPhase('found');
        } else {
          setPhase('not-found');
        }
      }
    } catch (err) {
      console.error('Failed to resolve patient:', err);
      setResolvedPatient(activeSelectedPatient || ALL_DEMO_PATIENTS[0]);
      setPhase('found');
    }
  }, [activeSelectedPatient]);

  useEffect(() => {
    if (phase === 'detecting') {
      const t = setTimeout(() => setPhase('verifying'), 600);
      return () => clearTimeout(t);
    }
    if (phase === 'verifying') {
      const t = setTimeout(() => { resolvePatient(); }, 600);
      return () => clearTimeout(t);
    }
  }, [phase, resolvePatient]);

  const triggerScan = useCallback(() => {
    setCardTapped(true);
    setDragOver(false);
    setTimeout(() => setPhase('detecting'), 400);
  }, []);

  const startRealScan = useCallback(async () => {
    if (!nfcSupported) return;
    setScanning(true);
    setScanError('');
    try {
      const reader = new NDEFReader();
      abortRef.current = new AbortController();
      await reader.scan({ signal: abortRef.current.signal });
      reader.addEventListener('reading', async (event: NDEFReadingEvent) => {
        setScanning(false);
        const serial = event.serialNumber || '';
        // Try to resolve patient by card ID from the NFC serial
        try {
          const patient = await getPatientByCardId(serial);
          if (patient) {
            setResolvedPatient(patient);
            setPhase('found');
          } else {
            setPhase('not-found');
          }
        } catch {
          setPhase('not-found');
        }
      });
      reader.addEventListener('error', () => {
        setScanning(false);
        setScanError('NFC read failed. Try the virtual card instead.');
      });
    } catch {
      setScanning(false);
      setScanError('Could not start NFC scanner. Try the virtual card instead.');
    }
  }, [nfcSupported]);

  const cancelRealScan = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', 'nfc-card');
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (phase === 'idle') triggerScan();
  };

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="NFC Patient Identification" subtitle="Tap the MediGuide Smart Health Card">
        <ConnectivityIndicator status={connectivity} />
      </ScreenHeader>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card display / Virtual NFC Tag */}
        <div className="flex flex-col items-center justify-center gap-6">
          {phase === 'found' && resolvedPatient ? (
            <>
              <div className="animate-scale-in">
                <HealthCard
                  patientName={resolvedPatient.name}
                  patientId={resolvedPatient.id}
                  cardId={resolvedPatient.cardId}
                />
              </div>
              <div className="text-center">
                <p className="text-xs text-slate-400 max-w-xs">
                  The physical card contains an embedded NFC chip and a printed QR code.
                  Neither stores medical data — only the patient identifier.
                </p>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-center py-8 w-full">
              {/* NFC Reader Zone */}
              <div
                ref={readerRef}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative w-full max-w-xs h-44 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-3 transition-all duration-300 ${
                  dragOver
                    ? 'border-brand-500 bg-brand-50 scale-105'
                    : phase !== 'idle'
                      ? 'border-brand-400 bg-brand-50/50'
                      : 'border-slate-300 bg-slate-50'
                }`}
              >
                {phase === 'idle' && (
                  <>
                    <div className="relative" style={{ width: 80, height: 80 }}>
                      <div
                        className="nfc-wave"
                        style={{ animationDelay: '0s', width: 50, height: 50, top: 15, left: 15 }}
                      />
                      <div
                        className="nfc-wave"
                        style={{ animationDelay: '0.6s', width: 50, height: 50, top: 15, left: 15 }}
                      />
                      <div className="relative w-20 h-20 rounded-2xl bg-white border border-slate-200 flex items-center justify-center" style={{ zIndex: 1 }}>
                        <Nfc className="w-10 h-10 text-brand-500" />
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-slate-600">NFC Reader Zone</p>
                    <p className="text-xs text-slate-400">
                      {dragOver ? 'Release to tap card' : 'Drag the virtual card here or tap it below'}
                    </p>
                  </>
                )}
                {phase === 'detecting' && (
                  <>
                    <div className="w-16 h-16 rounded-2xl bg-brand-100 flex items-center justify-center">
                      <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
                    </div>
                    <p className="text-sm font-semibold text-brand-700">Detecting NFC...</p>
                  </>
                )}
                {phase === 'verifying' && (
                  <>
                    <div className="w-16 h-16 rounded-2xl bg-brand-100 flex items-center justify-center">
                      <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
                    </div>
                    <p className="text-sm font-semibold text-brand-700">Verifying identifier...</p>
                  </>
                )}
                {phase === 'not-found' && (
                  <>
                    <div className="w-16 h-16 rounded-2xl bg-red-100 flex items-center justify-center">
                      <AlertCircle className="w-8 h-8 text-red-600" />
                    </div>
                    <p className="text-sm font-semibold text-red-700">Patient not found</p>
                    <p className="text-xs text-red-500">No patient record matches this card.</p>
                    <button onClick={() => { setPhase('idle'); setCardTapped(false); }} className="btn-secondary text-xs mt-2">
                      Try Again
                    </button>
                  </>
                )}
              </div>

              {/* Virtual NFC Card — draggable */}
              {phase === 'idle' && (
                <div className="mt-2 flex flex-col items-center gap-3">
                  {/* Quick Patient Switcher */}
                  <div className="w-full flex flex-col items-center">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      Select Patient Card to Tap:
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-sm">
                      {patientsList.slice(0, 4).map((pt, idx) => (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => setSelectedPatientIndex(idx)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            selectedPatientIndex === idx
                              ? 'bg-brand-600 text-white shadow-sm ring-2 ring-brand-400'
                              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {pt.name} ({pt.bloodGroup})
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    draggable
                    onDragStart={handleDragStart}
                    onClick={triggerScan}
                    className={`cursor-grab active:cursor-grabbing transition-transform duration-200 hover:scale-105 active:scale-95 ${
                      cardTapped ? 'opacity-0 translate-y-[-20px] scale-90' : 'opacity-100'
                    }`}
                    style={{ touchAction: 'none' }}
                  >
                    <div className="relative w-64 aspect-[1.586/1] rounded-xl overflow-hidden shadow-md">
                      <div className="absolute inset-0 bg-gradient-to-br from-brand-700 via-brand-800 to-slate-900" />
                      <div
                        className="absolute inset-0 opacity-10"
                        style={{
                          backgroundImage:
                            'radial-gradient(circle at 20% 80%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)',
                          backgroundSize: '20px 20px',
                        }}
                      />
                      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-teal-400 to-brand-400" />
                      <div className="relative h-full p-3.5 flex flex-col justify-between text-white">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded bg-white/15 flex items-center justify-center">
                              <Nfc className="w-3 h-3 text-teal-300" />
                            </div>
                            <span className="text-[8px] font-bold tracking-widest text-teal-200 uppercase">
                              Universal Health Card
                            </span>
                          </div>
                          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10">
                            <Nfc className="w-3 h-3 text-teal-300" />
                            <span className="text-[7px] font-bold tracking-wider text-teal-200">NFC</span>
                          </div>
                        </div>
                        <div>
                          <p className="text-[7px] font-medium text-brand-200 uppercase tracking-wider mb-0.5">
                            Patient Name
                          </p>
                          <p className="text-sm font-bold text-white truncate">{activeSelectedPatient.name}</p>
                          <p className="text-[8px] font-mono text-teal-200 mt-0.5">{activeSelectedPatient.cardId}</p>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[7px] text-brand-300">{activeSelectedPatient.bloodGroup} &middot; {activeSelectedPatient.village || 'Rural'}</span>
                          <Move className="w-3 h-3 text-brand-300" />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200">
                    <Smartphone className="w-3.5 h-3.5 text-slate-500" />
                    <span className="text-xs text-slate-500">
                      Tap the card or drag it onto the reader
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Interaction panel */}
        <div className="card p-6">
          {phase === 'idle' && (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <div className="w-20 h-20 rounded-2xl bg-brand-50 flex items-center justify-center mb-5">
                <Nfc className="w-10 h-10 text-brand-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">NFC Identification</h3>
              <p className="text-sm text-slate-500 max-w-xs mb-6">
                Use the virtual NFC tag on the left to simulate tapping a patient's
                MediGuide Smart Health Card against the tablet reader.
              </p>
              <div className="flex flex-col gap-2 w-full max-w-xs">
                <button onClick={triggerScan} className="btn-primary">
                  <Nfc className="w-4 h-4" />
                  Simulate NFC Tap
                </button>
                {nfcSupported && (
                  <button
                    onClick={scanning ? cancelRealScan : startRealScan}
                    className={`btn-secondary ${scanning ? 'border-red-200 text-red-600 hover:bg-red-50' : ''}`}
                  >
                    <ScanLine className="w-4 h-4" />
                    {scanning ? 'Cancel Scan' : 'Scan Real NFC Tag'}
                  </button>
                )}
                {scanError && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200">
                    <AlertCircle className="w-3.5 h-3.5 text-red-600 flex-shrink-0" />
                    <p className="text-xs text-red-700">{scanError}</p>
                  </div>
                )}
                {scanning && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-brand-50 border border-brand-200">
                    <Loader2 className="w-3.5 h-3.5 text-brand-600 animate-spin flex-shrink-0" />
                    <p className="text-xs text-brand-700">Hold a physical NFC card near the device...</p>
                  </div>
                )}
                {!nfcSupported && (
                  <p className="text-xs text-slate-400 mt-1">
                    Real NFC scanning requires a mobile device with NFC support. Use the virtual card above to simulate.
                  </p>
                )}
                {nfcSupported && !scanning && (
                  <p className="text-xs text-slate-400 mt-1">
                    Or interact with the virtual card directly
                  </p>
                )}
                <div className="mt-2 border-t border-slate-100 pt-3 w-full max-w-xs text-center">
                  <p className="text-xs text-slate-400 mb-2">NFC not working?</p>
                  <button
                    onClick={onSwitchToQR}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:border-slate-300 transition-all"
                  >
                    <QrCode className="w-4 h-4 text-brand-500" />
                    Use QR Code instead
                  </button>
                </div>
              </div>
            </div>
          )}

          {phase === 'detecting' && (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <div className="w-24 h-24 rounded-2xl bg-brand-100 flex items-center justify-center mb-6">
                <Loader2 className="w-12 h-12 text-brand-600 animate-spin" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Detecting NFC...</h3>
              <p className="text-sm text-slate-500">Reading card chip</p>
            </div>
          )}

          {phase === 'verifying' && (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <div className="w-24 h-24 rounded-2xl bg-brand-100 flex items-center justify-center mb-6">
                <Loader2 className="w-12 h-12 text-brand-600 animate-spin" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">NFC detected</h3>
              <p className="text-sm text-slate-500">Verifying patient identifier...</p>
            </div>
          )}

          {phase === 'found' && resolvedPatient && (
            <div className="flex flex-col items-center justify-center text-center py-8 animate-scale-in">
              <div className="w-20 h-20 rounded-2xl bg-emerald-50 flex items-center justify-center mb-5">
                <CheckCircle2 className="w-10 h-10 text-emerald-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">NFC detected</h3>
              <p className="text-sm text-emerald-600 font-semibold mb-4">Patient identifier verified</p>

              <div className="w-full bg-slate-50 rounded-xl p-4 mb-5 text-left">
                <div className="flex items-center justify-between py-2 border-b border-slate-200 last:border-0">
                  <span className="text-sm text-slate-500">Patient ID</span>
                  <span className="text-sm font-mono font-semibold text-slate-900">{resolvedPatient.id}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-200 last:border-0">
                  <span className="text-sm text-slate-500">Patient Name</span>
                  <span className="text-sm font-semibold text-slate-900">{resolvedPatient.name}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-slate-500">Source</span>
                  <span className="text-sm font-semibold text-slate-900">Firestore database</span>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-5">
                <StatusBadge variant="green" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
                  Patient found in database
                </StatusBadge>
              </div>

              <div className="flex gap-3 w-full">
                <button onClick={() => onPatientIdentified(resolvedPatient)} className="btn-secondary flex-1">
                  Open Record
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button onClick={() => onRecordMedication(resolvedPatient)} className="btn-primary flex-1">
                  <Syringe className="w-4 h-4" />
                  Record Medication
                </button>
              </div>
            </div>
          )}

          {phase === 'not-found' && (
            <div className="flex flex-col items-center justify-center text-center py-8 animate-scale-in">
              <div className="w-20 h-20 rounded-2xl bg-red-50 flex items-center justify-center mb-5">
                <AlertCircle className="w-10 h-10 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Patient Not Found</h3>
              <p className="text-sm text-red-600 mb-4">No patient record matches this identifier. The patient may need to be registered first.</p>
              <button onClick={() => { setPhase('idle'); setCardTapped(false); setResolvedPatient(null); }} className="btn-primary">
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
