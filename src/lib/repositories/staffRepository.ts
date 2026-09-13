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
import type { StaffAccount } from '@/types';

const COLLECTION = 'staffAccounts';

function docToStaff(id: string, data: DocumentData): StaffAccount {
  return {
    id,
    fullName: data.fullName ?? '',
    staffId: data.staffId ?? '',
    role: data.role ?? 'staff',
    email: data.email ?? '',
    phone: data.phone ?? '',
    designation: data.designation ?? '',
    active: data.active ?? true,
    createdAt: data.createdAt ?? '',
  };
}

export async function getAllStaffAccounts(): Promise<StaffAccount[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs.map((d) => docToStaff(d.id, d.data()));
}

export async function addStaffAccount(
  acc: Omit<StaffAccount, 'id' | 'createdAt'>,
): Promise<StaffAccount> {
  const data = { ...acc, createdAt: new Date().toISOString() };
  const ref = await addDoc(collection(db, COLLECTION), data);
  return { id: ref.id, ...data };
}

export async function updateStaffAccount(
  id: string,
  updates: Partial<StaffAccount>,
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), updates);
}

export async function deleteStaffAccount(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION, id));
}
