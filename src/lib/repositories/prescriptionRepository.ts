import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Prescription, MedicationRoute } from '@/types';

const COLLECTION = 'prescriptions';

function docToRx(id: string, data: DocumentData): Prescription {
  return {
    id,
    patientId: data.patientId ?? '',
    doctorId: data.doctorId ?? '',
    doctorName: data.doctorName ?? '',
    medicationName: data.medicationName ?? '',
    dosage: data.dosage ?? '',
    route: (data.route ?? 'Oral') as MedicationRoute,
    instructions: data.instructions ?? '',
    status: data.status ?? 'active',
    createdAt: data.createdAt ?? '',
  };
}

export async function getAllPrescriptions(): Promise<Prescription[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs.map((d) => docToRx(d.id, d.data()));
}

export async function getPrescriptionsForPatient(patientId: string): Promise<Prescription[]> {
  const q = query(
    collection(db, COLLECTION),
    where('patientId', '==', patientId),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToRx(d.id, d.data()));
}

export async function getActivePrescriptionsForPatient(patientId: string): Promise<Prescription[]> {
  const q = query(
    collection(db, COLLECTION),
    where('patientId', '==', patientId),
    where('status', '==', 'active'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToRx(d.id, d.data()));
}

export interface NewPrescriptionInput {
  patientId: string;
  doctorId: string;
  doctorName: string;
  medicationName: string;
  dosage: string;
  route: MedicationRoute;
  instructions: string;
}

export async function addPrescription(input: NewPrescriptionInput): Promise<Prescription> {
  const data = {
    ...input,
    status: 'active' as const,
    createdAt: new Date().toISOString(),
  };
  const ref = await addDoc(collection(db, COLLECTION), data);
  return { id: ref.id, ...data };
}

export async function updatePrescriptionStatus(
  id: string,
  status: Prescription['status'],
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), { status });
}
