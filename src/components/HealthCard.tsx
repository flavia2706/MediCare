import { ShieldCheck, Nfc, HeartPulse } from 'lucide-react';
import QRCode from './QRCode';

interface HealthCardProps {
  patientName: string;
  patientId: string;
  cardId: string;
  showQR?: boolean;
}

export default function HealthCard({
  patientName,
  patientId,
  cardId,
  showQR = true,
}: HealthCardProps) {
  return (
    <div className="relative w-full max-w-sm aspect-[1.586/1] rounded-2xl overflow-hidden shadow-lg">
      {/* Card background */}
      <div className="absolute inset-0 bg-gradient-to-br from-brand-700 via-brand-800 to-slate-900" />
      {/* Subtle pattern */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 80%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      {/* Top stripe */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-400 to-brand-400" />

      {/* Content */}
      <div className="relative h-full p-5 flex flex-col justify-between text-white">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center backdrop-blur">
                <HeartPulse className="w-4 h-4 text-teal-300" />
              </div>
              <div>
                <p className="text-xs font-black tracking-wide leading-tight">
                  <span className="text-white">Medi</span><span className="text-emerald-400">Guide</span>
                </p>
                <p className="text-[9px] font-medium tracking-wider text-teal-200 uppercase">
                  Smart Health Card
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/10 backdrop-blur">
            <Nfc className="w-4 h-4 text-teal-300" />
            <span className="text-[9px] font-bold tracking-wider text-teal-200">NFC</span>
          </div>
        </div>

        {/* Middle: Patient info */}
        <div className="flex items-end justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-[9px] font-medium text-brand-200 uppercase tracking-wider mb-0.5">
              Patient
            </p>
            <p className="text-lg font-bold text-white truncate">{patientName}</p>
            <p className="text-[10px] font-mono text-brand-200 mt-1.5 truncate">{patientId}</p>
            <p className="text-[9px] text-brand-300 mt-0.5">Card: {cardId}</p>
          </div>
          {showQR && (
            <div className="flex-shrink-0">
              <div className="bg-white rounded-lg p-1.5">
                <QRCode value={patientId} size={72} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-300" />
            <span className="text-[8px] font-medium text-brand-200">
              Identifier only — not a medical record
            </span>
          </div>
          <span className="text-[8px] font-mono text-brand-300">GOV-RHC</span>
        </div>
      </div>
    </div>
  );
}
