import {
  collection,
  doc,
  getDocs,
  updateDoc,
  query,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { InventoryItem } from '@/types';

const COLLECTION = 'inventory';

function docToInv(id: string, data: DocumentData): InventoryItem {
  return {
    id,
    name: data.name ?? '',
    stock: data.stock ?? 0,
    unit: data.unit ?? '',
    threshold: data.threshold ?? 0,
  };
}

export async function getAllInventory(): Promise<InventoryItem[]> {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.docs.map((d) => docToInv(d.id, d.data()));
}

export async function updateInventoryStock(id: string, newStock: number): Promise<void> {
  await updateDoc(doc(db, COLLECTION, id), { stock: Math.max(0, newStock) });
}

export async function decreaseInventory(medName: string, qty: number): Promise<void> {
  const q = query(collection(db, COLLECTION), where('name', '==', medName));
  const snap = await getDocs(q);
  if (snap.empty) return;
  const d = snap.docs[0];
  const current = d.data().stock ?? 0;
  await updateDoc(doc(db, COLLECTION, d.id), { stock: Math.max(0, current - qty) });
}
