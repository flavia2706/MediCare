export type ScreenId =
  | 'login'
  | 'dashboard'
  | 'nfc'
  | 'record'
  | 'symptoms'
  | 'priority'
  | 'prescription'
  | 'offline'
  | 'offline-update'
  | 'conflict'
  | 'restored'
  | 'audit'
  | 'qr'
  | 'story'
  | 'queue'
  | 'referrals'
  | 'pharmacy'
  | 'sync'
  | 'patients'
  | 'patient-record'
  | 'patient-portal'
  | 'register'
  | 'search'
  | 'emergency'
  | 'medication'
  | 'profile'
  | 'admin'
  | 'admin-analytics'
  | 'admin-patients'
  | 'admin-queue'
  | 'admin-staff'
  | 'admin-wards'
  | 'admin-system'
  | 'admin-audit'
  | 'hybrid-health-guide'
  | 'evaluate';

export type Connectivity = 'online' | 'offline';

export type PriorityLevel = 'high' | 'medium' | 'low';

export type SyncStatus = 'synced' | 'pending' | 'uploading' | 'conflict-check' | 'review';

export type UserRole = 'nurse' | 'doctor' | 'pharmacist' | 'staff' | 'patient' | 'admin';

export type LoginPortal = 'hospital' | 'patient' | 'pharmacy' | 'emergency' | 'admin';

export interface HospitalFacility {
  id: string;
  name: string;
  code: string;
  district: string;
  type: 'PHC' | 'Sub-District Hospital' | 'Civil Hospital';
  serverUrl: string;
  nodeStatus: 'online' | 'synced' | 'local-mesh';
  activeStaffCount: number;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  bloodGroup: string;
  cardId: string;
  phone?: string;
  village?: string;
  aadhaarNumber?: string;
  biometricVerified?: boolean;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  allergies?: string;
  hospitalId?: string;
  hospitalName?: string;
  lastUpdated: string;
  lastVerified: string;
  identificationMethod: 'nfc' | 'qr';
}

export interface SymptomEntry {
  label: string;
  selected: boolean;
}

export interface SymptomRecord {
  id: string;
  patientId: string;
  recordedBy: string;
  recordedByRole: string;
  symptoms: string[];
  duration: string;
  severity: string;
  notes: string;
  priority: string;
  priorityOverridden: boolean;
  overrideReason: string;
  createdAt: string;
}

export interface AuditEntry {
  time: string;
  staff: string;
  device: string;
  operation: string;
  patientId: string;
  operationId: string;
  status: 'Synced' | 'Reviewed' | 'Completed' | 'Pending';
}

export interface PendingOp {
  id: string;
  timestamp: string;
  device: string;
  type: string;
  patientId: string;
  status: SyncStatus;
}

export interface PriorityFactor {
  label: string;
  matched: boolean;
}

export type MedicationRoute = 'Oral' | 'Injection' | 'Topical' | 'Inhalation' | 'Intravenous';

export interface MedicationEntry {
  id: string;
  patientId: string;
  medicationName: string;
  dosage: string;
  route: MedicationRoute;
  administeredAt: string;
  administeredBy: string;
  notes?: string;
  nextDoseAt?: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  medicationName: string;
  dosage: string;
  route: MedicationRoute;
  instructions: string;
  status: 'active' | 'dispensed' | 'cancelled';
  createdAt: string;
}

export interface Referral {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  referredTo: string;
  reason: string;
  status: 'awaiting' | 'accepted' | 'completed';
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  stock: number;
  unit: string;
  threshold: number;
}

export interface DispensingRecord {
  id: string;
  patientId: string;
  patientName: string;
  prescriptionId?: string;
  pharmacistId: string;
  pharmacistName: string;
  medicationName: string;
  quantity: number;
  notes: string;
  createdAt: string;
}

export interface EmergencyAlert {
  id: string;
  patientId: string;
  patientName: string;
  bloodGroup: string;
  allergies: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  alertSent: boolean;
  createdAt: string;
}

export type QueueStatus = 'waiting' | 'in-consultation' | 'ward' | 'department' | 'pharmacy' | 'emergency' | 'discharged';

export interface QueueEntry {
  id: string;
  patientId: string;
  patientName: string;
  priority: 'high' | 'medium' | 'low';
  status: QueueStatus;
  arrivalTime: string;
  assignedDoctor?: string;
  department?: string;
  ward?: string;
  hospitalId?: string;
  hospitalName?: string;
  notes?: string;
  createdAt: string;
}

export interface Ward {
  id: string;
  name: string;
  type: string;
  totalBeds: number;
  occupiedBeds: number;
  status: 'available' | 'full' | 'maintenance';
}

export interface Department {
  id: string;
  name: string;
  head: string;
  status: 'active' | 'inactive';
}

export interface StaffAccount {
  id: string;
  fullName: string;
  staffId: string;
  role: Exclude<UserRole, 'patient'>;
  email: string;
  phone: string;
  designation: string;
  hospitalId?: string;
  hospitalName?: string;
  active: boolean;
  createdAt: string;
}
