import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  PosOrder,
  PosCashShift,
  PosCheckoutDto,
  OpenShiftDto,
  CloseShiftDto,
} from '../models/pos.model';

export interface OrderListResponse {
  data: PosOrder[];
  meta?: {
    current_page: number;
    last_page: number;
    total: number;
  };
}

@Injectable({
  providedIn: 'root',
})
export class PosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/pos';

  getActiveShift(branchId?: string): Observable<{ data: PosCashShift | null }> {
    const params: any = {};
    if (branchId) params.branch_id = branchId;
    return this.http.get<{ data: PosCashShift | null }>(`${this.baseUrl}/active-shift`, { params });
  }

  openShift(dto: OpenShiftDto): Observable<{ data: PosCashShift }> {
    return this.http.post<{ data: PosCashShift }>(`${this.baseUrl}/open-shift`, dto);
  }

  closeShift(dto: CloseShiftDto): Observable<{ message: string; data: PosCashShift }> {
    return this.http.post<{ message: string; data: PosCashShift }>(`${this.baseUrl}/close-shift`, dto);
  }

  checkout(dto: PosCheckoutDto): Observable<{ data: PosOrder }> {
    return this.http.post<{ data: PosOrder }>(`${this.baseUrl}/checkout`, dto);
  }

  getOrders(branchId?: string, search?: string): Observable<OrderListResponse> {
    const params: any = {};
    if (branchId) params.branch_id = branchId;
    if (search) params.search = search;
    return this.http.get<OrderListResponse>(`${this.baseUrl}/orders`, { params });
  }

  getOrder(id: number): Observable<{ data: PosOrder }> {
    return this.http.get<{ data: PosOrder }>(`${this.baseUrl}/orders/${id}`);
  }
}

