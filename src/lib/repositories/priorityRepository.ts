import {
  collection,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  getDocs,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface PriorityAssessment {
  id: string;
  patientId: string;
  symptoms: string[];
  duration: string;
  severity: string;
  suggestedPriority: 'high' | 'medium' | 'low';
  confidence: number;
  reasoningSummary: string;
  riskFactors: string[];
  modelVersion: string;
  createdAt: string;
  createdBy: string;
  reviewedBy?: string;
  reviewedAt?: string;
  finalPriority?: 'high' | 'medium' | 'low';
  overrideReason?: string;
  inferenceSource?: 'ON_DEVICE' | 'IN_CLOUD' | 'RULE_BASED';
}

const COLLECTION = 'priorityAssessments';

function docToAssessment(id: string, data: DocumentData): PriorityAssessment {
  return {
    id,
    patientId: data.patientId ?? '',
    symptoms: data.symptoms ?? [],
    duration: data.duration ?? '',
    severity: data.severity ?? '',
    suggestedPriority: data.suggestedPriority ?? 'medium',
    confidence: data.confidence ?? 0,
    reasoningSummary: data.reasoningSummary ?? '',
    riskFactors: data.riskFactors ?? [],
    modelVersion: data.modelVersion ?? '',
    createdAt: data.createdAt ?? '',
    createdBy: data.createdBy ?? '',
    reviewedBy: data.reviewedBy,
    reviewedAt: data.reviewedAt,
    finalPriority: data.finalPriority,
    overrideReason: data.overrideReason,
    inferenceSource: data.inferenceSource,
  };
}

export async function createAssessment(
  data: Omit<PriorityAssessment, 'id'>,
): Promise<PriorityAssessment> {
  const ref = await addDoc(collection(db, COLLECTION), data);
  return { id: ref.id, ...data };
}

export async function getAssessmentById(id: string): Promise<PriorityAssessment | null> {
  const snap = await getDoc(doc(db, COLLECTION, id));
  if (!snap.exists()) return null;
  return docToAssessment(snap.id, snap.data());
}

export async function getLatestAssessmentForPatient(
  patientId: string,
): Promise<PriorityAssessment | null> {
  const q = query(
    collection(db, COLLECTION),
    where('patientId', '==', patientId),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return docToAssessment(d.id, d.data());
}

export async function updateAssessmentReview(
  assessmentId: string,
  review: {
    reviewedBy: string;
    finalPriority: 'high' | 'medium' | 'low';
    overrideReason?: string;
  },
): Promise<void> {
  await updateDoc(doc(db, COLLECTION, assessmentId), {
    ...review,
    reviewedAt: new Date().toISOString(),
  });
}
