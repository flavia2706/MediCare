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
import type { Department } from '@/types';

const COLLECTION = 'departments';

function docToDept(id: string, data: DocumentData): Department {
  return {
    id,
    name: data.name ?? '',
    head: data.head ?? '',
    status: data.status ?? 'active',
  };
}

export async function getAllDepartments(): Promise<Department[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs.map((d) => docToDept(d.id, d.data()));
}

export async function addDepartment(dept: Omit<Department, 'id'>): Promise<Department> {
  const ref = await addDoc(collection(db, COLLECTION), dept);
  return { id: ref.id, ...dept };
}

export async function updateDepartment(id: string, updates: Partial<Department>): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), updates);
}

export async function deleteDepartment(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
