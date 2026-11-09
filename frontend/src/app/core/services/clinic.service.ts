import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  MedicalRecord,
  ClinicConsultation,
} from '../models/clinic.model';

@Injectable({
  providedIn: 'root',
})
export class ClinicService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/clinic';

  getConsultations(recordId?: number, doctorId?: number): Observable<{ data: ClinicConsultation[] }> {
    const params: Record<string, string> = {};
    if (recordId) params['medical_record_id'] = String(recordId);
    if (doctorId) params['doctor_id'] = String(doctorId);

    return this.http.get<{ data: ClinicConsultation[] }>(`${this.baseUrl}/consultations`, { params });
  }

  getConsultation(id: number): Observable<{ data: ClinicConsultation }> {
    return this.http.get<{ data: ClinicConsultation }>(`${this.baseUrl}/consultations/${id}`);
  }

  getRecord(customerId: string): Observable<{ data: MedicalRecord }> {
    return this.http.get<{ data: MedicalRecord }>(`${this.baseUrl}/records/${customerId}`);
  }

  saveRecord(dto: {
    customer_id: string;
    blood_type?: string | null;
    allergies?: string | null;
    pathological_history?: string | null;
    family_history?: string | null;
    emergency_contact_name?: string | null;
    emergency_contact_phone?: string | null;
  }): Observable<{ message: string; data: MedicalRecord }> {
    return this.http.post<{ message: string; data: MedicalRecord }>(`${this.baseUrl}/records`, dto);
  }

  saveConsultation(dto: {
    branch_id: string;
    medical_record_id: number;
    appointment_id?: number | null;
    reason_for_visit: string;
    blood_pressure?: string | null;
    heart_rate?: number | null;
    respiratory_rate?: number | null;
    temperature?: number | null;
    weight_kg?: number | null;
    height_cm?: number | null;
    physical_examination?: string | null;
    diagnosis: string;
    treatment_plan: string;
    prescription?: {
      medications: Array<{
        name: string;
        dose: string;
        frequency: string;
        duration_days?: number | null;
        instructions?: string | null;
      }>;
      general_recommendations?: string | null;
      expires_at?: string | null;
    };
  }): Observable<{ message: string; data: ClinicConsultation }> {
    return this.http.post<{ message: string; data: ClinicConsultation }>(`${this.baseUrl}/consultations`, dto);
  }
}

