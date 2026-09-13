import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { QueueEntry, QueueStatus } from '@/types';

const COLLECTION = 'queue';

function docToQueue(id: string, data: DocumentData): QueueEntry {
  return {
    id,
    patientId: data.patientId ?? '',
    patientName: data.patientName ?? '',
    priority: data.priority ?? 'low',
    status: data.status ?? 'waiting',
    arrivalTime: data.arrivalTime ?? '',
    assignedDoctor: data.assignedDoctor,
    department: data.department,
    ward: data.ward,
    notes: data.notes,
    createdAt: data.createdAt ?? '',
  };
}

export async function getAllQueueEntries(): Promise<QueueEntry[]> {
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToQueue(d.id, d.data()));
}

export async function getQueueByStatus(status: QueueStatus): Promise<QueueEntry[]> {
  const q = query(collection(db, COLLECTION), where('status', '==', status));
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToQueue(d.id, d.data()));
}

export async function addQueueEntry(
  entry: Omit<QueueEntry, 'id' | 'createdAt'>,
): Promise<QueueEntry> {
  const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  const data = {
    ...entry,
    arrivalTime: entry.arrivalTime || now,
    createdAt: new Date().toISOString(),
  };
  const ref = await addDoc(collection(db, COLLECTION), data);
  return { id: ref.id, ...data } as QueueEntry;
}

export async function updateQueueStatus(
  patientId: string,
  status: QueueStatus,
  extra?: Partial<QueueEntry>,
): Promise<void> {
  // Find all active queue entries for this patient and update them
  const q = query(collection(db, COLLECTION), where('patientId', '==', patientId));
  const snap = await getDocs(q);
  if (snap.empty) return;
  for (const entryDoc of snap.docs) {
    await updateDoc(doc(db, COLLECTION, entryDoc.id), {
      status,
      ...extra,
    });
  }
}

export async function updateQueueEntryStatus(
  entryId: string,
  status: QueueStatus,
  extra?: Partial<QueueEntry>,
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, entryId), {
    status,
    ...extra,
  });
}

export async function updateQueuePriority(
  patientId: string,
  priority: 'high' | 'medium' | 'low',
  extra?: Partial<QueueEntry>,
): Promise<void> {
  const q = query(collection(db, COLLECTION), where('patientId', '==', patientId));
  const snap = await getDocs(q);
  if (snap.empty) return;
  for (const entryDoc of snap.docs) {
    await updateDoc(doc(db, COLLECTION, entryDoc.id), {
      priority,
      ...extra,
    });
  }
}

export async function updateQueueEntryPriority(
  entryId: string,
  priority: 'high' | 'medium' | 'low',
  extra?: Partial<QueueEntry>,
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, entryId), {
    priority,
    ...extra,
  });
}

export async function expediteQueueEntry(
  patientId: string,
  reason: string = 'Prolonged wait-time nurse override',
): Promise<void> {
  const q = query(collection(db, COLLECTION), where('patientId', '==', patientId));
  const snap = await getDocs(q);
  if (snap.empty) return;
  for (const entryDoc of snap.docs) {
    await updateDoc(doc(db, COLLECTION, entryDoc.id), {
      priority: 'high',
      notes: reason,
      createdAt: new Date(Date.now() + 1000 * 60 * 60).toISOString(),
    });
  }
}

export async function removeFromQueue(patientId: string): Promise<void> {
  const q = query(collection(db, COLLECTION), where('patientId', '==', patientId));
  const snap = await getDocs(q);
  for (const d of snap.docs) {
    await deleteDoc(doc(db, COLLECTION, d.id));
  }
}

export async function getQueueEntryForPatient(patientId: string): Promise<QueueEntry | null> {
  const q = query(collection(db, COLLECTION), where('patientId', '==', patientId));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return docToQueue(d.id, d.data());
}

/**
 * Real-time queue listener. Returns an unsubscribe function.
 */
export function onQueueSnapshot(
  callback: (entries: QueueEntry[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => docToQueue(d.id, d.data())));
    },
    onError,
  );
}
