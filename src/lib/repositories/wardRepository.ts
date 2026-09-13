import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Ward } from '@/types';

const COLLECTION = 'wards';

function docToWard(id: string, data: DocumentData): Ward {
  return {
    id,
    name: data.name ?? '',
    type: data.type ?? '',
    totalBeds: data.totalBeds ?? 0,
    occupiedBeds: data.occupiedBeds ?? 0,
    status: data.status ?? 'available',
  };
}

export async function getAllWards(): Promise<Ward[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs.map((d) => docToWard(d.id, d.data()));
}

export async function addWard(ward: Omit<Ward, 'id'>): Promise<Ward> {
  const ref = await addDoc(collection(db, COLLECTION), ward);
  return { id: ref.id, ...ward };
}

export async function updateWard(id: string, updates: Partial<Ward>): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), updates);
}

export async function deleteWard(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
