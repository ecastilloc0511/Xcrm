import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Quote } from '../models/quote.model';

export interface QuoteResponse {
  success: boolean;
  data: Quote[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface SingleQuoteResponse {
  success: boolean;
  message?: string;
  data: Quote;
}

@Injectable({
  providedIn: 'root',
})
export class QuoteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/crm/quotes';

  getQuotes(params?: { status?: string; search?: string; page?: number }): Observable<QuoteResponse> {
    return this.http.get<QuoteResponse>(this.baseUrl, { params });
  }

  getQuote(id: string): Observable<SingleQuoteResponse> {
    return this.http.get<SingleQuoteResponse>(`${this.baseUrl}/${id}`);
  }

  createQuote(payload: Partial<Quote> & { items: any[] }): Observable<SingleQuoteResponse> {
    return this.http.post<SingleQuoteResponse>(this.baseUrl, payload);
  }

  updateQuote(id: string, payload: Partial<Quote> & { items?: any[] }): Observable<SingleQuoteResponse> {
    return this.http.put<SingleQuoteResponse>(`${this.baseUrl}/${id}`, payload);
  }

  deleteQuote(id: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.baseUrl}/${id}`);
  }

  sendQuote(id: string): Observable<SingleQuoteResponse> {
    return this.http.post<SingleQuoteResponse>(`${this.baseUrl}/${id}/send`, {});
  }

  acceptQuote(id: string): Observable<SingleQuoteResponse> {
    return this.http.post<SingleQuoteResponse>(`${this.baseUrl}/${id}/accept`, {});
  }

  rejectQuote(id: string): Observable<SingleQuoteResponse> {
    return this.http.post<SingleQuoteResponse>(`${this.baseUrl}/${id}/reject`, {});
  }
}

