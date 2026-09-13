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
import type { DispensingRecord } from '@/types';
import { decreaseInventory } from './inventoryRepository';
import { updatePrescriptionStatus } from './prescriptionRepository';

const COLLECTION = 'dispensing';

function docToDisp(id: string, data: DocumentData): DispensingRecord {
  return {
    id,
    patientId: data.patientId ?? '',
    patientName: data.patientName ?? '',
    prescriptionId: data.prescriptionId,
    pharmacistId: data.pharmacistId ?? '',
    pharmacistName: data.pharmacistName ?? '',
    medicationName: data.medicationName ?? '',
    quantity: data.quantity ?? 0,
    notes: data.notes ?? '',
    createdAt: data.createdAt ?? '',
  };
}

export async function getAllDispensing(): Promise<DispensingRecord[]> {
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToDisp(d.id, d.data()));
}

export async function getDispensingForPatient(patientId: string): Promise<DispensingRecord[]> {
  const q = query(
    collection(db, COLLECTION),
    where('patientId', '==', patientId),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToDisp(d.id, d.data()));
}

export interface NewDispensingInput {
  patientId: string;
  patientName: string;
  prescriptionId?: string;
  pharmacistId: string;
  pharmacistName: string;
  medicationName: string;
  quantity: number;
  notes: string;
}

export async function addDispensingRecord(
  input: NewDispensingInput,
): Promise<DispensingRecord> {
  const data = {
    ...input,
    createdAt: new Date().toISOString(),
  };
  const ref = await addDoc(collection(db, COLLECTION), data);

  // Side effects: decrease inventory and mark prescription dispensed
  await decreaseInventory(input.medicationName, input.quantity);
  if (input.prescriptionId) {
    await updatePrescriptionStatus(input.prescriptionId, 'dispensed');
  }

  return { id: ref.id, ...data };
}
