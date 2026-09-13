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
import type { SymptomRecord } from '@/types';

const COLLECTION = 'patients';

function subCol(patientId: string) {
  return collection(db, COLLECTION, patientId, 'symptoms');
}

function docToSymptom(id: string, data: DocumentData): SymptomRecord {
  return {
    id,
    patientId: data.patientId ?? '',
    recordedBy: data.recordedBy ?? '',
    recordedByRole: data.recordedByRole ?? '',
    symptoms: data.symptoms ?? [],
    duration: data.duration ?? '',
    severity: data.severity ?? '',
    notes: data.notes ?? '',
    priority: data.priority ?? '',
    priorityOverridden: data.priorityOverridden ?? false,
    overrideReason: data.overrideReason ?? '',
    createdAt: data.createdAt ?? '',
  };
}

export async function getSymptomsForPatient(patientId: string): Promise<SymptomRecord[]> {
  const q = query(subCol(patientId), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToSymptom(d.id, d.data()));
}

export interface NewSymptomInput {
  patientId: string;
  recordedBy: string;
  recordedByRole: string;
  symptoms: string[];
  duration: string;
  severity: string;
  notes: string;
  priority: string;
  priorityOverridden: boolean;
  overrideReason: string;
}

export async function addSymptomRecord(input: NewSymptomInput): Promise<SymptomRecord> {
  const data = {
    ...input,
    createdAt: new Date().toISOString(),
  };
  const ref = await addDoc(subCol(input.patientId), data);
  return { id: ref.id, ...data };
}
