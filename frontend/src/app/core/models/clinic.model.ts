export interface MedicalRecord {
  id: number;
  customer_id: string;
  patient_name?: string;
  patient_email?: string;
  patient_phone?: string;
  record_number: string;
  blood_type?: string | null;
  allergies?: string | null;
  pathological_history?: string | null;
  family_history?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  created_at?: string;
}

export interface PrescriptionMedication {
  name: string;
  dose: string;
  frequency: string;
  duration_days?: number | null;
  instructions?: string | null;
}

export interface ClinicPrescription {
  id: number;
  consultation_id: number;
  prescription_code: string;
  medications: PrescriptionMedication[];
  general_recommendations?: string | null;
  expires_at?: string | null;
  created_at?: string;
}

export interface ConsultationVitals {
  blood_pressure?: string | null;
  heart_rate?: number | null;
  respiratory_rate?: number | null;
  temperature?: number | null;
  weight_kg?: number | null;
  height_cm?: number | null;
}

export interface ClinicConsultation {
  id: number;
  branch_id: string;
  branch_name?: string;
  doctor_id: number;
  doctor_name?: string;
  medical_record_id: number;
  record_number?: string;
  patient_id?: string;
  patient_name?: string;
  patient_phone?: string;
  appointment_id?: number | null;
  consultation_number: string;
  reason_for_visit: string;
  vitals: ConsultationVitals;
  physical_examination?: string | null;
  diagnosis: string;
  treatment_plan: string;
  consultation_date?: string;
  status: 'in_progress' | 'completed' | 'cancelled';
  prescription?: ClinicPrescription | null;
  created_at?: string;
}

