import type { Patient, AuditEntry, PendingOp, Prescription, Referral, InventoryItem, DispensingRecord, SymptomRecord } from '@/types';

export const DEMO_PATIENT: Patient = {
  id: 'URHC-PAT-8F31A92',
  name: 'Ravi Naik',
  age: 52,
  gender: 'Male',
  bloodGroup: 'B+',
  cardId: 'URHC-2026-00842',
  phone: '9876543210',
  village: 'Rampur',
  aadhaarNumber: '2345 6789 0123',
  biometricVerified: true,
  emergencyContactName: 'Sita Naik',
  emergencyContactPhone: '9876543212',
  allergies: 'Penicillin',
  lastUpdated: '10:31 AM',
  lastVerified: '10:31 AM',
  identificationMethod: 'nfc',
};

export const SECOND_PATIENT: Patient = {
  id: 'URHC-PAT-7A22B14',
  name: 'Lakshmi Patil',
  age: 34,
  gender: 'Female',
  bloodGroup: 'O+',
  cardId: 'URHC-2026-00841',
  phone: '9876543213',
  village: 'Phaltan',
  aadhaarNumber: '3456 7890 1234',
  biometricVerified: true,
  emergencyContactName: 'Mahesh Patil',
  emergencyContactPhone: '9876543214',
  allergies: 'None known',
  lastUpdated: '10:15 AM',
  lastVerified: '10:15 AM',
  identificationMethod: 'nfc',
};

export const THIRD_PATIENT: Patient = {
  id: 'URHC-PAT-5C91E03',
  name: 'Sunita Kale',
  age: 61,
  gender: 'Female',
  bloodGroup: 'A+',
  cardId: 'URHC-2026-00840',
  phone: '9876543215',
  village: 'Rampur',
  aadhaarNumber: '4567 8901 2345',
  biometricVerified: true,
  emergencyContactName: 'Arjun Kale',
  emergencyContactPhone: '9876543216',
  allergies: 'Sulfa drugs',
  lastUpdated: '09:50 AM',
  lastVerified: '09:50 AM',
  identificationMethod: 'nfc',
};

export const ALL_DEMO_PATIENTS: Patient[] = [DEMO_PATIENT, SECOND_PATIENT, THIRD_PATIENT];

export const SYMPTOM_OPTIONS = [
  { label: 'Fever', selected: true },
  { label: 'Cough', selected: true },
  { label: 'Difficulty breathing', selected: false },
  { label: 'Chest discomfort', selected: false },
  { label: 'Weakness', selected: true },
  { label: 'Pain', selected: false },
  { label: 'Nausea', selected: false },
  { label: 'Headache', selected: false },
  { label: 'Joint swelling', selected: false },
  { label: 'Skin rash', selected: false },
];

export const PRIORITY_FACTORS = [
  { label: 'Multiple reported symptoms (3 of 3 checked)', matched: true },
  { label: 'Reported symptom severity: High', matched: true },
  { label: 'Patient-reported duration: 2 days', matched: true },
  { label: 'Rule-based priority criteria matched: RESPIRATORY + FEBRILE', matched: true },
  { label: 'Patient age factor: 52 (adult with respiratory symptoms)', matched: true },
];

export const MEDICAL_HISTORY = [
  { label: 'Hypertension', detail: 'Diagnosed 2019, managed' },
  { label: 'Type 2 Diabetes', detail: 'Diagnosed 2021, oral medication' },
  { label: 'Known allergies', detail: 'Penicillin' },
  { label: 'Last visit', detail: '14 Aug 2026 — Routine follow-up' },
];

export const AUDIT_TRAIL: AuditEntry[] = [
  { time: '10:56', staff: 'Nurse-014', device: 'PHC-TAB-02', operation: 'Symptom update', patientId: 'URHC-PAT-8F31A92', operationId: 'OP-2026-0911-0042', status: 'Synced' },
  { time: '10:57', staff: 'Nurse-014', device: 'PHC-TAB-02', operation: 'Record update', patientId: 'URHC-PAT-8F31A92', operationId: 'OP-2026-0911-0043', status: 'Reviewed' },
  { time: '10:58', staff: 'Nurse-014', device: 'PHC-TAB-02', operation: 'Priority review', patientId: 'URHC-PAT-8F31A92', operationId: 'OP-2026-0911-0044', status: 'Completed' },
  { time: '11:03', staff: 'Doctor-007', device: 'PHC-TAB-02', operation: 'QR fallback identification', patientId: 'URHC-PAT-8F31A92', operationId: 'OP-2026-0911-0045', status: 'Synced' },
  { time: '11:05', staff: 'Doctor-007', device: 'PHC-TAB-02', operation: 'Priority override', patientId: 'URHC-PAT-8F31A92', operationId: 'OP-2026-0911-0046', status: 'Completed' },
];

export const PENDING_OPS: PendingOp[] = [
  { id: 'OP-2026-0911-0042', timestamp: '10:56 AM', device: 'PHC-TAB-02', type: 'Symptom update', patientId: 'URHC-PAT-8F31A92', status: 'pending' },
  { id: 'OP-2026-0911-0043', timestamp: '10:57 AM', device: 'PHC-TAB-02', type: 'Record update', patientId: 'URHC-PAT-8F31A92', status: 'pending' },
];

export const CONFLICT_OPS = [
  { id: 'OP-2026-0911-0042', label: 'Operation A', type: 'Symptom update', timestamp: '10:56 AM', device: 'PHC-TAB-02', detail: 'Cough → Cough + Fever' },
  { id: 'OP-2026-0911-0043', label: 'Operation B', type: 'Record update', timestamp: '10:57 AM', device: 'PHC-TAB-02', detail: 'Vitals update — BP 150/95' },
];

export const PHC_NAME = 'Rural Primary Health Centre';

export const INITIAL_INVENTORY: InventoryItem[] = [
  { id: 'INV-001', name: 'Amoxicillin 500mg', stock: 8, unit: 'tablets', threshold: 50 },
  { id: 'INV-002', name: 'ORS (Oral Rehydration Salts)', stock: 3, unit: 'sachets', threshold: 20 },
  { id: 'INV-003', name: 'Paracetamol 500mg', stock: 24, unit: 'tablets', threshold: 100 },
  { id: 'INV-004', name: 'Iron + Folic Acid', stock: 12, unit: 'tablets', threshold: 50 },
  { id: 'INV-005', name: 'Metformin 500mg', stock: 120, unit: 'tablets', threshold: 50 },
  { id: 'INV-006', name: 'Amlodipine 5mg', stock: 85, unit: 'tablets', threshold: 30 },
  { id: 'INV-007', name: 'Dressing Set', stock: 15, unit: 'sets', threshold: 10 },
  { id: 'INV-008', name: 'Tetanus Injection', stock: 6, unit: 'vials', threshold: 10 },
];

export const FACILITIES = [
  'District General Hospital, Satara',
  'Sub-District Hospital, Phaltan',
  'Civil Hospital, Pune',
  'Regional Cancer Centre, Mumbai',
];

export const DEMO_PRESCRIPTIONS: Prescription[] = [
  {
    id: 'RX-2026-001',
    patientId: 'URHC-PAT-8F31A92',
    doctorId: 'PHC-DOC-007',
    doctorName: 'Dr. Ravi Sharma',
    medicationName: 'Amoxicillin 500mg',
    dosage: '500 mg, 3x daily',
    route: 'Oral',
    instructions: 'Take after meals. 5-day course.',
    status: 'active',
    createdAt: '2026-09-12T10:35:00Z',
  },
];

export const DEMO_REFERRALS: Referral[] = [
  {
    id: 'REF-2026-00891',
    patientId: 'URHC-PAT-8F31A92',
    patientName: 'Ravi Naik',
    doctorId: 'PHC-DOC-007',
    doctorName: 'Dr. Ravi Sharma',
    referredTo: 'District General Hospital, Satara',
    reason: 'Cardiac evaluation — chest discomfort with hypertension history',
    status: 'awaiting',
    createdAt: '2026-09-12T10:48:00Z',
  },
  {
    id: 'REF-2026-00887',
    patientId: 'URHC-PAT-7A22B14',
    patientName: 'Lakshmi Patil',
    doctorId: 'PHC-DOC-007',
    doctorName: 'Dr. Ravi Sharma',
    referredTo: 'Sub-District Hospital, Phaltan',
    reason: 'Antenatal — high-risk pregnancy follow-up',
    status: 'accepted',
    createdAt: '2026-09-12T09:30:00Z',
  },
];

export const DEMO_DISPENSING: DispensingRecord[] = [];

export const DEMO_SYMPTOMS: SymptomRecord[] = [
  {
    id: 'SYM-001',
    patientId: 'URHC-PAT-8F31A92',
    recordedBy: 'PHC-NURSE-014',
    recordedByRole: 'nurse',
    symptoms: ['Fever', 'Cough', 'Weakness'],
    duration: '2 days',
    severity: 'high',
    notes: 'Patient reports worsening cough over 48 hours.',
    priority: 'high',
    priorityOverridden: false,
    overrideReason: '',
    createdAt: '2026-09-12T10:30:00Z',
  },
];

export const DEMO_HOSPITALS: import('@/types').HospitalFacility[] = [
  {
    id: 'HOSP-001',
    name: 'Rural Primary Health Centre (Rampur)',
    code: 'PHC-RAMPUR',
    district: 'Satara Rural',
    type: 'PHC',
    serverUrl: 'http://node-rampur.urhc.internal:8080',
    nodeStatus: 'online',
    activeStaffCount: 14,
  },
  {
    id: 'HOSP-002',
    name: 'Phaltan Sub-District Hospital',
    code: 'SDH-PHALTAN',
    district: 'Phaltan Sub-District',
    type: 'Sub-District Hospital',
    serverUrl: 'http://node-phaltan.urhc.internal:8080',
    nodeStatus: 'synced',
    activeStaffCount: 38,
  },
  {
    id: 'HOSP-003',
    name: 'Satara District Civil Hospital',
    code: 'DCH-SATARA',
    district: 'Satara Urban / District Center',
    type: 'Civil Hospital',
    serverUrl: 'http://node-satara.urhc.internal:8080',
    nodeStatus: 'online',
    activeStaffCount: 92,
  },
];
