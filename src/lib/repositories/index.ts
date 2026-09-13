// Re-export all repository functions for convenient imports
// Usage: import { getAllPatients, addQueueEntry } from '@/lib/repositories';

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
} from './patientRepository';

export {
  getSymptomsForPatient,
  addSymptomRecord,
  type NewSymptomInput,
} from './symptomRepository';

export {
  getAllQueueEntries,
  getQueueByStatus,
  addQueueEntry,
  updateQueueStatus,
  updateQueueEntryStatus,
  updateQueuePriority,
  updateQueueEntryPriority,
  expediteQueueEntry,
  removeFromQueue,
  getQueueEntryForPatient,
  onQueueSnapshot,
} from './queueRepository';

export {
  getAllPrescriptions,
  getPrescriptionsForPatient,
  getActivePrescriptionsForPatient,
  addPrescription,
  updatePrescriptionStatus,
  type NewPrescriptionInput,
} from './prescriptionRepository';

export {
  addMedication,
  getMedicationsForPatient,
  type NewMedicationInput,
} from './medicationRepository';

export {
  getAllReferrals,
  getReferralsForPatient,
  addReferral,
  type NewReferralInput,
} from './referralRepository';

export {
  getAllInventory,
  updateInventoryStock,
  decreaseInventory,
} from './inventoryRepository';

export {
  getAllDispensing,
  getDispensingForPatient,
  addDispensingRecord,
  type NewDispensingInput,
} from './dispensingRepository';

export {
  getAllAudit,
  addAuditEntry,
} from './auditRepository';

export {
  getAllStaffAccounts,
  addStaffAccount,
  updateStaffAccount,
  deleteStaffAccount,
} from './staffRepository';

export {
  getAllWards,
  addWard,
  updateWard,
  deleteWard,
} from './wardRepository';

export {
  getAllDepartments,
  addDepartment,
  updateDepartment,
  deleteDepartment,
} from './departmentRepository';

export {
  createAssessment,
  getAssessmentById,
  getLatestAssessmentForPatient,
  updateAssessmentReview,
  type PriorityAssessment,
} from './priorityRepository';
