import type { ReactNode } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  XCircle,
  Loader2,
  Wifi,
  WifiOff,
  Lock,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

export function StatusBadge({
  variant,
  children,
  icon,
}: {
  variant: 'green' | 'red' | 'amber' | 'blue' | 'gray' | 'teal';
  children: ReactNode;
  icon?: ReactNode;
}) {
  const styles: Record<string, string> = {
    green: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    red: 'bg-red-50 text-red-700 border border-red-200',
    amber: 'bg-amber-50 text-amber-700 border border-amber-200',
    blue: 'bg-brand-50 text-brand-700 border border-brand-200',
    gray: 'bg-slate-100 text-slate-600 border border-slate-200',
    teal: 'bg-teal-50 text-teal-700 border border-teal-200',
  };
  return (
    <span className={`status-badge ${styles[variant]}`}>
      {icon ?? <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function ConnectivityIndicator({ status }: { status: 'online' | 'offline' }) {
  if (status === 'online') {
    return (
      <StatusBadge variant="green" icon={<Wifi className="w-3.5 h-3.5" />}>
        Online
      </StatusBadge>
    );
  }
  return (
    <StatusBadge variant="red" icon={<WifiOff className="w-3.5 h-3.5" />}>
      Offline
    </StatusBadge>
  );
}

export function SyncBadge({ status }: { status: string }) {
  const map: Record<string, { variant: 'green' | 'amber' | 'blue' | 'gray' | 'red'; icon: ReactNode; label: string }> = {
    synced: { variant: 'green', icon: <CheckCircle2 className="w-3.5 h-3.5" />, label: 'Synced' },
    pending: { variant: 'amber', icon: <Clock className="w-3.5 h-3.5" />, label: 'Pending Sync' },
    uploading: { variant: 'blue', icon: <Loader2 className="w-3.5 h-3.5 animate-spin" />, label: 'Uploading' },
    'conflict-check': { variant: 'blue', icon: <Loader2 className="w-3.5 h-3.5 animate-spin" />, label: 'Conflict Check' },
    review: { variant: 'amber', icon: <AlertCircle className="w-3.5 h-3.5" />, label: 'Requires Review' },
  };
  const cfg = map[status] ?? map.pending;
  return (
    <StatusBadge variant={cfg.variant} icon={cfg.icon}>
      {cfg.label}
    </StatusBadge>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className={`text-sm font-semibold text-slate-900 ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}

export function SecurityLabel() {
  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
      <Lock className="w-3.5 h-3.5 text-slate-500" />
      <span className="text-xs font-semibold text-slate-600">Authorized staff view</span>
    </div>
  );
}

export function NavButton({
  direction,
  onClick,
  children,
}: {
  direction: 'back' | 'next';
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button onClick={onClick} className={direction === 'next' ? 'btn-primary' : 'btn-secondary'}>
      {direction === 'back' && <ArrowLeft className="w-4 h-4" />}
      {children}
      {direction === 'next' && <ArrowRight className="w-4 h-4" />}
    </button>
  );
}

export function SectionCard({
  title,
  icon,
  children,
  action,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {icon && <span className="text-slate-400">{icon}</span>}
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">{title}</h3>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1.5 rounded-full transition-all duration-300 ${
            i === current ? 'w-8 bg-brand-600' : i < current ? 'w-1.5 bg-brand-300' : 'w-1.5 bg-slate-200'
          }`}
        />
      ))}
    </div>
  );
}

export function FlowStep({
  label,
  active,
  done,
  icon,
}: {
  label: string;
  active?: boolean;
  done?: boolean;
  icon?: ReactNode;
}) {
  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-300 ${
        done
          ? 'bg-emerald-50 border-emerald-200'
          : active
          ? 'bg-brand-50 border-brand-300'
          : 'bg-white border-slate-200'
      }`}
    >
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
          done ? 'bg-emerald-500 text-white' : active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'
        }`}
      >
        {done ? <CheckCircle2 className="w-4 h-4" /> : icon}
      </div>
      <span
        className={`text-sm font-semibold ${
          done ? 'text-emerald-700' : active ? 'text-brand-700' : 'text-slate-500'
        }`}
      >
        {label}
      </span>
    </div>
  );
}

export function FlowConnector({ active }: { active?: boolean }) {
  return (
    <div className={`ml-4 h-6 w-0.5 ${active ? 'bg-brand-300' : 'bg-slate-200'}`} />
  );
}
