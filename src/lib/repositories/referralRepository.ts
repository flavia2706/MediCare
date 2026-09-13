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
import type { Referral } from '@/types';

const COLLECTION = 'referrals';

function docToRef(id: string, data: DocumentData): Referral {
  return {
    id,
    patientId: data.patientId ?? '',
    patientName: data.patientName ?? '',
    doctorId: data.doctorId ?? '',
    doctorName: data.doctorName ?? '',
    referredTo: data.referredTo ?? '',
    reason: data.reason ?? '',
    status: data.status ?? 'awaiting',
    createdAt: data.createdAt ?? '',
  };
}

export async function getAllReferrals(): Promise<Referral[]> {
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToRef(d.id, d.data()));
}

export async function getReferralsForPatient(patientId: string): Promise<Referral[]> {
  const q = query(
    collection(db, COLLECTION),
    where('patientId', '==', patientId),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToRef(d.id, d.data()));
}

export interface NewReferralInput {
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  referredTo: string;
  reason: string;
}

export async function addReferral(input: NewReferralInput): Promise<Referral> {
  const data = {
    ...input,
    status: 'awaiting' as const,
    createdAt: new Date().toISOString(),
  };
  const ref = await addDoc(collection(db, COLLECTION), data);
  return { id: ref.id, ...data };
}
