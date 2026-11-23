import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DemoRequestPayload {
  name: string;
  company_name: string;
  email: string;
  phone: string;
  employees_range?: string;
  notes?: string;
}

export interface DemoRequestResponse {
  success: boolean;
  message: string;
  data?: {
    id: string;
    name: string;
    company_name: string;
    created_at: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class PublicLandingService {
  private readonly http = inject(HttpClient);

  submitDemoRequest(payload: DemoRequestPayload): Observable<DemoRequestResponse> {
    return this.http.post<DemoRequestResponse>('/api/v1/public/demo-requests', payload);
  }
}
