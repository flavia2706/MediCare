import {
  WifiOff,
  RefreshCw,
  Users,
  Send,
  Pill,
  ScanLine,
  AlertTriangle,
  Database,
  CheckCircle2,
} from 'lucide-react';
import { ScreenHeader, ConnectivityIndicator, StatusBadge } from '@/components/ui';

interface OfflineScreenProps {
  onIdentify: () => void;
  onNavigate: (screen: string) => void;
  lastSync: string;
}

export default function OfflineScreen({ onIdentify, onNavigate, lastSync }: OfflineScreenProps) {
  return (
    <div className="animate-fade-in">
      <ScreenHeader title="PHC Operations Dashboard" subtitle="Rural Primary Health Centre">
        <ConnectivityIndicator status="offline" />
      </ScreenHeader>

      {/* Offline banner */}
      <div className="rounded-2xl p-5 mb-6 bg-red-50 border-2 border-red-200 animate-fade-in">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
            <WifiOff className="w-6 h-6 text-red-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-red-900">Internet connection unavailable</h3>
            <p className="text-sm text-red-700 mt-1">
              The PHC can continue permitted operations using its local database.
              Changes will be queued for synchronization when connectivity is restored.
            </p>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
              <Users className="w-5 h-5 text-brand-600" />
            </div>
            <StatusBadge variant="blue">Today</StatusBadge>
          </div>
          <p className="text-3xl font-bold text-slate-900">18</p>
          <p className="text-sm text-slate-500 mt-1">Waiting in queue</p>
        </div>

        <div className="card p-5 border-amber-200 bg-amber-50/30">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-amber-600" />
            </div>
            <StatusBadge variant="amber">Offline</StatusBadge>
          </div>
          <p className="text-3xl font-bold text-slate-900">0</p>
          <p className="text-sm text-slate-500 mt-1">Pending operations</p>
          <p className="text-xs text-amber-600 mt-3 font-medium">Will sync when online</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
              <Send className="w-5 h-5 text-indigo-600" />
            </div>
            <StatusBadge variant="gray">Active</StatusBadge>
          </div>
          <p className="text-3xl font-bold text-slate-900">3</p>
          <p className="text-sm text-slate-500 mt-1">Active referrals</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <Pill className="w-5 h-5 text-amber-600" />
            </div>
            <StatusBadge variant="amber">Low stock</StatusBadge>
          </div>
          <p className="text-3xl font-bold text-slate-900">4</p>
          <p className="text-sm text-slate-500 mt-1">Low-stock items</p>
        </div>
      </div>

      {/* Offline capabilities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 card p-6 bg-gradient-to-br from-slate-800 to-slate-900 border-0">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white">Identify Patient</h3>
              <p className="text-sm text-slate-300 mt-1">
                NFC and QR identification work fully offline
              </p>
            </div>
            <button
              onClick={onIdentify}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-slate-800 font-bold text-sm shadow-lg hover:bg-slate-100 transition-all active:scale-[0.98]"
            >
              <ScanLine className="w-5 h-5" />
              Identify Patient
            </button>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-4 h-4 text-slate-400" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Offline Capable</h3>
          </div>
          <div className="space-y-2.5">
            {[
              { label: 'Patient identification (NFC/QR)', ok: true },
              { label: 'Local record access', ok: true },
              { label: 'Symptom recording', ok: true },
              { label: 'Priority assessment', ok: true },
              { label: 'Cloud synchronization', ok: false },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                {item.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                )}
                <span className={item.ok ? 'text-slate-700' : 'text-amber-600'}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick nav */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Patients', icon: Users, screen: 'patients' },
          { label: 'Queue', icon: AlertTriangle, screen: 'queue' },
          { label: 'Sync', icon: RefreshCw, screen: 'sync' },
          { label: 'Audit', icon: Database, screen: 'audit' },
        ].map((item) => (
          <button
            key={item.label}
            onClick={() => onNavigate(item.screen)}
            className="card p-4 flex items-center gap-3 card-hover text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center">
              <item.icon className="w-4 h-4 text-slate-500" />
            </div>
            <span className="text-sm font-semibold text-slate-700">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
