import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Lead } from '../models/lead.model';
import { ApiResponse } from '../models/api-response.model';
import { Customer } from '../models/customer.model';

export interface LeadFilterParams {
  search?: string;
  status?: string;
  rating?: string;
  source?: string;
  page?: number;
  per_page?: number;
}

@Injectable({
  providedIn: 'root',
})
export class LeadService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = '/api/v1/crm/leads';

  getLeads(params?: LeadFilterParams): Observable<ApiResponse<Lead[]> & { meta?: any }> {
    let httpParams = new HttpParams();
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.rating) httpParams = httpParams.set('rating', params.rating);
    if (params?.source) httpParams = httpParams.set('source', params.source);
    if (params?.page) httpParams = httpParams.set('page', params.page.toString());
    if (params?.per_page) httpParams = httpParams.set('per_page', params.per_page.toString());

    return this.http.get<ApiResponse<Lead[]> & { meta?: any }>(this.API_URL, { params: httpParams });
  }

  createLead(payload: Partial<Lead>): Observable<ApiResponse<Lead>> {
    return this.http.post<ApiResponse<Lead>>(this.API_URL, payload);
  }

  updateLead(id: string, payload: Partial<Lead>): Observable<ApiResponse<Lead>> {
    return this.http.put<ApiResponse<Lead>>(`${this.API_URL}/${id}`, payload);
  }

  deleteLead(id: string): Observable<ApiResponse<unknown>> {
    return this.http.delete<ApiResponse<unknown>>(`${this.API_URL}/${id}`);
  }

  convertLead(id: string, payload: { code?: string; name?: string; tax_id?: string }): Observable<ApiResponse<{ lead: Lead; customer: Customer }>> {
    return this.http.post<ApiResponse<{ lead: Lead; customer: Customer }>>(`${this.API_URL}/${id}/convert`, payload);
  }
}

