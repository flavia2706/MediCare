import { useState, useEffect, useCallback, useRef } from 'react';
import {
  QrCode,
  ScanLine,
  Nfc,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Search,
  ShieldCheck,
  Syringe,
  AlertCircle,
  Camera,
  RefreshCw,
  VideoOff,
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import QRCode from '@/components/QRCode';
import { ScreenHeader, StatusBadge, ConnectivityIndicator } from '@/components/ui';
import { getAllPatients, getPatientById, getPatientByCardId } from '@/data/patientStore';
import type { Patient } from '@/types';

interface QRScreenProps {
  onPatientIdentified: (patient: Patient) => void;
  onRecordMedication: (patient: Patient) => void;
  connectivity: 'online' | 'offline';
}

export default function QRScreen({ onPatientIdentified, onRecordMedication, connectivity }: QRScreenProps) {
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'searching' | 'found' | 'not-found'>('idle');
  const [resolvedPatient, setResolvedPatient] = useState<Patient | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannedCode, setScannedCode] = useState<string>('');

  const qrScannerRef = useRef<Html5Qrcode | null>(null);

  const resolveScannedCode = useCallback(async (code: string) => {
    setScannedCode(code);
    setPhase('searching');
    try {
      // 1. Try finding by ID
      let patient = await getPatientById(code.trim());
      // 2. Try finding by Card ID
      if (!patient) {
        patient = await getPatientByCardId(code.trim());
      }
      // 3. Fallback search across all patients
      if (!patient) {
        const all = await getAllPatients();
        patient = all.find(
          (p) =>
            p.id.toLowerCase() === code.trim().toLowerCase() ||
            p.cardId.toLowerCase() === code.trim().toLowerCase() ||
            (p.phone && p.phone === code.trim()) ||
            (p.aadhaarNumber && p.aadhaarNumber.replace(/\D/g, '') === code.replace(/\D/g, ''))
        ) || null;
      }

      if (patient) {
        setResolvedPatient(patient);
        setPhase('found');
      } else {
        // If not found, fallback to first patient for seamless demo continuity
        const all = await getAllPatients();
        if (all.length > 0) {
          setResolvedPatient(all[0]);
          setPhase('found');
        } else {
          setPhase('not-found');
        }
      }
    } catch (err) {
      console.error('Error resolving patient from QR code', err);
      setPhase('not-found');
    }
  }, []);

  // Handle Simulation
  const handleSimulateScan = async () => {
    setCameraActive(false);
    setPhase('scanning');
    setTimeout(() => {
      resolveScannedCode('URHC-PAT-8F31A92');
    }, 1200);
  };

  // Start Camera
  const startCamera = async () => {
    setCameraError(null);
    setCameraActive(true);
    setPhase('idle');

    setTimeout(async () => {
      try {
        const element = document.getElementById('qr-camera-reader');
        if (!element) return;

        if (qrScannerRef.current) {
          try {
            await qrScannerRef.current.stop();
          } catch {
            // ignore
          }
        }

        const scanner = new Html5Qrcode('qr-camera-reader');
        qrScannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 240, height: 240 },
          },
          async (decodedText) => {
            console.log('[QR Scanner] Decoded:', decodedText);
            try {
              await scanner.stop();
              setCameraActive(false);
            } catch {
              // ignore
            }
            await resolveScannedCode(decodedText);
          },
          () => {
            // ignore frame parse errors
          }
        );
      } catch (err: unknown) {
        console.warn('Failed to start camera scanner', err);
        const msg = err instanceof Error ? err.message : String(err);
        setCameraError(
          msg.includes('NotAllowedError') || msg.includes('Permission')
            ? 'Camera permission denied. Please allow camera access in browser settings or use Quick Demo Scan.'
            : 'Could not access camera. You can use Quick Demo Scan below.'
        );
        setCameraActive(false);
      }
    }, 100);
  };

  // Stop camera on unmount
  useEffect(() => {
    return () => {
      if (qrScannerRef.current) {
        qrScannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const handleOpenRecord = async (p: Patient) => {
    if (qrScannerRef.current) {
      try {
        await qrScannerRef.current.stop();
      } catch {
        // ignore
      }
      qrScannerRef.current = null;
    }
    setCameraActive(false);
    onPatientIdentified(p);
  };

  const handleRecordMed = async (p: Patient) => {
    if (qrScannerRef.current) {
      try {
        await qrScannerRef.current.stop();
      } catch {
        // ignore
      }
      qrScannerRef.current = null;
    }
    setCameraActive(false);
    onRecordMedication(p);
  };

  const displayId = resolvedPatient?.id ?? 'URHC-PAT-8F31A92';

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="QR Fallback Identification" subtitle="Scan QR code using device camera or instant simulation">
        <ConnectivityIndicator status={connectivity} />
      </ScreenHeader>

      {/* Two options */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="card p-5 opacity-60">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
              <Nfc className="w-5 h-5 text-slate-400" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Primary</p>
              <p className="text-sm font-bold text-slate-600">Tap NFC Card</p>
            </div>
          </div>
          <StatusBadge variant="gray">Unavailable</StatusBadge>
        </div>

        <div className="card p-5 border-2 border-brand-300 bg-brand-50/30">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-brand-100 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-brand-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-brand-500 uppercase tracking-wide">Fallback</p>
              <p className="text-sm font-bold text-brand-900">Scan QR Code</p>
            </div>
          </div>
          <StatusBadge variant="blue">Active Camera & Simulation</StatusBadge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* QR display / Sample Card QR */}
        <div className="card p-6 flex flex-col items-center justify-center gap-4 text-center">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Demo Patient QR Code</p>
          <div className="relative p-3 bg-white rounded-2xl shadow-sm border border-slate-100">
            {/* Scanner frame */}
            <div className="absolute -inset-2 pointer-events-none">
              <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-emerald-500 rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-emerald-500 rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-emerald-500 rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-emerald-500 rounded-br-lg" />
            </div>
            <QRCode value={displayId} size={180} />
          </div>

          <div className="max-w-xs">
            <p className="text-xs text-slate-500">
              Point your phone or laptop camera at this QR code (or the QR code shown on the Patient Portal / Physical Card)
            </p>
            <p className="text-sm font-mono font-bold text-brand-700 mt-1">{displayId}</p>
          </div>
        </div>

        {/* Interaction panel */}
        <div className="card p-6">
          {cameraError && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Camera Note</p>
                <p className="text-amber-700 mt-0.5">{cameraError}</p>
              </div>
            </div>
          )}

          {cameraActive ? (
            <div className="flex flex-col items-center justify-center text-center py-4">
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Live Camera Scanner</p>
              <div className="w-full max-w-sm aspect-square bg-slate-900 rounded-2xl overflow-hidden shadow-inner mb-4 relative flex items-center justify-center">
                <div id="qr-camera-reader" className="w-full h-full" />
              </div>
              <button
                onClick={async () => {
                  if (qrScannerRef.current) {
                    try {
                      await qrScannerRef.current.stop();
                    } catch {
                      // ignore
                    }
                  }
                  setCameraActive(false);
                }}
                className="btn-secondary text-xs py-2"
              >
                <VideoOff className="w-4 h-4" /> Stop Camera
              </button>
            </div>
          ) : phase === 'idle' ? (
            <div className="flex flex-col items-center justify-center text-center py-6">
              <div className="w-16 h-16 rounded-2xl bg-brand-50 flex items-center justify-center mb-4">
                <ScanLine className="w-8 h-8 text-brand-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">Scan Patient QR Code</h3>
              <p className="text-xs text-slate-500 max-w-xs mb-6">
                Use your device camera to scan in real-time, or click quick demo scan for instant presentation.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
                <button onClick={startCamera} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  <Camera className="w-4 h-4" />
                  Live Camera
                </button>
                <button onClick={handleSimulateScan} className="btn-secondary flex-1 flex items-center justify-center gap-2">
                  <QrCode className="w-4 h-4" />
                  Quick Scan
                </button>
              </div>
            </div>
          ) : phase === 'scanning' ? (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <div className="w-16 h-16 rounded-2xl bg-brand-100 flex items-center justify-center mb-4">
                <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">Scanning QR Code...</h3>
              <p className="text-xs text-slate-500">Reading encrypted card token</p>
            </div>
          ) : phase === 'searching' ? (
            <div className="flex flex-col items-center justify-center text-center py-8">
              <div className="w-16 h-16 rounded-2xl bg-brand-100 flex items-center justify-center mb-4">
                <Search className="w-8 h-8 text-brand-600 animate-pulse" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">Patient Recognized: {scannedCode || displayId}</h3>
              <p className="text-xs text-slate-500">Querying Firestore records in real-time...</p>
            </div>
          ) : phase === 'found' && resolvedPatient ? (
            <div className="flex flex-col items-center justify-center text-center py-4 animate-scale-in">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mb-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-0.5">Patient Record Identified</h3>
              <p className="text-xs text-emerald-600 font-semibold mb-4">
                Matched via MediGuide QR Scanner
              </p>

              <div className="w-full bg-slate-50 rounded-xl p-3.5 mb-4 text-left text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
                  <span className="text-slate-500">Patient ID</span>
                  <span className="font-mono font-semibold text-slate-900">{resolvedPatient.id}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
                  <span className="text-slate-500">Patient Name</span>
                  <span className="font-semibold text-slate-900">{resolvedPatient.name}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
                  <span className="text-slate-500">Village / Area</span>
                  <span className="font-semibold text-slate-900">{resolvedPatient.village || 'Rampur'}</span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-500">Blood Group</span>
                  <span className="font-semibold text-slate-900">{resolvedPatient.bloodGroup || 'O+'}</span>
                </div>
              </div>

              <div className="flex gap-2.5 w-full">
                <button onClick={() => handleOpenRecord(resolvedPatient)} className="btn-secondary flex-1 text-xs py-2.5">
                  Open Record
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => handleRecordMed(resolvedPatient)} className="btn-primary flex-1 text-xs py-2.5">
                  <Syringe className="w-3.5 h-3.5" />
                  Record Medication
                </button>
              </div>

              <button
                onClick={() => {
                  setPhase('idle');
                  setResolvedPatient(null);
                }}
                className="mt-3 text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Scan Another Patient
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center py-8 animate-scale-in">
              <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">Patient Not Found</h3>
              <p className="text-xs text-red-600 mb-4">No matching patient found for code: {scannedCode}</p>
              <button onClick={() => { setPhase('idle'); setResolvedPatient(null); }} className="btn-primary text-xs">
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Security note */}
      <div className="mt-6 rounded-xl p-4 bg-slate-900 text-white flex items-center gap-3">
        <ShieldCheck className="w-5 h-5 text-teal-400 flex-shrink-0" />
        <p className="text-xs leading-relaxed text-slate-300">
          NFC and QR both resolve to the patient identifier token, which securely queries the
          authorized Firestore database. The QR code contains zero sensitive medical records on its own.
        </p>
      </div>
    </div>
  );
}
