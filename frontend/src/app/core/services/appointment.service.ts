import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Appointment,
  AppointmentStatus,
  CreateAppointmentDto,
} from '../models/appointment.model';

export interface AppointmentListResponse {
  data: Appointment[];
  meta?: {
    current_page: number;
    last_page: number;
    total: number;
  };
}

@Injectable({
  providedIn: 'root',
})
export class AppointmentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/appointments';

  getAppointments(params?: {
    branch_id?: string;
    user_id?: number;
    status?: string;
    start_date?: string;
    end_date?: string;
  }): Observable<AppointmentListResponse> {
    return this.http.get<AppointmentListResponse>(this.baseUrl, { params });
  }

  getAppointment(id: number): Observable<{ data: Appointment }> {
    return this.http.get<{ data: Appointment }>(`${this.baseUrl}/${id}`);
  }

  createAppointment(dto: CreateAppointmentDto): Observable<{ data: Appointment }> {
    return this.http.post<{ data: Appointment }>(this.baseUrl, dto);
  }

  updateStatus(id: number, status: AppointmentStatus, cancellationReason?: string): Observable<{ message: string; data: Appointment }> {
    return this.http.post<{ message: string; data: Appointment }>(`${this.baseUrl}/${id}/status`, {
      status,
      cancellation_reason: cancellationReason,
    });
  }

  sendReminder(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(`${this.baseUrl}/${id}/send-reminder`, {});
  }
}

