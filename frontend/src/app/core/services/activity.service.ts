import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Activity, CreateActivityDto } from '../models/activity.model';

@Injectable({
  providedIn: 'root'
})
export class ActivityService {
  private http = inject(HttpClient);
  private readonly apiUrl = '/api/v1/crm/activities';

  getActivities(params?: {
    type?: string;
    status?: string;
    priority?: string;
    customer_id?: string;
    lead_id?: string;
    opportunity_id?: string;
    search?: string;
    per_page?: number;
  }): Observable<{ data: Activity[]; meta?: any }> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          httpParams = httpParams.set(key, value.toString());
        }
      });
    }
    return this.http.get<{ data: Activity[]; meta?: any }>(this.apiUrl, { params: httpParams });
  }

  getActivity(id: string): Observable<{ data: Activity }> {
    return this.http.get<{ data: Activity }>(`${this.apiUrl}/${id}`);
  }

  createActivity(dto: CreateActivityDto): Observable<{ data: Activity }> {
    return this.http.post<{ data: Activity }>(this.apiUrl, dto);
  }

  updateActivity(id: string, dto: Partial<CreateActivityDto>): Observable<{ data: Activity }> {
    return this.http.put<{ data: Activity }>(`${this.apiUrl}/${id}`, dto);
  }

  deleteActivity(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${id}`);
  }

  completeActivity(id: string, result?: string): Observable<{ data: Activity }> {
    return this.http.post<{ data: Activity }>(`${this.apiUrl}/${id}/complete`, { result });
  }
}

