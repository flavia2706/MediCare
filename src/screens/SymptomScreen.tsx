import { useState } from 'react';
import { ClipboardList, Check, ArrowRight, Clock, Activity, FileEdit, Plus, X } from 'lucide-react';
import { ScreenHeader, StatusBadge } from '@/components/ui';
import { SYMPTOM_OPTIONS } from '@/data/demoData';
import AIPrioritizationBuffer from '@/components/AIPrioritizationBuffer';
import type { Patient, UserRole } from '@/types';

export interface SymptomData {
  symptoms: string[];
  duration: string;
  severity: string;
  notes: string;
}

interface SymptomScreenProps {
  onAssess: (data: SymptomData) => void;
  patient?: Patient | null;
  staffId?: string;
  staffRole?: UserRole;
}

export default function SymptomScreen({ onAssess, patient, staffId, staffRole }: SymptomScreenProps) {
  const [symptoms, setSymptoms] = useState(SYMPTOM_OPTIONS);
  const [customSymptoms, setCustomSymptoms] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [duration, setDuration] = useState('2');
  const [severity, setSeverity] = useState('high');
  const [notes, setNotes] = useState('');
  const [showAIBuffer, setShowAIBuffer] = useState(false);

  const addCustomSymptom = () => {
    const trimmed = customInput.trim();
    if (!trimmed) return;
    if (customSymptoms.some((s) => s.toLowerCase() === trimmed.toLowerCase())) return;
    if (symptoms.some((s) => s.label.toLowerCase() === trimmed.toLowerCase())) return;
    setCustomSymptoms((prev) => [...prev, trimmed]);
    setCustomInput('');
  };

  const removeCustomSymptom = (idx: number) => {
    setCustomSymptoms((prev) => prev.filter((_, i) => i !== idx));
  };

  const selectedCount = symptoms.filter((s) => s.selected).length + customSymptoms.length;
  const allSelectedLabels = [
    ...symptoms.filter((s) => s.selected).map((s) => s.label),
    ...customSymptoms,
  ];

  const toggleSymptom = (idx: number) => {
    setSymptoms((prev) =>
      prev.map((s, i) => ({ ...s, selected: i === idx ? !s.selected : s.selected }))
    );
  };

  return (
    <div className="animate-fade-in max-w-3xl mx-auto">
      <ScreenHeader
        title="Record Current Symptoms"
        subtitle="Staff-Review Priority Support — not a diagnosis"
      >
        <StatusBadge variant="blue">
          {selectedCount} selected
        </StatusBadge>
      </ScreenHeader>

      <div className="card p-6">
        {/* Symptom grid */}
        <div className="mb-6">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-3 block">
            Symptoms
          </label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
            {symptoms.map((s, i) => (
              <button
                key={i}
                onClick={() => toggleSymptom(i)}
                className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border-2 transition-all duration-200 text-left ${
                  s.selected
                    ? 'border-brand-500 bg-brand-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 ${
                    s.selected ? 'bg-brand-600' : 'bg-slate-100'
                  }`}
                >
                  {s.selected && <Check className="w-3.5 h-3.5 text-white" />}
                </div>
                <span
                  className={`text-sm font-medium ${
                    s.selected ? 'text-brand-900' : 'text-slate-700'
                  }`}
                >
                  {s.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Custom symptom input */}
        <div className="mb-6">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-3 block">
            Other Symptom (type your own)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomSymptom();
                }
              }}
              placeholder="e.g. Dizziness, Blurred vision..."
              className="input-field"
            />
            <button
              onClick={addCustomSymptom}
              disabled={!customInput.trim()}
              className="btn-primary whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
          {customSymptoms.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {customSymptoms.map((s, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 text-sm font-medium"
                >
                  {s}
                  <button
                    onClick={() => removeCustomSymptom(i)}
                    className="text-brand-400 hover:text-brand-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Duration */}
        <div className="mb-6">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-3 block">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Symptom Duration
            </span>
          </label>
          <div className="flex flex-wrap gap-2">
            {['< 12 hours', '12 hours', '1 day', '2 days', '3 days', '> 3 days'].map((d) => (
              <button
                key={d}
                onClick={() => setDuration(d)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
                  duration === d
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Severity */}
        <div className="mb-6">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-3 block">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" /> Severity (patient-reported)
            </span>
          </label>
          <div className="flex gap-2">
            {[
              { label: 'Mild', color: 'emerald' },
              { label: 'Moderate', color: 'amber' },
              { label: 'High', color: 'red' },
            ].map((s) => (
              <button
                key={s.label}
                onClick={() => setSeverity(s.label.toLowerCase())}
                className={`flex-1 px-4 py-3 rounded-xl text-sm font-semibold border-2 transition-all ${
                  severity === s.label.toLowerCase()
                    ? s.label === 'Mild'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-400'
                      : s.label === 'Moderate'
                      ? 'bg-amber-50 text-amber-700 border-amber-400'
                      : 'bg-red-50 text-red-700 border-red-400'
                    : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Staff notes */}
        <div className="mb-6">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2 block">
            <span className="flex items-center gap-1.5">
              <FileEdit className="w-3.5 h-3.5" /> Staff Notes
            </span>
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Additional observations..."
            className="input-field resize-none"
          />
        </div>

        {/* Summary */}
        <div className="bg-slate-50 rounded-xl p-4 mb-6">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Summary</p>
          <div className="flex flex-wrap items-center gap-2">
            {allSelectedLabels.map((label, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 text-xs font-semibold">
                <Check className="w-3 h-3" /> {label}
              </span>
            ))}
            <span className="text-xs text-slate-400 ml-2">Duration: <strong className="text-slate-600">{duration}</strong></span>
            <span className="text-xs text-slate-400">Severity: <strong className="text-slate-600 capitalize">{severity}</strong></span>
          </div>
        </div>

        <button
          onClick={() => {
            setShowAIBuffer(true);
          }}
          className="btn-primary w-full py-3 flex items-center justify-center gap-2"
        >
          Assess Priority with AI
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <p className="text-center text-xs text-slate-400 mt-4 max-w-md mx-auto">
        This tool provides explainable AI-assisted priority support for healthcare staff.
        Final triage decisions remain with licensed medical staff.
      </p>

      {showAIBuffer && (
        <AIPrioritizationBuffer
          patientName={patient?.name || 'Patient'}
          patientAge={patient?.age || 52}
          symptomsCount={allSelectedLabels.length}
          assignedPriority={severity === 'high' ? 'high' : severity === 'moderate' ? 'medium' : 'low'}
          title="Clinical Triage AI Analysis"
          subtitle="Firebase AI Logic synthesizing symptom urgency & queue depth via hybrid inference"
          onComplete={() => {
            setShowAIBuffer(false);
            onAssess({
              symptoms: allSelectedLabels,
              duration: `${duration} days`,
              severity,
              notes,
            });
          }}
        />
      )}
    </div>
  );
}
