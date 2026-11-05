import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Invoice } from '../models/invoice.model';

export interface InvoiceResponse {
  success: boolean;
  data: Invoice[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface SingleInvoiceResponse {
  success: boolean;
  message?: string;
  data: Invoice;
}

@Injectable({
  providedIn: 'root',
})
export class InvoiceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/fiscal/invoices';

  getInvoices(params?: { status?: string; dte_type?: string; search?: string; page?: number }): Observable<InvoiceResponse> {
    return this.http.get<InvoiceResponse>(this.baseUrl, { params });
  }

  getInvoice(id: string): Observable<SingleInvoiceResponse> {
    return this.http.get<SingleInvoiceResponse>(`${this.baseUrl}/${id}`);
  }

  createInvoice(payload: Partial<Invoice> & { items: any[] }): Observable<SingleInvoiceResponse> {
    return this.http.post<SingleInvoiceResponse>(this.baseUrl, payload);
  }

  certifyInvoice(id: string): Observable<SingleInvoiceResponse> {
    return this.http.post<SingleInvoiceResponse>(`${this.baseUrl}/${id}/certify`, {});
  }

  annulInvoice(id: string, reason: string): Observable<SingleInvoiceResponse> {
    return this.http.post<SingleInvoiceResponse>(`${this.baseUrl}/${id}/annul`, { reason });
  }

  createFromQuote(quoteId: string): Observable<SingleInvoiceResponse> {
    return this.http.post<SingleInvoiceResponse>(`${this.baseUrl}/from-quote/${quoteId}`, {});
  }
}
