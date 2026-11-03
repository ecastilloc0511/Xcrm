import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Opportunity, CreateOpportunityDto } from '../models/opportunity.model';

@Injectable({
  providedIn: 'root'
})
export class OpportunityService {
  private http = inject(HttpClient);
  private readonly apiUrl = '/api/v1/crm/opportunities';

  getOpportunities(params?: {
    search?: string;
    status?: string;
    pipeline_id?: string;
    pipeline_stage_id?: string;
    currency?: string;
    per_page?: number;
  }): Observable<{ data: Opportunity[]; meta?: any }> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          httpParams = httpParams.set(key, value.toString());
        }
      });
    }
    return this.http.get<{ data: Opportunity[]; meta?: any }>(this.apiUrl, { params: httpParams });
  }

  getOpportunity(id: string): Observable<{ data: Opportunity }> {
    return this.http.get<{ data: Opportunity }>(`${this.apiUrl}/${id}`);
  }

  createOpportunity(dto: CreateOpportunityDto): Observable<{ data: Opportunity }> {
    return this.http.post<{ data: Opportunity }>(this.apiUrl, dto);
  }

  updateOpportunity(id: string, dto: Partial<CreateOpportunityDto>): Observable<{ data: Opportunity }> {
    return this.http.put<{ data: Opportunity }>(`${this.apiUrl}/${id}`, dto);
  }

  deleteOpportunity(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }

  markAsWon(id: string, notes?: string): Observable<{ data: Opportunity }> {
    return this.http.post<{ data: Opportunity }>(`${this.apiUrl}/${id}/won`, { notes });
  }

  markAsLost(id: string, reason: string, notes?: string): Observable<{ data: Opportunity }> {
    return this.http.post<{ data: Opportunity }>(`${this.apiUrl}/${id}/lost`, { reason, notes });
  }

  moveStage(id: string, pipeline_stage_id: string): Observable<{ data: Opportunity }> {
    return this.http.post<{ data: Opportunity }>(`${this.apiUrl}/${id}/move-stage`, { pipeline_stage_id });
  }
}
