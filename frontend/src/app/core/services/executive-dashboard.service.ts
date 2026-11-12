import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  ExecutiveDashboardData,
  AdminPackage,
  AddonModule,
  ModuleActivationRequest,
} from '../models/dashboard.model';

@Injectable({
  providedIn: 'root',
})
export class ExecutiveDashboardService {
  private readonly http = inject(HttpClient);

  getExecutiveMetrics(filters?: {
    branch_id?: string;
    period?: string;
    start_date?: string;
    end_date?: string;
  }): Observable<{ success: boolean; data: ExecutiveDashboardData }> {
    let params = new HttpParams();
    if (filters?.branch_id) params = params.set('branch_id', filters.branch_id);
    if (filters?.period) params = params.set('period', filters.period);
    if (filters?.start_date) params = params.set('start_date', filters.start_date);
    if (filters?.end_date) params = params.set('end_date', filters.end_date);

    return this.http.get<{ success: boolean; data: ExecutiveDashboardData }>(
      '/api/v1/dashboard/executive',
      { params }
    );
  }

  getBranches(): Observable<{ success?: boolean; data: any[] }> {
    return this.http.get<{ success?: boolean; data: any[] }>('/api/v1/branches');
  }

  getPackages(): Observable<{ success: boolean; data: AdminPackage[] }> {
    return this.http.get<{ success: boolean; data: AdminPackage[] }>('/api/v1/admin/packages');
  }

  updatePackagePrice(
    id: string,
    payload: { price_monthly: number; price_annual: number; currency?: string }
  ): Observable<{ success: boolean; message: string; data: AdminPackage }> {
    return this.http.put<{ success: boolean; message: string; data: AdminPackage }>(
      `/api/v1/admin/packages/${id}`,
      payload
    );
  }

  getAddonModules(): Observable<{ success: boolean; data: AddonModule[] }> {
    return this.http.get<{ success: boolean; data: AddonModule[] }>('/api/v1/admin/modules');
  }

  updateModulePrice(
    id: string,
    payload: { addon_price_monthly: number; addon_price_annual: number; requires_approval?: boolean }
  ): Observable<{ success: boolean; message: string; data: AddonModule }> {
    return this.http.put<{ success: boolean; message: string; data: AddonModule }>(
      `/api/v1/admin/modules/${id}/price`,
      payload
    );
  }

  getPendingRequests(): Observable<{ success: boolean; data: ModuleActivationRequest[] }> {
    return this.http.get<{ success: boolean; data: ModuleActivationRequest[] }>(
      '/api/v1/admin/modules/requests'
    );
  }

  authorizeActivation(
    tenantModuleId: string,
    customPrice?: number
  ): Observable<{ success: boolean; message: string; data: ModuleActivationRequest }> {
    const body: Record<string, any> = {};
    if (customPrice !== undefined) body['custom_price'] = customPrice;

    return this.http.post<{ success: boolean; message: string; data: ModuleActivationRequest }>(
      `/api/v1/admin/modules/${tenantModuleId}/authorize`,
      body
    );
  }

  rejectActivation(
    tenantModuleId: string,
    reason?: string
  ): Observable<{ success: boolean; message: string; data: ModuleActivationRequest }> {
    return this.http.post<{ success: boolean; message: string; data: ModuleActivationRequest }>(
      `/api/v1/admin/modules/${tenantModuleId}/reject`,
      { reason }
    );
  }
}
