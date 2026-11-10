import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Supplier,
  PurchaseOrder,
} from '../models/purchase.model';

@Injectable({
  providedIn: 'root',
})
export class PurchaseService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/purchases';

  getSuppliers(search?: string): Observable<{ data: Supplier[] }> {
    const params: Record<string, string> = {};
    if (search) params['search'] = search;

    return this.http.get<{ data: Supplier[] }>(`${this.baseUrl}/suppliers`, { params });
  }

  createSupplier(dto: {
    code?: string | null;
    name: string;
    tax_id?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    credit_days?: number;
    notes?: string | null;
  }): Observable<{ message: string; data: Supplier }> {
    return this.http.post<{ message: string; data: Supplier }>(`${this.baseUrl}/suppliers`, dto);
  }

  getOrders(params?: {
    branch_id?: string;
    status?: string;
    supplier_id?: string;
  }): Observable<{ data: PurchaseOrder[] }> {
    return this.http.get<{ data: PurchaseOrder[] }>(`${this.baseUrl}/orders`, { params });
  }

  getOrder(id: number): Observable<{ data: PurchaseOrder }> {
    return this.http.get<{ data: PurchaseOrder }>(`${this.baseUrl}/orders/${id}`);
  }

  createOrder(dto: {
    branch_id: string;
    supplier_id: string;
    payment_terms?: string;
    notes?: string | null;
    items: Array<{
      product_id: number;
      quantity: number;
      unit_cost: number;
    }>;
  }): Observable<{ message: string; data: PurchaseOrder }> {
    return this.http.post<{ message: string; data: PurchaseOrder }>(`${this.baseUrl}/orders`, dto);
  }

  approveOrder(id: number): Observable<{ message: string; data: PurchaseOrder }> {
    return this.http.post<{ message: string; data: PurchaseOrder }>(`${this.baseUrl}/orders/${id}/approve`, {});
  }

  receiveOrder(id: number, supplierInvoiceNumber?: string | null): Observable<{ message: string; data: PurchaseOrder }> {
    return this.http.post<{ message: string; data: PurchaseOrder }>(`${this.baseUrl}/orders/${id}/receive`, {
      supplier_invoice_number: supplierInvoiceNumber,
    });
  }
}

