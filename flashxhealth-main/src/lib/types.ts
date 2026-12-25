export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'Unknown';

export type AllergySeverity = 'Mild' | 'Moderate' | 'Severe (Anaphylaxis)';

export interface Allergy {
  id: string;
  name: string;
  severity: AllergySeverity;
  reaction?: string;
}

export interface ChronicCondition {
  id: string;
  name: string;
  diagnosedYear?: string;
  notes?: string;
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  prescribedFor?: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  secondaryPhone?: string;
  isPrimary: boolean;
  canReceiveSms: boolean;
}

export interface MedicalRecord {
  id: string;
  title: string;
  type: 'Lab Report' | 'ECG' | 'Prescription' | 'Vaccination' | 'Imaging' | 'Other';
  date: string;
  doctorName?: string;
  doctor?: string;
  fileUrl?: string;
  fileType?: string;
  summary?: string;
  notes?: string;
  isConfidential?: boolean;
}

export interface UserProfile {
  id: string; // e.g. 'a8f9x2' or UUID
  shortId: string; // 6-8 chars for NTAG213 under 144 bytes
  cardUid?: string; // NFC UID e.g. '04:8A:2F:1A:6B:70:80'
  fullName: string;
  dob?: string;
  gender?: 'Male' | 'Female' | 'Non-Binary' | 'Other' | string;
  bloodGroup: BloodGroup;
  organDonor?: boolean;
  resuscitationStatus?: 'Full Code' | 'DNR' | 'DNI' | 'Not Specified' | string;
  photoUrl?: string;
  heightCm?: number;
  weightKg?: number;
  primaryLanguage?: string;
  insuranceProvider?: string;
  insurancePolicyNo?: string;
  primaryPhysician?: {
    name: string;
    phone: string;
    clinic: string;
  };
  allergies: Allergy[];
  chronicConditions: ChronicCondition[];
  medications: Medication[];
  emergencyContacts: EmergencyContact[];
  medicalRecords: MedicalRecord[];
  emergencyNotes?: string;
  securityPin?: string; // Optional 4-digit PIN to unlock confidential documents
  accessCode?: string; // Access credential for user details edit dashboard
  phone?: string;
  email?: string;
  orderNumber?: string;
  createdAt: string;
  updatedAt: string;
}

// Backwards-compatibility alias for UserProfile
export type PatientProfile = UserProfile;

export type CardFinish = 'obsidian' | 'frost' | 'ruby' | 'gold';

export interface CardProduct {
  id: string;
  name: string;
  finish: CardFinish;
  description: string;
  price: number;
  badge?: string;
  colorScheme: {
    bgGradient: string;
    border: string;
    accent: string;
    textColor: string;
    chipColor: string;
  };
}

export interface CardMemberDetail {
  cardholderName: string;
  bloodGroup: BloodGroup;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyPhone: string;
  cardId?: string; // Official Emergency Access Code e.g. "FXH1048291"
  shortUrl?: string; // e.g. "https://flashxhealth.com/p/fxh1048291"
}

export interface CardOrder {
  id: string;
  orderNumber: string;
  userId?: string;
  patientId?: string;
  cardId?: string; // Official Emergency Access Code e.g. "FXH1048291"
  cardholderName: string;
  bloodGroup: BloodGroup;
  finish?: CardFinish;
  packageType: 'single' | 'family' | 'combo';
  quantity: number;
  totalPrice: number;
  upiId?: string;
  upiTransactionId?: string;
  paymentStatus?: 'pending_verification' | 'verified' | 'rejected';
  accessCode?: string; // Login credential for details edit dashboard (e.g. FXH-7842)
  verifiedAt?: string;
  adminNotes?: string;
  status: 'pending_print' | 'printed' | 'shipped' | 'delivered';
  members?: CardMemberDetail[];
  shippingAddress: {
    fullName: string;
    email?: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone: string;
  };
  cardUid?: string;
  shortUrl: string;
  createdAt: string;
  // Referral & Sales Channel Tracking
  referralCode?: string; // Uppercase referral code e.g. "AMIT10"
  commissionAmount?: number; // Calculated commission amount in INR
  commissionStatus?: 'pending' | 'cleared'; // Payment clearance state
  commissionClearedAt?: string; // ISO date string when admin cleared payout
  commissionClearedTxn?: string; // UTR or transaction ID for payout
}

export interface ReferralPartner {
  id: string; // e.g. "ref_amit_sharma"
  code: string; // Unique uppercase code e.g. "AMIT10"
  name: string; // Salesman / Partner name
  phone: string; // Mobile number
  password?: string; // Partner login password
  email?: string;
  upiId?: string; // Payout UPI ID e.g. "amit@okaxis"
  commissionType: 'percentage' | 'fixed'; // Percentage of order or Fixed per card
  commissionValue: number; // e.g. 20 (for 20%) or 50 (for ₹50/card)
  status: 'active' | 'inactive';
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Ntag213MemoryBreakdown {
  totalCapacityBytes: number; // 144 bytes for NTAG213
  maxSafeBytes: number; // 130 bytes ceiling (guarantees 14 bytes free headroom)
  ndefHeaderBytes: number; // ~7 bytes (TLV tag, length, record header, type len, payload len, type, terminator)
  uriPrefixByte: number; // 1 byte (0x04 for https://)
  urlPayloadBytes: number; // Compressed URL payload bytes on chip
  rawUrlBytes: number; // Total byte count of the full raw URL string
  totalUsedBytes: number; // Total NDEF storage consumed on chip
  remainingBytes: number; // Bytes free out of 144B total capacity
  headroomBytes: number; // Bytes free under 130B safe limit (leaves >=14B free headroom)
  fitsNtag213: boolean; // totalUsedBytes <= 144
  satisfiesHeadroom: boolean; // totalUsedBytes <= 130 and rawUrlBytes <= 130
  pagesUsed: number;
  totalPages: number; // 36 pages (4 bytes each)
}
