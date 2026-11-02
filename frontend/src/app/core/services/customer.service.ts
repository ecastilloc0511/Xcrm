import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Customer } from '../models/customer.model';
import { ApiResponse } from '../models/api-response.model';

export interface CustomerFilterParams {
  search?: string;
  status?: string;
  type?: string;
  page?: number;
  per_page?: number;
}

export interface PaginatedCustomers {
  data: Customer[];
  meta: {
    pagination: {
      current_page: number;
      per_page: number;
      total: number;
      last_page: number;
    };
  };
}

@Injectable({
  providedIn: 'root',
})
export class CustomerService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = '/api/v1/crm/customers';

  getCustomers(params?: CustomerFilterParams): Observable<ApiResponse<Customer[]> & { meta?: any }> {
    let httpParams = new HttpParams();
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.type) httpParams = httpParams.set('type', params.type);
    if (params?.page) httpParams = httpParams.set('page', params.page.toString());
    if (params?.per_page) httpParams = httpParams.set('per_page', params.per_page.toString());

    return this.http.get<ApiResponse<Customer[]> & { meta?: any }>(this.API_URL, { params: httpParams });
  }

  getCustomer(id: string): Observable<ApiResponse<Customer>> {
    return this.http.get<ApiResponse<Customer>>(`${this.API_URL}/${id}`);
  }

  createCustomer(payload: Partial<Customer>): Observable<ApiResponse<Customer>> {
    return this.http.post<ApiResponse<Customer>>(this.API_URL, payload);
  }

  updateCustomer(id: string, payload: Partial<Customer>): Observable<ApiResponse<Customer>> {
    return this.http.put<ApiResponse<Customer>>(`${this.API_URL}/${id}`, payload);
  }

  deleteCustomer(id: string): Observable<ApiResponse<unknown>> {
    return this.http.delete<ApiResponse<unknown>>(`${this.API_URL}/${id}`);
  }
}

