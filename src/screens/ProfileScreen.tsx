import { useState } from 'react';
import {
  User,
  Mail,
  Phone,
  Stethoscope,
  KeyRound,
  Building2,
  Save,
  Check,
  ShieldCheck,
  Clock,
  LogOut,
  HeartPulse,
  Pill,
  Lock,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { ScreenHeader, StatusBadge, SectionCard } from '@/components/ui';
import { useAuth, type StaffProfile } from '@/lib/auth';

interface ProfileScreenProps {
  profile: StaffProfile | null;
  email: string;
  onUpdate: (profile: StaffProfile) => void;
  onSignOut: () => void;
}

const ROLE_COLORS: Record<string, string> = {
  nurse: 'bg-brand-600',
  doctor: 'bg-teal-600',
  pharmacist: 'bg-amber-600',
};

const ROLE_ICONS: Record<string, typeof Stethoscope> = {
  nurse: HeartPulse,
  doctor: Stethoscope,
  pharmacist: Pill,
};

export default function ProfileScreen({ profile, email, onUpdate, onSignOut }: ProfileScreenProps) {
  const { changePassword } = useAuth();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [designation, setDesignation] = useState(profile?.designation ?? '');
  const [phcName, setPhcName] = useState(profile?.phcName ?? '');
  const [saved, setSaved] = useState(false);

  // Password change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordChanging, setPasswordChanging] = useState(false);

  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess(false);
    if (!newPassword) {
      setPasswordError('Please enter a new password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }
    setPasswordChanging(true);
    try {
      const res = await changePassword(newPassword);
      if (res.error) {
        setPasswordError(res.error);
      } else {
        setPasswordSuccess(true);
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPasswordSuccess(false), 4000);
      }
    } finally {
      setPasswordChanging(false);
    }
  };

  const RoleIcon = ROLE_ICONS[profile?.role ?? 'nurse'] ?? HeartPulse;
  const roleBg = ROLE_COLORS[profile?.role ?? 'nurse'] ?? 'bg-brand-600';

  const handleSave = () => {
    if (!profile) return;
    const updated: StaffProfile = {
      ...profile,
      fullName: fullName.trim(),
      phone: phone.trim(),
      designation: designation.trim(),
      phcName: phcName.trim(),
    };
    onUpdate(updated);
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleCancel = () => {
    setFullName(profile?.fullName ?? '');
    setPhone(profile?.phone ?? '');
    setDesignation(profile?.designation ?? '');
    setPhcName(profile?.phcName ?? '');
    setEditing(false);
  };

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Staff Profile" subtitle="Personal details and account information">
        <StatusBadge variant="green" icon={<ShieldCheck className="w-3.5 h-3.5" />}>Authenticated</StatusBadge>
      </ScreenHeader>

      {/* Profile header card */}
      <div className={`card p-6 mb-6 bg-gradient-to-br ${roleBg === 'bg-teal-600' ? 'from-teal-600 to-teal-800' : roleBg === 'bg-amber-600' ? 'from-amber-600 to-amber-800' : 'from-brand-600 to-brand-800'} border-0`}>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
            <RoleIcon className="w-8 h-8 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-white">{profile?.fullName ?? 'Staff Member'}</h2>
            <p className="text-sm text-white/80 mt-0.5 capitalize">{profile?.role} — {profile?.designation ?? 'Staff'}</p>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-xs font-mono text-white/70 bg-white/10 px-2 py-1 rounded-md">{profile?.staffId ?? '—'}</span>
              <span className="text-xs text-white/70">{email}</span>
            </div>
          </div>
        </div>
      </div>

      {saved && (
        <div className="rounded-2xl p-4 mb-6 bg-emerald-50 border border-emerald-200 flex items-center gap-3 animate-fade-in-fast">
          <Check className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <p className="text-sm text-emerald-800">Profile updated successfully.</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard
          title="Personal Details"
          icon={<User className="w-4 h-4" />}
          action={
            !editing ? (
              <button onClick={() => setEditing(true)} className="btn-ghost text-brand-600 text-xs">Edit</button>
            ) : (
              <div className="flex gap-2">
                <button onClick={handleCancel} className="btn-ghost text-xs">Cancel</button>
                <button onClick={handleSave} className="btn-primary py-1.5 px-3 text-xs"><Save className="w-3.5 h-3.5" /> Save</button>
              </div>
            )
          }
        >
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Full Name</label>
              {editing ? (
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
              ) : (
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
                  <User className="w-4 h-4 text-slate-400" />
                  <span className="text-sm font-semibold text-slate-900">{profile?.fullName ?? '—'}</span>
                </div>
              )}
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Email</label>
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
                <Mail className="w-4 h-4 text-slate-400" />
                <span className="text-sm text-slate-700">{email}</span>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Phone</label>
              {editing ? (
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field pl-10" />
                </div>
              ) : (
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span className="text-sm text-slate-700">{profile?.phone || '—'}</span>
                </div>
              )}
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Professional Details" icon={<Stethoscope className="w-4 h-4" />}>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Staff ID</label>
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
                <KeyRound className="w-4 h-4 text-slate-400" />
                <span className="text-sm font-mono font-semibold text-slate-900">{profile?.staffId ?? '—'}</span>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Role</label>
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
                <RoleIcon className="w-4 h-4 text-slate-400" />
                <span className="text-sm font-semibold text-slate-900 capitalize">{profile?.role ?? '—'}</span>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Designation</label>
              {editing ? (
                <input type="text" value={designation} onChange={(e) => setDesignation(e.target.value)} className="input-field" />
              ) : (
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
                  <Stethoscope className="w-4 h-4 text-slate-400" />
                  <span className="text-sm text-slate-700">{profile?.designation ?? '—'}</span>
                </div>
              )}
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Health Centre</label>
              {editing ? (
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" value={phcName} onChange={(e) => setPhcName(e.target.value)} className="input-field pl-10" />
                </div>
              ) : (
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
                  <Building2 className="w-4 h-4 text-slate-400" />
                  <span className="text-sm text-slate-700">{profile?.phcName ?? '—'}</span>
                </div>
              )}
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Password Security Card */}
      <div className="mt-6 card p-6 border-slate-200">
        <div className="flex items-center gap-2 mb-4">
          <Lock className="w-4 h-4 text-brand-600" />
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Security & Password</h3>
        </div>

        {passwordSuccess && (
          <div className="rounded-xl p-3 mb-4 bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800 animate-fade-in-fast">
            <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Password updated successfully!</span>
          </div>
        )}

        {passwordError && (
          <div className="rounded-xl p-3 mb-4 bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-700 animate-fade-in-fast">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span>{passwordError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">New Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="input-field pl-10 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Confirm Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="input-field pl-10 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={handleChangePassword}
            disabled={passwordChanging || !newPassword}
            className="btn-primary flex items-center gap-2 text-sm disabled:opacity-40"
          >
            {passwordChanging ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            Update Password
          </button>
        </div>
      </div>

      <div className="mt-6 card p-5">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Account & Session</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
            <Clock className="w-4 h-4 text-slate-400" />
            <div><p className="text-xs text-slate-500">Session</p><p className="text-sm font-semibold text-slate-900">Active</p></div>
          </div>
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
            <ShieldCheck className="w-4 h-4 text-slate-400" />
            <div><p className="text-xs text-slate-500">Role</p><p className="text-sm font-semibold text-slate-900 capitalize">{profile?.role ?? '—'}</p></div>
          </div>
        </div>
        <button onClick={onSignOut} className="btn-secondary text-red-600 hover:bg-red-50 hover:border-red-200">
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );
}
