import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  WorkshopAsset,
  WorkshopOrder,
  WorkshopStatus,
} from '../models/workshop.model';

@Injectable({
  providedIn: 'root',
})
export class WorkshopService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/workshop';

  getOrders(params?: {
    branch_id?: string;
    status?: string;
    customer_id?: string;
  }): Observable<{ data: WorkshopOrder[] }> {
    return this.http.get<{ data: WorkshopOrder[] }>(`${this.baseUrl}/orders`, { params });
  }

  getOrder(id: number): Observable<{ data: WorkshopOrder }> {
    return this.http.get<{ data: WorkshopOrder }>(`${this.baseUrl}/orders/${id}`);
  }

  createOrder(dto: {
    branch_id: string;
    customer_id: string;
    asset_id: number;
    technician_id?: number | null;
    entry_mileage?: number | null;
    fuel_level?: string | null;
    customer_complaint: string;
    diagnostic?: string | null;
    internal_notes?: string | null;
    promised_at?: string | null;
  }): Observable<{ message: string; data: WorkshopOrder }> {
    return this.http.post<{ message: string; data: WorkshopOrder }>(`${this.baseUrl}/orders`, dto);
  }

  createAsset(dto: {
    customer_id: string;
    asset_type?: string;
    brand: string;
    model: string;
    year?: number | null;
    identifier: string;
    color?: string | null;
    notes?: string | null;
  }): Observable<{ message: string; data: WorkshopAsset }> {
    return this.http.post<{ message: string; data: WorkshopAsset }>(`${this.baseUrl}/assets`, dto);
  }

  getCustomerAssets(customerId: string): Observable<{ data: WorkshopAsset[] }> {
    return this.http.get<{ data: WorkshopAsset[] }>(`${this.baseUrl}/customers/${customerId}/assets`);
  }

  addItems(orderId: number, items: Array<{
    type: 'labor' | 'part';
    product_id?: number | null;
    description: string;
    quantity: number;
    unit_price: number;
  }>): Observable<{ message: string; data: WorkshopOrder }> {
    return this.http.post<{ message: string; data: WorkshopOrder }>(`${this.baseUrl}/orders/${orderId}/items`, { items });
  }

  updateStatus(orderId: number, dto: {
    status: WorkshopStatus;
    diagnostic?: string | null;
    internal_notes?: string | null;
  }): Observable<{ message: string; data: WorkshopOrder }> {
    return this.http.post<{ message: string; data: WorkshopOrder }>(`${this.baseUrl}/orders/${orderId}/status`, dto);
  }
}

