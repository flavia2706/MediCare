import {
  collection,
  getDocs,
  addDoc,
  query,
  orderBy,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { AuditEntry } from '@/types';

const COLLECTION = 'auditLogs';

function docToAudit(data: DocumentData): AuditEntry {
  return {
    time: data.time ?? '',
    staff: data.staff ?? '',
    device: data.device ?? '',
    operation: data.operation ?? '',
    patientId: data.patientId ?? '',
    operationId: data.operationId ?? '',
    status: data.status ?? 'Pending',
  };
}

export async function getAllAudit(): Promise<AuditEntry[]> {
  const q = query(collection(db, COLLECTION), orderBy('time', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToAudit(d.data()));
}

export async function addAuditEntry(entry: Omit<AuditEntry, 'time'>): Promise<void> {
  const time = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  await addDoc(collection(db, COLLECTION), { ...entry, time });
}
