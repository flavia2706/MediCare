import { useState } from 'react';
import {
  Users,
  Clock,
  Activity,
  Stethoscope,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Building2,
  TrendingUp,
  Download,
  Server,
  ArrowUpRight,
  Shield,
  X,
  ChevronRight,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { StatusBadge } from '@/components/ui';
import { DEMO_HOSPITALS } from '@/data/demoData';
import type { Patient, QueueEntry, StaffAccount, Department, Ward, HospitalFacility } from '@/types';

interface AdminAnalyticsScreenProps {
  adminName: string;
  adminId: string;
  patients: Patient[];
  queue: QueueEntry[];
  staff: StaffAccount[];
  departments: Department[];
  wards: Ward[];
  selectedHospital: HospitalFacility | null;
  onSelectHospital: (h: HospitalFacility | null) => void;
  onNavigateTab: (tab: string) => void;
}

export default function AdminAnalyticsScreen({
  adminName,
  adminId,
  patients,
  queue,
  staff,
  departments,
  wards,
  selectedHospital,
  onSelectHospital,
  onNavigateTab,
}: AdminAnalyticsScreenProps) {
  const [showDetailedReports, setShowDetailedReports] = useState(false);
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'month'>('today');

  // Dynamic calculations with hospital-specific scoping
  const hospitalData: Record<
    string,
    {
      totalPatients: number;
      avgVisitTime: number;
      activeQueue: number;
      doctors: number;
      high: number;
      med: number;
      low: number;
      deptLoads: { name: string; load: number; color: string; textColor: string; bgLight: string }[];
      alerts: { id: string; type: 'critical' | 'warning' | 'info'; icon: typeof AlertTriangle; iconColor: string; iconBg: string; title: string; time: string; detail: string }[];
    }
  > = {
    all: {
      totalPatients: 128,
      avgVisitTime: 18,
      activeQueue: 35,
      doctors: 8,
      high: 5,
      med: 12,
      low: 18,
      deptLoads: [
        { name: 'General OPD', load: 80, color: 'bg-red-600', textColor: 'text-red-700', bgLight: 'bg-red-50' },
        { name: 'Pediatrics', load: 60, color: 'bg-amber-500', textColor: 'text-amber-700', bgLight: 'bg-amber-50' },
        { name: 'Orthopedics', load: 45, color: 'bg-emerald-600', textColor: 'text-emerald-700', bgLight: 'bg-emerald-50' },
        { name: 'Pharmacy', load: 70, color: 'bg-blue-600', textColor: 'text-blue-700', bgLight: 'bg-blue-50' },
      ],
      alerts: [
        { id: 'alt-1', type: 'critical', icon: AlertTriangle, iconColor: 'text-red-600', iconBg: 'bg-red-100', title: 'High wait time in General OPD', time: '2m ago', detail: 'Average queue wait exceeded 30-minute benchmark' },
        { id: 'alt-2', type: 'warning', icon: AlertTriangle, iconColor: 'text-amber-600', iconBg: 'bg-amber-100', title: 'Pharmacy queue > threshold', time: '5m ago', detail: '14 patients awaiting antibiotic dispensing' },
        { id: 'alt-3', type: 'info', icon: CheckCircle2, iconColor: 'text-emerald-600', iconBg: 'bg-emerald-100', title: 'Doctor Dr. Shah logged in', time: '8m ago', detail: 'Assigned to OPD Consultation Room 2' },
      ],
    },
    'HOSP-001': {
      totalPatients: 46,
      avgVisitTime: 14,
      activeQueue: 12,
      doctors: 3,
      high: 2,
      med: 4,
      low: 6,
      deptLoads: [
        { name: 'General OPD', load: 65, color: 'bg-amber-600', textColor: 'text-amber-700', bgLight: 'bg-amber-50' },
        { name: 'Pediatrics', load: 40, color: 'bg-emerald-500', textColor: 'text-emerald-700', bgLight: 'bg-emerald-50' },
        { name: 'Orthopedics', load: 25, color: 'bg-emerald-600', textColor: 'text-emerald-700', bgLight: 'bg-emerald-50' },
        { name: 'Pharmacy', load: 55, color: 'bg-blue-600', textColor: 'text-blue-700', bgLight: 'bg-blue-50' },
      ],
      alerts: [
        { id: 'alt-h1-1', type: 'info', icon: CheckCircle2, iconColor: 'text-emerald-600', iconBg: 'bg-emerald-100', title: 'Cold chain vaccine temperature verified', time: '4m ago', detail: 'Solar ILR reading steady at 3.6°C' },
        { id: 'alt-h1-2', type: 'info', icon: CheckCircle2, iconColor: 'text-emerald-600', iconBg: 'bg-emerald-100', title: 'Dr. Suresh Rao logged in', time: '9m ago', detail: 'OPD Room 1 — 6 patients cleared' },
        { id: 'alt-h1-3', type: 'warning', icon: AlertTriangle, iconColor: 'text-amber-600', iconBg: 'bg-amber-100', title: 'NFC Card stock low (18 cards left)', time: '25m ago', detail: 'Request re-supply from Satara Civil depot' },
      ],
    },
    'HOSP-002': {
      totalPatients: 58,
      avgVisitTime: 21,
      activeQueue: 16,
      doctors: 4,
      high: 2,
      med: 6,
      low: 8,
      deptLoads: [
        { name: 'General OPD', load: 85, color: 'bg-red-600', textColor: 'text-red-700', bgLight: 'bg-red-50' },
        { name: 'Pediatrics', load: 70, color: 'bg-amber-500', textColor: 'text-amber-700', bgLight: 'bg-amber-50' },
        { name: 'Orthopedics', load: 50, color: 'bg-emerald-600', textColor: 'text-emerald-700', bgLight: 'bg-emerald-50' },
        { name: 'Pharmacy', load: 80, color: 'bg-red-600', textColor: 'text-red-700', bgLight: 'bg-red-50' },
      ],
      alerts: [
        { id: 'alt-h2-1', type: 'critical', icon: AlertTriangle, iconColor: 'text-red-600', iconBg: 'bg-red-100', title: 'High wait time in General OPD', time: '2m ago', detail: 'Average queue wait reached 28 minutes' },
        { id: 'alt-h2-2', type: 'warning', icon: AlertTriangle, iconColor: 'text-amber-600', iconBg: 'bg-amber-100', title: 'Pharmacy queue > threshold', time: '5m ago', detail: '14 patients awaiting medication dispensing' },
        { id: 'alt-h2-3', type: 'info', icon: CheckCircle2, iconColor: 'text-emerald-600', iconBg: 'bg-emerald-100', title: 'Dr. Anita Deshmukh on duty', time: '18m ago', detail: 'Handling Pediatric priority cases' },
      ],
    },
    'HOSP-003': {
      totalPatients: 24,
      avgVisitTime: 26,
      activeQueue: 7,
      doctors: 5,
      high: 1,
      med: 2,
      low: 4,
      deptLoads: [
        { name: 'General OPD', load: 92, color: 'bg-red-600', textColor: 'text-red-700', bgLight: 'bg-red-50' },
        { name: 'Pediatrics', load: 80, color: 'bg-red-500', textColor: 'text-red-700', bgLight: 'bg-red-50' },
        { name: 'Orthopedics', load: 75, color: 'bg-amber-600', textColor: 'text-amber-700', bgLight: 'bg-amber-50' },
        { name: 'Pharmacy', load: 88, color: 'bg-red-600', textColor: 'text-red-700', bgLight: 'bg-red-50' },
      ],
      alerts: [
        { id: 'alt-h3-1', type: 'critical', icon: AlertTriangle, iconColor: 'text-red-600', iconBg: 'bg-red-100', title: 'ICU Bed Occupancy > 85%', time: '3m ago', detail: '18 of 20 ICU beds currently occupied' },
        { id: 'alt-h3-2', type: 'warning', icon: AlertTriangle, iconColor: 'text-amber-600', iconBg: 'bg-amber-100', title: 'Cross-Facility Referral Incoming', time: '11m ago', detail: 'Patient transferred from Rampur PHC' },
        { id: 'alt-h3-3', type: 'info', icon: CheckCircle2, iconColor: 'text-emerald-600', iconBg: 'bg-emerald-100', title: 'Emergency Trauma Wing Active', time: '16m ago', detail: '3 on-call surgeons verified' },
      ],
    },
  };

  const currentHospitalKey = selectedHospital ? selectedHospital.id : 'all';
  const currentMetrics = hospitalData[currentHospitalKey] || hospitalData.all;

  const totalPatientsToday = currentMetrics.totalPatients;
  const avgVisitTime = currentMetrics.avgVisitTime;
  const activeQueueCount = currentMetrics.activeQueue;
  const doctorsOnDuty = currentMetrics.doctors;

  const highPriorityQueue = currentMetrics.high;
  const mediumPriorityQueue = currentMetrics.med;
  const lowPriorityQueue = currentMetrics.low;

  // Donut SVG Math
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const totalQueue = highPriorityQueue + mediumPriorityQueue + lowPriorityQueue;
  const highRatio = highPriorityQueue / totalQueue;
  const medRatio = mediumPriorityQueue / totalQueue;
  const lowRatio = lowPriorityQueue / totalQueue;

  const highOffset = 0;
  const medOffset = -(circumference * highRatio);
  const lowOffset = -(circumference * (highRatio + medRatio));

  const deptLoads = currentMetrics.deptLoads;
  const recentAlerts = currentMetrics.alerts;

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto pb-10">
      {/* Top Hospital Node Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-800 text-white flex items-center justify-center flex-shrink-0">
            <Building2 className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                {selectedHospital ? selectedHospital.name : 'Central Master Registry (All Hospitals)'}
              </h2>
              <StatusBadge variant="teal">
                {selectedHospital ? selectedHospital.code : 'FEDERATED-CLOUD'}
              </StatusBadge>
            </div>
            <p className="text-xs text-slate-500">
              Admin: <span className="font-semibold text-slate-700">{adminName}</span> ({adminId}) &middot; Scoped Node Server
            </p>
          </div>
        </div>

        {/* Hospital Switcher Dropdown */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 hidden sm:inline">Facility Scope:</span>
          <select
            value={selectedHospital?.id ?? 'all'}
            onChange={(e) => {
              const val = e.target.value;
              if (val === 'all') {
                onSelectHospital(null);
              } else {
                const found = DEMO_HOSPITALS.find((h) => h.id === val);
                onSelectHospital(found || null);
              }
            }}
            className="input-field py-2 px-3 text-xs bg-slate-50 font-semibold text-slate-800 border-brand-300 focus:ring-brand-500 cursor-pointer"
          >
            <option value="all">🏢 Central Master (All 3 Hospitals Aggregated)</option>
            {DEMO_HOSPITALS.map((h) => (
              <option key={h.id} value={h.id}>
                🏥 {h.name} ({h.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* TOP 4 STAT CARDS — Matches mockup */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Patients */}
        <div className="card p-5 bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow text-center flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">Total Patients</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Today</p>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 my-2">{totalPatientsToday}</p>
          <div className="flex items-center justify-center gap-1 text-[11px] text-emerald-600 font-semibold">
            <TrendingUp className="w-3.5 h-3.5" /> +12% vs yesterday
          </div>
        </div>

        {/* Avg. Visit Time */}
        <div className="card p-5 bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow text-center flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">Avg. Visit Time</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Today</p>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 my-2">
            {avgVisitTime} <span className="text-base font-normal text-slate-500">min</span>
          </p>
          <div className="flex items-center justify-center gap-1 text-[11px] text-emerald-600 font-semibold">
            <Clock className="w-3.5 h-3.5" /> 4 min faster
          </div>
        </div>

        {/* Active Queue */}
        <div className="card p-5 bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow text-center flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">Active Queue</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Now</p>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 my-2">{activeQueueCount}</p>
          <div className="flex items-center justify-center gap-1 text-[11px] text-amber-600 font-semibold">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" /> Live triage flow
          </div>
        </div>

        {/* Doctors On Duty */}
        <div className="card p-5 bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow text-center flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">Doctors On Duty</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Active</p>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 my-2">{doctorsOnDuty}</p>
          <div className="flex items-center justify-center gap-1 text-[11px] text-teal-600 font-semibold">
            <Stethoscope className="w-3.5 h-3.5" /> 100% staff coverage
          </div>
        </div>
      </div>

      {/* MIDDLE 2-COLUMN SECTION: Queue Snapshot & Load by Department */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Queue Snapshot with Donut Chart */}
        <div className="card p-6 bg-white border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-6">
            Queue Snapshot
          </h3>

          <div className="flex items-center justify-around flex-wrap gap-4">
            {/* Donut chart */}
            <div className="relative w-36 h-36 flex items-center justify-center flex-shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                {/* Background ring */}
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  className="text-slate-100"
                  strokeWidth="14"
                  stroke="currentColor"
                  fill="transparent"
                />
                {/* Low segment (green) */}
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  className="text-emerald-500"
                  strokeWidth="14"
                  strokeDasharray={`${circumference * lowRatio} ${circumference}`}
                  strokeDashoffset={lowOffset}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="transparent"
                />
                {/* Medium segment (orange) */}
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  className="text-amber-500"
                  strokeWidth="14"
                  strokeDasharray={`${circumference * medRatio} ${circumference}`}
                  strokeDashoffset={medOffset}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="transparent"
                />
                {/* High segment (red) */}
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  className="text-red-600"
                  strokeWidth="14"
                  strokeDasharray={`${circumference * highRatio} ${circumference}`}
                  strokeDashoffset={highOffset}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="transparent"
                />
              </svg>
              {/* Center text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-slate-900 leading-tight">
                  {totalQueue}
                </span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  Total
                </span>
              </div>
            </div>

            {/* Legend */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-red-600 flex-shrink-0" />
                <span className="text-xs font-semibold text-slate-700">
                  High ({highPriorityQueue})
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-amber-500 flex-shrink-0" />
                <span className="text-xs font-semibold text-slate-700">
                  Medium ({mediumPriorityQueue})
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded-full bg-emerald-500 flex-shrink-0" />
                <span className="text-xs font-semibold text-slate-700">
                  Low ({lowPriorityQueue})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Load by Department */}
        <div className="card p-6 bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-5">
            Load by Department
          </h3>

          <div className="space-y-4">
            {deptLoads.map((dept) => (
              <div key={dept.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-800">{dept.name}</span>
                  <span className={dept.textColor}>{dept.load}%</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden p-0.5">
                  <div
                    className={`h-full ${dept.color} rounded-full transition-all duration-500 ease-out`}
                    style={{ width: `${dept.load}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: Recent Alerts & View Detailed Reports Button */}
      <div className="card p-6 bg-white border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
          Recent Alerts
        </h3>

        <div className="space-y-2.5">
          {recentAlerts.map((alert) => {
            const Icon = alert.icon;
            return (
              <div
                key={alert.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 border border-slate-100 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg ${alert.iconBg} flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-4 h-4 ${alert.iconColor}`} />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-slate-900">{alert.title}</p>
                    <p className="text-[11px] text-slate-500">{alert.detail}</p>
                  </div>
                </div>
                <span className="text-xs text-slate-400 font-mono flex-shrink-0">{alert.time}</span>
              </div>
            );
          })}
        </div>

        {/* View Detailed Reports Button */}
        <button
          onClick={() => setShowDetailedReports(true)}
          className="w-full py-3 px-4 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
        >
          <Activity className="w-4 h-4 text-brand-600" />
          View Detailed Reports
        </button>
      </div>

      {/* DETAILED REPORTS MODAL */}
      {showDetailedReports && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="card max-w-3xl w-full p-6 sm:p-8 bg-white max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Hospital Analytics & Node Audit</h3>
                  <p className="text-xs text-slate-500">
                    Comprehensive performance breakdown across rural health nodes
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDetailedReports(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Time range selector */}
            <div className="flex gap-2">
              {(['today', 'week', 'month'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setTimeRange(r)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                    timeRange === r
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {/* Multi-Hospital Comparison Table */}
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                Multi-Hospital Scoped Performance
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
                    <tr>
                      <th className="p-3">Hospital Node</th>
                      <th className="p-3">Node Type</th>
                      <th className="p-3">Today's Visits</th>
                      <th className="p-3">Local Queue</th>
                      <th className="p-3">Sync Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {DEMO_HOSPITALS.map((h, i) => (
                      <tr key={h.id} className="hover:bg-slate-50">
                        <td className="p-3 font-semibold text-slate-900">{h.name}</td>
                        <td className="p-3 text-slate-600">{h.type}</td>
                        <td className="p-3 font-mono font-bold text-slate-800">
                          {i === 0 ? '128' : i === 1 ? '245' : '410'}
                        </td>
                        <td className="p-3 font-mono">{i === 0 ? '35' : i === 1 ? '48' : '82'}</td>
                        <td className="p-3">
                          <StatusBadge variant={h.nodeStatus === 'online' ? 'green' : 'teal'}>
                            {h.nodeStatus}
                          </StatusBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Federated Architecture Notice */}
            <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-teal-400" />
                <h5 className="text-xs font-bold uppercase tracking-wider text-teal-300">
                  Federated Patient Privacy & Data Scoping
                </h5>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Universal Health Identity (NFC/QR) acts as the global patient key. Local hospital nodes only store
                visit records, queue logs, and prescriptions originating at that specific facility. The Central Master Registry
                maintains the unified patient record for safe cross-facility patient transfer.
              </p>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                onClick={() => {
                  alert('Analytics report exported as CSV/PDF summary.');
                }}
                className="btn-secondary text-xs flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Export Analytics
              </button>
              <button
                onClick={() => setShowDetailedReports(false)}
                className="btn-primary text-xs"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
