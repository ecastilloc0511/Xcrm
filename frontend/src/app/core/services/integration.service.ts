import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  IntegrationProvider,
  TenantIntegration,
  ConnectProviderDto,
} from '../models/integration.model';

@Injectable({
  providedIn: 'root',
})
export class IntegrationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/integrations';

  getProviders(category?: string): Observable<{ data: IntegrationProvider[] }> {
    const params: Record<string, string> = {};
    if (category) params['category'] = category;
    return this.http.get<{ data: IntegrationProvider[] }>(`${this.baseUrl}/providers`, { params });
  }

  getConnections(): Observable<{ data: TenantIntegration[] }> {
    return this.http.get<{ data: TenantIntegration[] }>(`${this.baseUrl}/connections`);
  }

  connectProvider(dto: ConnectProviderDto): Observable<{ message: string; data: TenantIntegration }> {
    return this.http.post<{ message: string; data: TenantIntegration }>(`${this.baseUrl}/connections`, dto);
  }

  testConnection(id: number): Observable<{ data: { success: boolean; message: string; details?: any } }> {
    return this.http.post<{ data: { success: boolean; message: string; details?: any } }>(
      `${this.baseUrl}/connections/${id}/test`,
      {}
    );
  }

  disconnect(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/connections/${id}`);
  }
}

