import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Patient } from '@/types';

import { ALL_DEMO_PATIENTS, DEMO_PATIENT } from '@/data/demoData';

const COLLECTION = 'patients';

function docToPatient(id: string, data: DocumentData): Patient {
  return {
    id,
    name: data.name ?? '',
    age: data.age ?? 0,
    gender: data.gender ?? '',
    bloodGroup: data.bloodGroup ?? '',
    cardId: data.cardId ?? '',
    phone: data.phone,
    village: data.village,
    aadhaarNumber: data.aadhaarNumber,
    biometricVerified: data.biometricVerified,
    emergencyContactName: data.emergencyContactName,
    emergencyContactPhone: data.emergencyContactPhone,
    allergies: data.allergies,
    lastUpdated: data.lastUpdated ?? '',
    lastVerified: data.lastVerified ?? '',
    identificationMethod: data.identificationMethod ?? 'nfc',
  };
}

export async function getAllPatients(): Promise<Patient[]> {
  try {
    const snap = await getDocs(collection(db, COLLECTION));
    if (!snap.empty) {
      return snap.docs.map((d) => docToPatient(d.id, d.data()));
    }
  } catch (err) {
    console.warn('[patientRepository] getAllPatients error:', err);
  }
  return ALL_DEMO_PATIENTS;
}

export async function getPatientById(id: string): Promise<Patient | null> {
  try {
    const snap = await getDoc(doc(db, COLLECTION, id));
    if (snap.exists()) {
      return docToPatient(snap.id, snap.data());
    }
  } catch (err) {
    console.warn('[patientRepository] getPatientById error:', err);
  }
  // Fallback to static demo patient
  const found = ALL_DEMO_PATIENTS.find((p) => p.id === id || p.cardId === id);
  if (found) return found;
  if (!id || id === 'URHC-PAT-8F31A92') return DEMO_PATIENT;
  return null;
}

export async function getPatientByCardId(cardId: string): Promise<Patient | null> {
  const q = query(collection(db, COLLECTION), where('cardId', '==', cardId));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return docToPatient(d.id, d.data());
}

export async function searchPatients(queryStr: string): Promise<Patient[]> {
  if (!queryStr.trim()) return [];
  // Firestore doesn't support full-text search, so we fetch all and filter client-side
  // For production, consider Algolia/Typesense or Firestore extensions
  const all = await getAllPatients();
  const q = queryStr.trim().toLowerCase();
  const qDigits = q.replace(/\D/g, '');
  return all.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.cardId.toLowerCase().includes(q) ||
      (p.phone ?? '').toLowerCase().includes(q) ||
      (p.village ?? '').toLowerCase().includes(q) ||
      (qDigits.length > 0 && (p.aadhaarNumber ?? '').replace(/\D/g, '').includes(qDigits)),
  );
}

function randomHex(len: number): string {
  const chars = '0123456789ABCDEF';
  let out = '';
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * 16)];
  return out;
}

function generatePatientId(): string {
  return `URHC-PAT-${randomHex(8)}`;
}

function generateCardId(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(10000 + Math.random() * 90000);
  return `URHC-${year}-${num}`;
}

export interface NewPatientInput {
  name: string;
  age: number;
  gender: string;
  bloodGroup: string;
  phone: string;
  village: string;
  aadhaarNumber: string;
  biometricVerified: boolean;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  allergies?: string;
}

export async function registerPatient(input: NewPatientInput): Promise<Patient> {
  const existing = await getAllPatients();
  let patientId = generatePatientId();
  let cardId = generateCardId();
  while (existing.some((p) => p.id === patientId)) patientId = generatePatientId();
  while (existing.some((p) => p.cardId === cardId)) cardId = generateCardId();

  const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  const patient: Patient = {
    id: patientId,
    name: input.name,
    age: input.age,
    gender: input.gender,
    bloodGroup: input.bloodGroup,
    cardId,
    phone: input.phone,
    village: input.village,
    aadhaarNumber: input.aadhaarNumber,
    biometricVerified: input.biometricVerified,
    emergencyContactName: input.emergencyContactName || '',
    emergencyContactPhone: input.emergencyContactPhone || '',
    allergies: input.allergies || '',
    lastUpdated: now,
    lastVerified: now,
    identificationMethod: 'nfc',
  };

  await setDoc(doc(db, COLLECTION, patientId), patient);
  return patient;
}

export async function replaceCard(patientId: string): Promise<Patient | null> {
  const patient = await getPatientById(patientId);
  if (!patient) return null;
  const newCardId = generateCardId();
  const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  await updateDoc(doc(db, COLLECTION, patientId), { cardId: newCardId, lastUpdated: now });
  return { ...patient, cardId: newCardId, lastUpdated: now };
}

export async function findDuplicatePatients(): Promise<{ name: string; patients: Patient[] }[]> {
  const patients = await getAllPatients();
  const groups: Record<string, Patient[]> = {};
  for (const p of patients) {
    const key = p.name.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!groups[key]) groups[key] = [];
    groups[key].push(p);
  }
  return Object.values(groups)
    .filter((g) => g.length > 1)
    .map((g) => ({ name: g[0].name, patients: g }));
}

export async function mergeDuplicatePatients(keepId: string, removeIds: string[]): Promise<void> {
  const keep = await getPatientById(keepId);
  if (!keep) return;
  for (const id of removeIds) {
    await deleteDoc(doc(db, COLLECTION, id));
  }
}
