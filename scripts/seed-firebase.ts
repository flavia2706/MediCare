/**
 * Firebase Firestore Seeder Script
 *
 * Populates Firestore with demo data:
 * - Patients & clinical subcollections (symptoms, medications, prescriptions, referrals)
 * - Top-level collections (prescriptions, referrals, inventory, queue, wards, departments, staffAccounts, auditLogs)
 *
 * Usage:
 *   npm run seed
 *   npx tsx scripts/seed-firebase.ts
 */

import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  collection,
  writeBatch,
  connectFirestoreEmulator,
  type Firestore,
} from 'firebase/firestore';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables from .env and .env.local if present
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env.local'), override: true });

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY || 'demo-api-key',
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || process.env.FIREBASE_AUTH_DOMAIN || 'demo-project.firebaseapp.com',
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'demo-healthcare-project',
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || process.env.FIREBASE_STORAGE_BUCKET || 'demo-project.appspot.com',
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || process.env.FIREBASE_MESSAGING_SENDER_ID || '1234567890',
  appId: process.env.VITE_FIREBASE_APP_ID || process.env.FIREBASE_APP_ID || '1:1234567890:web:demo',
};

console.log('----------------------------------------------------');
console.log('🏥 Rural Healthcare System - Firestore Seeder');
console.log('----------------------------------------------------');
console.log(`Target Project: ${firebaseConfig.projectId}`);

const app: FirebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db: Firestore = getFirestore(app);

// If emulator host is defined or requested in env, connect to emulator
const useEmulator = process.env.VITE_USE_EMULATORS === 'true' || !!process.env.FIRESTORE_EMULATOR_HOST;
if (useEmulator) {
  const host = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  const [ip, port] = host.split(':');
  console.log(`🔌 Connecting to Firestore Emulator at ${ip}:${port}...`);
  connectFirestoreEmulator(db, ip, parseInt(port, 10));
}

// ----------------------------------------------------
// 1. DATASETS
// ----------------------------------------------------

const PATIENTS = [
  {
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
  },
  {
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
  },
  {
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
  },
  {
    id: 'URHC-PAT-3D44A19',
    name: 'Anand Shinde',
    age: 28,
    gender: 'Male',
    bloodGroup: 'AB+',
    cardId: 'URHC-2026-00839',
    phone: '9876543217',
    village: 'Satara Rural',
    aadhaarNumber: '5678 9012 3456',
    biometricVerified: true,
    emergencyContactName: 'Pooja Shinde',
    emergencyContactPhone: '9876543218',
    allergies: 'None',
    lastUpdated: '09:15 AM',
    lastVerified: '09:15 AM',
    identificationMethod: 'qr',
  },
];

const PATIENT_SYMPTOMS: Record<string, any[]> = {
  'URHC-PAT-8F31A92': [
    {
      id: 'SYM-001',
      patientId: 'URHC-PAT-8F31A92',
      recordedBy: 'PHC-NURSE-014',
      recordedByRole: 'nurse',
      symptoms: ['Fever', 'Cough', 'Weakness'],
      duration: '2 days',
      severity: 'high',
      notes: 'Patient reports worsening productive cough and fever over 48 hours.',
      priority: 'high',
      priorityOverridden: false,
      overrideReason: '',
      createdAt: '2026-09-12T10:30:00.000Z',
    },
  ],
  'URHC-PAT-7A22B14': [
    {
      id: 'SYM-002',
      patientId: 'URHC-PAT-7A22B14',
      recordedBy: 'PHC-NURSE-014',
      recordedByRole: 'nurse',
      symptoms: ['Nausea', 'Headache'],
      duration: '1 day',
      severity: 'low',
      notes: 'Routine antenatal checkup with mild morning nausea.',
      priority: 'low',
      priorityOverridden: false,
      overrideReason: '',
      createdAt: '2026-09-12T09:25:00.000Z',
    },
  ],
  'URHC-PAT-5C91E03': [
    {
      id: 'SYM-003',
      patientId: 'URHC-PAT-5C91E03',
      recordedBy: 'PHC-NURSE-014',
      recordedByRole: 'nurse',
      symptoms: ['Joint swelling', 'Pain', 'Weakness'],
      duration: '5 days',
      severity: 'medium',
      notes: 'Bilateral knee pain and mild swelling restricting mobility.',
      priority: 'medium',
      priorityOverridden: false,
      overrideReason: '',
      createdAt: '2026-09-12T09:45:00.000Z',
    },
  ],
};

const PATIENT_MEDICATIONS: Record<string, any[]> = {
  'URHC-PAT-8F31A92': [
    {
      id: 'MED-001',
      patientId: 'URHC-PAT-8F31A92',
      medicationName: 'Amoxicillin 500mg',
      dosage: '500mg',
      route: 'Oral',
      administeredAt: '2026-09-12T10:40:00.000Z',
      administeredBy: 'PHC-NURSE-014',
      notes: 'First dose administered post-triage.',
      nextDoseAt: '2026-09-12T18:40:00.000Z',
    },
    {
      id: 'MED-002',
      patientId: 'URHC-PAT-8F31A92',
      medicationName: 'Paracetamol 500mg',
      dosage: '500mg',
      route: 'Oral',
      administeredAt: '2026-09-12T10:42:00.000Z',
      administeredBy: 'PHC-NURSE-014',
      notes: 'Given for temperature 101.4 F.',
      nextDoseAt: '2026-09-12T16:42:00.000Z',
    },
  ],
};

const PRESCRIPTIONS = [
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
    createdAt: '2026-09-12T10:35:00.000Z',
  },
  {
    id: 'RX-2026-002',
    patientId: 'URHC-PAT-5C91E03',
    doctorId: 'PHC-DOC-007',
    doctorName: 'Dr. Ravi Sharma',
    medicationName: 'Paracetamol 500mg',
    dosage: '500 mg, SOS',
    route: 'Oral',
    instructions: 'Take when pain or fever occurs, max 3 times daily.',
    status: 'active',
    createdAt: '2026-09-12T09:55:00.000Z',
  },
  {
    id: 'RX-2026-003',
    patientId: 'URHC-PAT-7A22B14',
    doctorId: 'PHC-DOC-007',
    doctorName: 'Dr. Ravi Sharma',
    medicationName: 'Iron + Folic Acid',
    dosage: '1 tablet daily',
    route: 'Oral',
    instructions: 'Take daily with water after lunch for 30 days.',
    status: 'dispensed',
    createdAt: '2026-09-12T09:35:00.000Z',
  },
];

const REFERRALS = [
  {
    id: 'REF-2026-00891',
    patientId: 'URHC-PAT-8F31A92',
    patientName: 'Ravi Naik',
    doctorId: 'PHC-DOC-007',
    doctorName: 'Dr. Ravi Sharma',
    referredTo: 'District General Hospital, Satara',
    reason: 'Cardiac evaluation — chest discomfort with hypertension history',
    status: 'awaiting',
    createdAt: '2026-09-12T10:48:00.000Z',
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
    createdAt: '2026-09-12T09:30:00.000Z',
  },
];

const INVENTORY = [
  { id: 'INV-001', name: 'Amoxicillin 500mg', stock: 8, unit: 'tablets', threshold: 50 },
  { id: 'INV-002', name: 'ORS (Oral Rehydration Salts)', stock: 3, unit: 'sachets', threshold: 20 },
  { id: 'INV-003', name: 'Paracetamol 500mg', stock: 24, unit: 'tablets', threshold: 100 },
  { id: 'INV-004', name: 'Iron + Folic Acid', stock: 12, unit: 'tablets', threshold: 50 },
  { id: 'INV-005', name: 'Metformin 500mg', stock: 120, unit: 'tablets', threshold: 50 },
  { id: 'INV-006', name: 'Amlodipine 5mg', stock: 85, unit: 'tablets', threshold: 30 },
  { id: 'INV-007', name: 'Dressing Set', stock: 15, unit: 'sets', threshold: 10 },
  { id: 'INV-008', name: 'Tetanus Injection', stock: 6, unit: 'vials', threshold: 10 },
  { id: 'INV-009', name: 'Cetirizine 10mg', stock: 65, unit: 'tablets', threshold: 30 },
  { id: 'INV-010', name: 'Salbutamol Inhaler', stock: 9, unit: 'inhalers', threshold: 15 },
];

const STAFF_ACCOUNTS = [
  {
    id: 'STAFF-DOC-001',
    fullName: 'Dr. Ravi Sharma',
    staffId: 'PHC-DOC-007',
    role: 'doctor',
    email: 'doctor@urhc.in',
    phone: '9876543001',
    designation: 'Chief Medical Officer',
    active: true,
    createdAt: '2026-09-01T08:00:00.000Z',
  },
  {
    id: 'STAFF-NURSE-001',
    fullName: 'Sister Priya Desai',
    staffId: 'PHC-NURSE-014',
    role: 'nurse',
    email: 'nurse@urhc.in',
    phone: '9876543002',
    designation: 'Senior Triage Nurse',
    active: true,
    createdAt: '2026-09-01T08:00:00.000Z',
  },
  {
    id: 'STAFF-PHARM-001',
    fullName: 'Suresh Verma',
    staffId: 'PHC-PHARM-003',
    role: 'pharmacist',
    email: 'pharmacist@urhc.in',
    phone: '9876543003',
    designation: 'Head Pharmacist',
    active: true,
    createdAt: '2026-09-01T08:00:00.000Z',
  },
  {
    id: 'STAFF-ADM-001',
    fullName: 'Rajesh Patil',
    staffId: 'PHC-ADM-001',
    role: 'admin',
    email: 'admin@urhc.in',
    phone: '9876543004',
    designation: 'PHC Superintendent',
    active: true,
    createdAt: '2026-09-01T08:00:00.000Z',
  },
  {
    id: 'STAFF-DOC-002',
    fullName: 'Dr. Ananya Sen',
    staffId: 'PHC-EMG-002',
    role: 'doctor',
    email: 'emergency@urhc.in',
    phone: '9876543005',
    designation: 'Emergency Physician',
    active: true,
    createdAt: '2026-09-01T08:00:00.000Z',
  },
];

const WARDS = [
  {
    id: 'WARD-001',
    name: 'General Medicine Ward',
    type: 'General',
    totalBeds: 20,
    occupiedBeds: 14,
    status: 'available',
  },
  {
    id: 'WARD-002',
    name: 'ICU / Emergency Care',
    type: 'Critical Care',
    totalBeds: 6,
    occupiedBeds: 5,
    status: 'available',
  },
  {
    id: 'WARD-003',
    name: 'Pediatrics Ward',
    type: 'Pediatrics',
    totalBeds: 12,
    occupiedBeds: 8,
    status: 'available',
  },
  {
    id: 'WARD-004',
    name: 'Maternity & Postnatal',
    type: 'Obstetrics',
    totalBeds: 10,
    occupiedBeds: 7,
    status: 'available',
  },
  {
    id: 'WARD-005',
    name: 'Isolation Ward',
    type: 'Infectious Disease',
    totalBeds: 4,
    occupiedBeds: 4,
    status: 'full',
  },
];

const DEPARTMENTS = [
  {
    id: 'DEPT-001',
    name: 'Emergency & Trauma',
    head: 'Dr. Ananya Sen',
    status: 'active',
  },
  {
    id: 'DEPT-002',
    name: 'Outpatient Consultation (OPD)',
    head: 'Dr. Ravi Sharma',
    status: 'active',
  },
  {
    id: 'DEPT-003',
    name: 'General Inpatient Medicine',
    head: 'Dr. Rajesh Mehta',
    status: 'active',
  },
  {
    id: 'DEPT-004',
    name: 'Pediatrics & Neonatal',
    head: 'Dr. Sunita Rao',
    status: 'active',
  },
  {
    id: 'DEPT-005',
    name: 'Obstetrics & Maternal Health',
    head: 'Dr. Kavita Deshmukh',
    status: 'active',
  },
  {
    id: 'DEPT-006',
    name: 'Pharmacy & Dispensary',
    head: 'Suresh Verma',
    status: 'active',
  },
];

const QUEUE_ENTRIES = [
  {
    id: 'Q-001',
    patientId: 'URHC-PAT-8F31A92',
    patientName: 'Ravi Naik',
    priority: 'high',
    status: 'in-consultation',
    arrivalTime: '10:30 AM',
    assignedDoctor: 'Dr. Ravi Sharma',
    department: 'Outpatient Consultation (OPD)',
    notes: 'Severe chest discomfort and cough',
    createdAt: '2026-09-12T10:30:00.000Z',
  },
  {
    id: 'Q-002',
    patientId: 'URHC-PAT-5C91E03',
    patientName: 'Sunita Kale',
    priority: 'medium',
    status: 'waiting',
    arrivalTime: '10:45 AM',
    department: 'Outpatient Consultation (OPD)',
    notes: 'Joint inflammation follow-up',
    createdAt: '2026-09-12T10:45:00.000Z',
  },
  {
    id: 'Q-003',
    patientId: 'URHC-PAT-7A22B14',
    patientName: 'Lakshmi Patil',
    priority: 'low',
    status: 'waiting',
    arrivalTime: '11:00 AM',
    department: 'Obstetrics & Maternal Health',
    notes: 'Antenatal routine screening',
    createdAt: '2026-09-12T11:00:00.000Z',
  },
];

const AUDIT_LOGS = [
  {
    id: 'AUDIT-001',
    time: '10:30 AM',
    staff: 'PHC-NURSE-014',
    device: 'PHC-TAB-02',
    operation: 'Symptom Triage Recorded',
    patientId: 'URHC-PAT-8F31A92',
    operationId: 'OP-2026-0912-0001',
    status: 'Completed',
  },
  {
    id: 'AUDIT-002',
    time: '10:35 AM',
    staff: 'PHC-DOC-007',
    device: 'PHC-DESK-01',
    operation: 'Prescription Issued (Amoxicillin)',
    patientId: 'URHC-PAT-8F31A92',
    operationId: 'OP-2026-0912-0002',
    status: 'Synced',
  },
  {
    id: 'AUDIT-003',
    time: '10:48 AM',
    staff: 'PHC-DOC-007',
    device: 'PHC-DESK-01',
    operation: 'Referral Created to Satara Hospital',
    patientId: 'URHC-PAT-8F31A92',
    operationId: 'OP-2026-0912-0003',
    status: 'Reviewed',
  },
  {
    id: 'AUDIT-004',
    time: '11:05 AM',
    staff: 'PHC-ADM-001',
    device: 'PHC-ADMIN-SRV',
    operation: 'Database Seed & Initial System Configuration',
    patientId: 'SYSTEM',
    operationId: 'OP-2026-0912-0000',
    status: 'Completed',
  },
];

// ----------------------------------------------------
// 2. SEEDING EXECUTION
// ----------------------------------------------------

async function seedFirestore() {
  try {
    console.log('\n🚀 Starting Firestore Seeding...\n');

    // Authenticate as admin before writing to Firestore
    if (!useEmulator) {
      try {
        await signInWithEmailAndPassword(auth, 'admin@phc.gov.in', 'admin123');
        console.log('🔑 Authenticated successfully as admin@phc.gov.in');
      } catch (authErr) {
        try {
          await createUserWithEmailAndPassword(auth, 'admin@phc.gov.in', 'admin123');
          console.log('🔑 Created and authenticated as admin@phc.gov.in');
        } catch (e) {
          console.warn('⚠️ Seeding without explicit auth session:', e);
        }
      }
    }

    // 1. Seed Patients & Subcollections
    console.log(`👤 Seeding ${PATIENTS.length} Patients & Clinical Subcollections...`);
    for (const patient of PATIENTS) {
      const patientRef = doc(db, 'patients', patient.id);
      await setDoc(patientRef, patient);
      console.log(`  ✓ Patient: ${patient.name} (${patient.id})`);

      // Subcollection: symptoms
      const symptoms = PATIENT_SYMPTOMS[patient.id] || [];
      for (const sym of symptoms) {
        const symRef = doc(db, 'patients', patient.id, 'symptoms', sym.id);
        await setDoc(symRef, sym);
      }
      if (symptoms.length > 0) {
        console.log(`    ↳ Added ${symptoms.length} symptom records`);
      }

      // Subcollection: medications
      const medications = PATIENT_MEDICATIONS[patient.id] || [];
      for (const med of medications) {
        const medRef = doc(db, 'patients', patient.id, 'medications', med.id);
        await setDoc(medRef, med);
      }
      if (medications.length > 0) {
        console.log(`    ↳ Added ${medications.length} medication entries`);
      }
    }

    // 2. Seed Top-Level Prescriptions
    console.log(`\n💊 Seeding ${PRESCRIPTIONS.length} Prescriptions...`);
    for (const rx of PRESCRIPTIONS) {
      await setDoc(doc(db, 'prescriptions', rx.id), rx);
      console.log(`  ✓ Rx ${rx.id}: ${rx.medicationName} for patient ${rx.patientId}`);
    }

    // 3. Seed Top-Level Referrals
    console.log(`\n🏥 Seeding ${REFERRALS.length} Referrals...`);
    for (const ref of REFERRALS) {
      await setDoc(doc(db, 'referrals', ref.id), ref);
      console.log(`  ✓ Ref ${ref.id}: -> ${ref.referredTo}`);
    }

    // 4. Seed Drug Inventory
    console.log(`\n📦 Seeding ${INVENTORY.length} Inventory Items...`);
    const invBatch = writeBatch(db);
    for (const item of INVENTORY) {
      const ref = doc(db, 'inventory', item.id);
      invBatch.set(ref, item);
    }
    await invBatch.commit();
    console.log(`  ✓ Inventory batch written successfully.`);

    // 5. Seed Staff Accounts
    console.log(`\n👨‍⚕️ Seeding ${STAFF_ACCOUNTS.length} Staff Accounts...`);
    for (const staff of STAFF_ACCOUNTS) {
      await setDoc(doc(db, 'staffAccounts', staff.id), staff);
      console.log(`  ✓ Staff: ${staff.fullName} [${staff.role.toUpperCase()}] (${staff.email})`);
    }

    // 6. Seed Wards
    console.log(`\n🛏️ Seeding ${WARDS.length} Hospital Wards...`);
    for (const ward of WARDS) {
      await setDoc(doc(db, 'wards', ward.id), ward);
      console.log(`  ✓ Ward: ${ward.name} (${ward.occupiedBeds}/${ward.totalBeds} beds)`);
    }

    // 7. Seed Departments
    console.log(`\n🏢 Seeding ${DEPARTMENTS.length} Hospital Departments...`);
    for (const dept of DEPARTMENTS) {
      await setDoc(doc(db, 'departments', dept.id), dept);
      console.log(`  ✓ Department: ${dept.name} (Head: ${dept.head})`);
    }

    // 8. Seed Live Queue Entries
    console.log(`\n⏱️ Seeding ${QUEUE_ENTRIES.length} Live Queue Entries...`);
    for (const q of QUEUE_ENTRIES) {
      await setDoc(doc(db, 'queue', q.id), q);
      console.log(`  ✓ Queue: ${q.patientName} - Priority [${q.priority.toUpperCase()}] (${q.status})`);
    }

    // 9. Seed Audit Logs
    console.log(`\n🛡️ Seeding ${AUDIT_LOGS.length} Audit Trail Entries...`);
    for (const audit of AUDIT_LOGS) {
      await setDoc(doc(db, 'auditLogs', audit.id), audit);
      console.log(`  ✓ Audit [${audit.time}]: ${audit.operation} by ${audit.staff}`);
    }

    console.log('\n====================================================');
    console.log('✅ Firestore Database Seeding Completed Successfully!');
    console.log('====================================================\n');
  } catch (error) {
    console.error('\n❌ Error during Firestore seeding:', error);
    process.exit(1);
  }
}

seedFirestore().then(() => {
  process.exit(0);
});
