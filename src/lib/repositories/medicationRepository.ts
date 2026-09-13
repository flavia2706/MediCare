import {
  collection,
  getDocs,
  addDoc,
  query,
  where,
  orderBy,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { MedicationEntry, MedicationRoute } from '@/types';

const COLLECTION = 'patients';

function subCol(patientId: string) {
  return collection(db, COLLECTION, patientId, 'medications');
}

function docToMed(id: string, data: DocumentData): MedicationEntry {
  return {
    id,
    patientId: data.patientId ?? '',
    medicationName: data.medicationName ?? '',
    dosage: data.dosage ?? '',
    route: (data.route ?? 'Oral') as MedicationRoute,
    administeredAt: data.administeredAt ?? '',
    administeredBy: data.administeredBy ?? '',
    notes: data.notes,
    nextDoseAt: data.nextDoseAt,
  };
}

export interface NewMedicationInput {
  patientId: string;
  medicationName: string;
  dosage: string;
  route: MedicationRoute;
  administeredBy: string;
  notes?: string;
  nextDoseAt?: string;
}

export async function addMedication(input: NewMedicationInput): Promise<MedicationEntry> {
  const data: Record<string, unknown> = {
    patientId: input.patientId,
    medicationName: input.medicationName.trim(),
    dosage: input.dosage.trim(),
    route: input.route,
    administeredBy: input.administeredBy || 'PHC-STAFF',
    administeredAt: new Date().toISOString(),
  };

  if (input.notes && input.notes.trim()) {
    data.notes = input.notes.trim();
  }
  if (input.nextDoseAt && input.nextDoseAt.trim()) {
    data.nextDoseAt = input.nextDoseAt.trim();
  }

  const ref = await addDoc(subCol(input.patientId), data);
  return { id: ref.id, ...data } as MedicationEntry;
}

export async function getMedicationsForPatient(
  patientId: string,
  limit?: number,
): Promise<MedicationEntry[]> {
  try {
    const q = query(subCol(patientId), orderBy('administeredAt', 'desc'));
    const snap = await getDocs(q);
    const meds = snap.docs.map((d) => docToMed(d.id, d.data()));
    return limit ? meds.slice(0, limit) : meds;
  } catch (err) {
    console.warn('[medicationRepository] getMedicationsForPatient error:', err);
    return [];
  }
}
