/**
 * patientStore.ts — DELEGATION LAYER
 *
 * This file previously contained a localStorage-based data store.
 * It now re-exports all functions from Firestore-backed repositories,
 * preserving the same import paths used by all screen components.
 *
 * ALL functions are now ASYNC (return Promises).
 */

// === PATIENTS ===
export {
  getAllPatients,
  getPatientById,
  getPatientByCardId,
  searchPatients,
  registerPatient,
  replaceCard,
  findDuplicatePatients,
  mergeDuplicatePatients,
  type NewPatientInput,
} from '@/lib/repositories/patientRepository';

// === SYMPTOMS ===
export {
  getSymptomsForPatient,
  addSymptomRecord,
  type NewSymptomInput,
} from '@/lib/repositories/symptomRepository';

// === QUEUE ===
export {
  getAllQueueEntries,
  getQueueByStatus,
  addQueueEntry,
  updateQueueStatus,
  removeFromQueue,
  getQueueEntryForPatient,
  onQueueSnapshot,
} from '@/lib/repositories/queueRepository';

// === PRESCRIPTIONS ===
export {
  getAllPrescriptions,
  getPrescriptionsForPatient,
  getActivePrescriptionsForPatient,
  addPrescription,
  updatePrescriptionStatus,
  type NewPrescriptionInput,
} from '@/lib/repositories/prescriptionRepository';

// === MEDICATIONS ===
export {
  addMedication,
  getMedicationsForPatient,
  type NewMedicationInput,
} from '@/lib/repositories/medicationRepository';

// === REFERRALS ===
export {
  getAllReferrals,
  getReferralsForPatient,
  addReferral,
  type NewReferralInput,
} from '@/lib/repositories/referralRepository';

// === INVENTORY ===
export {
  getAllInventory,
  updateInventoryStock,
  decreaseInventory,
} from '@/lib/repositories/inventoryRepository';

// === DISPENSING ===
export {
  getAllDispensing,
  getDispensingForPatient,
  addDispensingRecord,
  type NewDispensingInput,
} from '@/lib/repositories/dispensingRepository';

// === AUDIT ===
export {
  getAllAudit,
  addAuditEntry,
} from '@/lib/repositories/auditRepository';

// === STAFF ACCOUNTS ===
export {
  getAllStaffAccounts,
  addStaffAccount,
  updateStaffAccount,
  deleteStaffAccount,
} from '@/lib/repositories/staffRepository';

// === WARDS ===
export {
  getAllWards,
  addWard,
  updateWard,
  deleteWard,
} from '@/lib/repositories/wardRepository';

// === DEPARTMENTS ===
export {
  getAllDepartments,
  addDepartment,
  updateDepartment,
  deleteDepartment,
} from '@/lib/repositories/departmentRepository';

// === PRIORITY ASSESSMENTS ===
export {
  createAssessment,
  getAssessmentById,
  getLatestAssessmentForPatient,
  updateAssessmentReview,
  type PriorityAssessment,
} from '@/lib/repositories/priorityRepository';
