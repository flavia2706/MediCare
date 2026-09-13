import {
  CreditCard,
  Fingerprint,
  Database,
  ClipboardList,
  ShieldAlert,
  WifiOff,
  Save,
  RefreshCw,
  GitBranch,
  Wifi,
  CheckCircle2,
  QrCode,
  ArrowDown,
  ArrowRight,
  HeartPulse,
} from 'lucide-react';
import { ScreenHeader } from '@/components/ui';

interface StoryScreenProps {
  onRestart: () => void;
}

export default function StoryScreen({ onRestart }: StoryScreenProps) {
  const mainFlow = [
    { label: 'NFC Card', icon: CreditCard, color: 'bg-brand-600' },
    { label: 'Patient Identifier', icon: Fingerprint, color: 'bg-brand-600' },
    { label: 'Authorized PHC Record', icon: Database, color: 'bg-teal-600' },
    { label: 'Symptoms', icon: ClipboardList, color: 'bg-teal-600' },
    { label: 'Explainable Staff-Review Priority', icon: ShieldAlert, color: 'bg-amber-600' },
    { label: 'Internet Off', icon: WifiOff, color: 'bg-red-600' },
    { label: 'Local Save', icon: Save, color: 'bg-slate-600' },
    { label: 'Pending Sync', icon: RefreshCw, color: 'bg-amber-600' },
    { label: 'Conflict / Duplicate Check', icon: GitBranch, color: 'bg-amber-600' },
    { label: 'Internet Restored', icon: Wifi, color: 'bg-emerald-600' },
    { label: 'Synced + Audit Trail', icon: CheckCircle2, color: 'bg-emerald-600' },
  ];

  const qrFlow = [
    { label: 'NFC unavailable?', icon: WifiOff, color: 'bg-slate-400' },
    { label: 'QR Fallback', icon: QrCode, color: 'bg-brand-600' },
    { label: 'Same Patient Identifier', icon: Fingerprint, color: 'bg-brand-600' },
    { label: 'Same Protected Record', icon: Database, color: 'bg-teal-600' },
  ];

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Complete System Story" subtitle="The full offline-first workflow at a glance" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main flow */}
        <div className="lg:col-span-2 card p-6">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-5">
            Primary Flow
          </h3>
          <div className="flex flex-col items-center">
            {mainFlow.map((step, i) => (
              <div key={i} className="w-full flex flex-col items-center">
                <div className="flex items-center gap-3 w-full max-w-md px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className={`w-9 h-9 rounded-lg ${step.color} flex items-center justify-center flex-shrink-0`}>
                    <step.icon className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-sm font-semibold text-slate-700 flex-1">{step.label}</span>
                  <span className="text-xs font-mono text-slate-300">{String(i + 1).padStart(2, '0')}</span>
                </div>
                {i < mainFlow.length - 1 && (
                  <div className="h-5 flex items-center">
                    <ArrowDown className="w-4 h-4 text-slate-300" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* QR Fallback flow */}
        <div className="card p-6">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-5">
            Fallback Path
          </h3>
          <div className="flex flex-col items-center">
            {qrFlow.map((step, i) => (
              <div key={i} className="w-full flex flex-col items-center">
                <div className="flex items-center gap-3 w-full px-4 py-3 rounded-xl bg-brand-50/30 border border-brand-100">
                  <div className={`w-9 h-9 rounded-lg ${step.color} flex items-center justify-center flex-shrink-0`}>
                    <step.icon className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700 flex-1">{step.label}</span>
                </div>
                {i < qrFlow.length - 1 && (
                  <div className="h-5 flex items-center">
                    <ArrowDown className="w-4 h-4 text-brand-200" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Equivalence note */}
          <div className="mt-5 rounded-xl p-4 bg-slate-900 text-white">
            <div className="flex items-center gap-2 mb-2">
              <ArrowRight className="w-4 h-4 text-teal-400" />
              <span className="text-xs font-bold text-teal-300 uppercase tracking-wide">Equivalence</span>
            </div>
            <p className="text-xs text-slate-300">
              NFC → Patient ID → Record<br/>
              QR → Same Patient ID → Same Record
            </p>
          </div>
        </div>
      </div>

      {/* Final statement */}
      <div className="mt-8 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 shadow-lg shadow-brand-600/20 mb-4">
          <HeartPulse className="w-7 h-7 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          Identify. Continue. Synchronize. Account.
        </h2>
        <p className="text-sm text-slate-500 mt-2 max-w-lg mx-auto">
          An offline-first operational layer for rural healthcare access.
        </p>
      </div>

      {/* Restart */}
      <div className="mt-8 flex justify-center">
        <button onClick={onRestart} className="btn-secondary">
          Restart Demo
        </button>
      </div>
    </div>
  );
}
