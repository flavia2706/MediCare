import { useState, useMemo } from 'react';
import {
  Pill,
  AlertTriangle,
  Package,
  ArrowRight,
  Minus,
  Plus,
  Check,
  X,
  Save,
  User,
  Search,
  ScanLine,
  FileText,
  Clock,
  Lock,
  Loader2,
} from 'lucide-react';
import { ScreenHeader, StatusBadge, ConnectivityIndicator, SectionCard } from '@/components/ui';
import { usePatients } from '@/lib/hooks/usePatients';
import { useFirestoreQuery } from '@/lib/hooks/useFirestoreQuery';
import { getActivePrescriptionsForPatient, getAllInventory, addDispensingRecord, getAllDispensing } from '@/data/patientStore';
import { updateInventoryStock } from '@/lib/repositories/inventoryRepository';
import type { Patient, InventoryItem, Prescription, DispensingRecord } from '@/types';

interface PharmacyScreenProps {
  connectivity: 'online' | 'offline';
  pharmacistId: string;
  pharmacistName: string;
  onScanPatient: () => void;
}

export default function PharmacyScreen({ connectivity, pharmacistId, pharmacistName }: PharmacyScreenProps) {
  const { data: inventoryData, loading: inventoryLoading, refetch: refetchInventory } = useFirestoreQuery<InventoryItem[]>(
    () => getAllInventory(),
    [],
  );
  const inventory = inventoryData ?? [];

  const { patients: allPatients, loading: patientsLoading } = usePatients();

  const { data: dispensingData, refetch: refetchDispensing } = useFirestoreQuery<DispensingRecord[]>(
    () => getAllDispensing(),
    [],
  );
  const dispensingHistory = dispensingData ?? [];

  const [showDispense, setShowDispense] = useState(false);
  const [dispenseStep, setDispenseStep] = useState<'select-patient' | 'view-rx' | 'confirm'>('select-patient');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [activeRx, setActiveRx] = useState<Prescription[]>([]);
  const [loadingRx, setLoadingRx] = useState(false);
  const [selectedRx, setSelectedRx] = useState<Prescription | null>(null);
  const [dispenseQty, setDispenseQty] = useState(1);
  const [dispenseNote, setDispenseNote] = useState('');
  const [dispenseDone, setDispenseDone] = useState(false);
  const [submittingDispense, setSubmittingDispense] = useState(false);
  const [editingInvId, setEditingInvId] = useState<string | null>(null);
  const [adjustAmount, setAdjustAmount] = useState(0);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const getStatus = (m: InventoryItem) => (m.stock < m.threshold ? 'low' : 'ok');
  const lowStock = inventory.filter((m) => m.stock < m.threshold);

  const filteredPatients = useMemo(() => {
    if (!searchQuery.trim()) return allPatients;
    const q = searchQuery.trim().toLowerCase();
    return allPatients.filter((p) => {
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.cardId.toLowerCase().includes(q) ||
        (p.phone ?? '').includes(q)
      );
    });
  }, [allPatients, searchQuery]);

  const resetDispense = () => {
    setShowDispense(false);
    setDispenseStep('select-patient');
    setSearchQuery('');
    setSelectedPatient(null);
    setActiveRx([]);
    setSelectedRx(null);
    setDispenseQty(1);
    setDispenseNote('');
    setDispenseDone(false);
  };

  const selectPatient = async (p: Patient) => {
    setSelectedPatient(p);
    setLoadingRx(true);
    setDispenseStep('view-rx');
    try {
      const rx = await getActivePrescriptionsForPatient(p.id);
      setActiveRx(rx);
    } catch (err) {
      console.error('Failed to get active prescriptions for patient', err);
      setActiveRx([]);
    } finally {
      setLoadingRx(false);
    }
  };

  const selectRx = (rx: Prescription) => {
    setSelectedRx(rx);
    setDispenseQty(1);
    setDispenseStep('confirm');
  };

  const confirmDispense = async () => {
    if (!selectedRx || !selectedPatient) return;
    setSubmittingDispense(true);
    try {
      await addDispensingRecord({
        patientId: selectedPatient.id,
        patientName: selectedPatient.name,
        prescriptionId: selectedRx.id,
        pharmacistId,
        pharmacistName,
        medicationName: selectedRx.medicationName,
        quantity: dispenseQty,
        notes: dispenseNote,
      });
      refetchInventory();
      refetchDispensing();
      setDispenseDone(true);
      setTimeout(() => resetDispense(), 3000);
    } catch (err) {
      console.error('Failed to dispense medicine', err);
    } finally {
      setSubmittingDispense(false);
    }
  };

  const applyAdjustment = async () => {
    if (!editingInvId || adjustAmount === 0) return;
    const item = inventory.find((i) => i.id === editingInvId);
    if (item) {
      const newStock = Math.max(0, item.stock + adjustAmount);
      try {
        await updateInventoryStock(item.id, newStock);
        refetchInventory();
        setSavedMsg(`${adjustAmount > 0 ? 'Restocked' : 'Adjusted'} ${Math.abs(adjustAmount)} ${item.unit} of ${item.name}`);
        setTimeout(() => setSavedMsg(null), 4000);
      } catch (err) {
        console.error('Failed to update inventory', err);
      }
    }
    setEditingInvId(null);
    setAdjustAmount(0);
  };

  return (
    <div className="animate-fade-in">
      <ScreenHeader title="Pharmacy Portal" subtitle={`${pharmacistName} — Pharmacist`}>
        <ConnectivityIndicator status={connectivity} />
      </ScreenHeader>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total Items', value: String(inventory.length), icon: Package, color: 'text-brand-600', bg: 'bg-brand-50' },
          { label: 'Low Stock', value: String(lowStock.length), icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Critical (<5)', value: String(inventory.filter((m) => m.stock < 5).length), icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Dispensed Today', value: String(dispensingHistory.length), icon: Check, color: 'text-emerald-600', bg: 'bg-emerald-50' },
        ].map((s, i) => (
          <div key={i} className="card p-4">
            <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
              <s.icon className={`w-4 h-4 ${s.color}`} />
            </div>
            <p className="text-2xl font-bold text-slate-900">{s.value}</p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      {lowStock.length > 0 && (
        <div className="rounded-2xl p-4 mb-6 bg-amber-50 border border-amber-200 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm text-amber-800"><strong>{lowStock.length} items</strong> below stock threshold.</p>
        </div>
      )}

      {savedMsg && (
        <div className="rounded-2xl p-4 mb-6 bg-emerald-50 border border-emerald-200 flex items-center gap-3 animate-fade-in-fast">
          <Check className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <p className="text-sm text-emerald-800"><strong>{savedMsg}</strong></p>
        </div>
      )}

      {/* Dispense flow */}
      <div className="flex gap-3 mb-6">
        <button onClick={() => setShowDispense(true)} className="btn-primary flex-1">
          <ScanLine className="w-4 h-4" /> Scan Patient &amp; Dispense <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Dispense modal */}
      {showDispense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto card p-6 animate-scale-in">
            {dispenseDone ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-emerald-600" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">Dispensed Successfully</h3>
                <p className="text-sm text-slate-500">
                  {dispenseQty} of {selectedRx?.medicationName} to {selectedPatient?.name}
                </p>
                <p className="text-xs text-slate-400 mt-2">Inventory updated. Transaction recorded with pharmacist ID.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-lg font-bold text-slate-900">Dispense Medicine</h3>
                  <button onClick={resetDispense} className="btn-ghost"><X className="w-4 h-4" /></button>
                </div>

                <div className="flex items-center gap-2 mb-5">
                  {['select-patient', 'view-rx', 'confirm'].map((step, i) => (
                    <div key={step} className="flex items-center gap-2 flex-1">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        dispenseStep === step || (['view-rx', 'confirm'].indexOf(dispenseStep) > i)
                          ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-400'
                      }`}>{i + 1}</div>
                      {i < 2 && <div className={`h-0.5 flex-1 ${dispenseStep === 'confirm' || (dispenseStep === 'view-rx' && i === 0) ? 'bg-amber-600' : 'bg-slate-200'}`} />}
                    </div>
                  ))}
                </div>

                {dispenseStep === 'select-patient' && (
                  <div className="space-y-4">
                    <div className="relative">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search patient by name, ID, phone..." className="input-field pl-10" />
                    </div>
                    {patientsLoading ? (
                      <div className="flex items-center justify-center py-6 gap-2 text-slate-500">
                        <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
                        <span className="text-sm">Loading patients...</span>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {filteredPatients.length === 0 ? (
                          <p className="text-sm text-slate-500 text-center py-4">No patients found.</p>
                        ) : (
                          filteredPatients.map((p) => (
                            <button key={p.id} onClick={() => selectPatient(p)} className="w-full card p-3 card-hover text-left flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center"><User className="w-4 h-4 text-amber-600" /></div>
                              <div className="flex-1">
                                <p className="text-sm font-bold text-slate-900">{p.name}</p>
                                <p className="text-xs font-mono text-slate-400">{p.id}</p>
                              </div>
                              <ArrowRight className="w-4 h-4 text-slate-300" />
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}

                {dispenseStep === 'view-rx' && selectedPatient && (
                  <div className="space-y-4">
                    <div className="card p-3 bg-amber-50 border-amber-200 flex items-center gap-3">
                      <User className="w-4 h-4 text-amber-600" />
                      <div>
                        <p className="text-sm font-bold text-slate-900">{selectedPatient.name}</p>
                        <p className="text-xs font-mono text-slate-400">{selectedPatient.id}</p>
                      </div>
                    </div>
                    {selectedPatient.allergies && selectedPatient.allergies !== 'None known' && (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200">
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        <p className="text-xs text-red-700">Allergy: {selectedPatient.allergies}</p>
                      </div>
                    )}
                    {loadingRx ? (
                      <div className="flex items-center justify-center py-6 gap-2 text-slate-500">
                        <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
                        <span className="text-sm">Fetching prescriptions...</span>
                      </div>
                    ) : activeRx.length === 0 ? (
                      <div className="text-center py-6">
                        <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm text-slate-500">No active prescriptions for this patient.</p>
                        <p className="text-xs text-slate-400 mt-1">A doctor must create a prescription first.</p>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {activeRx.map((rx) => (
                          <button key={rx.id} onClick={() => selectRx(rx)} className="w-full card p-3 card-hover text-left">
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-sm font-semibold text-slate-900">{rx.medicationName}</p>
                              <StatusBadge variant="amber">Active</StatusBadge>
                            </div>
                            <p className="text-xs text-slate-500">{rx.dosage} &middot; {rx.route}</p>
                            {rx.instructions && <p className="text-xs text-slate-400 mt-1">{rx.instructions}</p>}
                            <p className="text-xs text-slate-400 mt-1">By {rx.doctorName}</p>
                          </button>
                        ))}
                      </div>
                    )}
                    <button onClick={() => setDispenseStep('select-patient')} className="btn-secondary w-full">Back</button>
                  </div>
                )}

                {dispenseStep === 'confirm' && selectedPatient && selectedRx && (
                  <div className="space-y-4">
                    <div className="card p-4 space-y-2">
                      <div className="flex items-center justify-between"><span className="text-sm text-slate-500">Patient</span><span className="text-sm font-semibold text-slate-900">{selectedPatient.name}</span></div>
                      <div className="flex items-center justify-between"><span className="text-sm text-slate-500">Medicine</span><span className="text-sm font-semibold text-slate-900">{selectedRx.medicationName}</span></div>
                      <div className="flex items-center justify-between"><span className="text-sm text-slate-500">Dosage</span><span className="text-sm font-semibold text-slate-900">{selectedRx.dosage}</span></div>
                      <div className="flex items-center justify-between"><span className="text-sm text-slate-500">In Stock</span><span className="text-sm font-semibold text-slate-900">{inventory.find((i) => i.name === selectedRx.medicationName)?.stock ?? 'N/A'}</span></div>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Quantity to Dispense</label>
                      <div className="flex items-center gap-3">
                        <button onClick={() => setDispenseQty(Math.max(1, dispenseQty - 1))} className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-100"><Minus className="w-4 h-4" /></button>
                        <span className="text-2xl font-bold text-slate-900 w-16 text-center">{dispenseQty}</span>
                        <button onClick={() => setDispenseQty(dispenseQty + 1)} className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-100"><Plus className="w-4 h-4" /></button>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5 block">Notes (optional)</label>
                      <input type="text" value={dispenseNote} onChange={(e) => setDispenseNote(e.target.value)} placeholder="e.g. 3-day course" className="input-field" />
                    </div>
                    <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
                      <Lock className="w-4 h-4 text-slate-400" />
                      <p className="text-xs text-slate-500">Pharmacist ID, medicine, quantity, and timestamp will be recorded.</p>
                    </div>
                    <div className="flex gap-3 pt-2">
                      <button onClick={() => setDispenseStep('view-rx')} className="btn-secondary">Back</button>
                      <button onClick={confirmDispense} disabled={submittingDispense} className="btn-primary flex-1 bg-amber-600 hover:bg-amber-700 flex items-center justify-center gap-2">
                        {submittingDispense ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Confirm Dispense
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Inventory */}
      <div className="card overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Medicine Inventory</h3>
          {inventoryLoading && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
        </div>
        <div className="divide-y divide-slate-100">
          {inventory.map((m) => {
            const status = getStatus(m);
            const isEditing = editingInvId === m.id;
            return (
              <div key={m.id} className="px-5 py-4 hover:bg-slate-50/50 transition-colors">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${status === 'low' ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                      <Pill className={`w-4 h-4 ${status === 'low' ? 'text-amber-600' : 'text-emerald-600'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{m.name}</p>
                      <p className="text-xs text-slate-400">Threshold: {m.threshold} {m.unit}</p>
                    </div>
                  </div>
                  {!isEditing ? (
                    <div className="flex items-center gap-3">
                      <span className={`text-sm font-bold ${status === 'low' ? 'text-amber-600' : 'text-emerald-600'}`}>{m.stock} {m.unit}</span>
                      {status === 'low' && <StatusBadge variant="amber">Low</StatusBadge>}
                      {status === 'ok' && <StatusBadge variant="green">OK</StatusBadge>}
                      <button onClick={() => { setEditingInvId(m.id); setAdjustAmount(0); }} className="btn-ghost text-amber-600 text-xs">Adjust</button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button onClick={() => setAdjustAmount(adjustAmount - 1)} className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-100"><Minus className="w-4 h-4" /></button>
                      <span className="text-sm font-bold text-slate-900 w-16 text-center">{adjustAmount > 0 ? `+${adjustAmount}` : adjustAmount}</span>
                      <button onClick={() => setAdjustAmount(adjustAmount + 1)} className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-100"><Plus className="w-4 h-4" /></button>
                      <button onClick={applyAdjustment} disabled={adjustAmount === 0} className="btn-primary py-1.5 px-3 text-xs disabled:opacity-40"><Save className="w-3.5 h-3.5" /> Save</button>
                      <button onClick={() => setEditingInvId(null)} className="btn-ghost py-1.5 text-xs"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dispensing history */}
      {dispensingHistory.length > 0 && (
        <SectionCard title="Recent Dispensing" icon={<Clock className="w-4 h-4" />}>
          <div className="space-y-3">
            {dispensingHistory.slice(0, 5).map((d) => (
              <div key={d.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
                  <Pill className="w-4 h-4 text-amber-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-900">{d.medicationName} &times;{d.quantity}</p>
                  <p className="text-xs text-slate-500">{d.patientName} &middot; By {d.pharmacistName}</p>
                </div>
                <span className="text-xs font-mono text-slate-400">{new Date(d.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
