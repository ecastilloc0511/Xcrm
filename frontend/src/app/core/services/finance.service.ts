import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  BankAccount,
  AccountReceivable,
  AccountPayable,
  CashFlowTransaction,
  FinanceSummary,
} from '../models/finance.model';

@Injectable({
  providedIn: 'root',
})
export class FinanceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/finance';

  getAccounts(): Observable<{ data: BankAccount[] }> {
    return this.http.get<{ data: BankAccount[] }>(`${this.baseUrl}/accounts`);
  }

  createAccount(dto: {
    name: string;
    bank_name: string;
    account_number: string;
    account_type: string;
    currency: string;
    initial_balance?: number;
  }): Observable<{ message: string; data: BankAccount }> {
    return this.http.post<{ message: string; data: BankAccount }>(`${this.baseUrl}/accounts`, dto);
  }

  getReceivables(status?: string): Observable<{ data: AccountReceivable[] }> {
    const params: Record<string, string> = {};
    if (status) params['status'] = status;
    return this.http.get<{ data: AccountReceivable[] }>(`${this.baseUrl}/receivables`, { params });
  }

  createReceivable(dto: {
    customer_id: string;
    invoice_id?: number | null;
    document_number: string;
    description?: string;
    currency: string;
    total_amount: number;
    due_date: string;
  }): Observable<{ message: string; data: AccountReceivable }> {
    return this.http.post<{ message: string; data: AccountReceivable }>(`${this.baseUrl}/receivables`, dto);
  }

  recordReceivablePayment(
    id: number,
    dto: {
      bank_account_id: number;
      amount: number;
      payment_method: string;
      reference_number?: string;
      description?: string;
      transaction_date?: string;
    }
  ): Observable<{ message: string; data: CashFlowTransaction }> {
    return this.http.post<{ message: string; data: CashFlowTransaction }>(
      `${this.baseUrl}/receivables/${id}/payments`,
      dto
    );
  }

  getPayables(status?: string): Observable<{ data: AccountPayable[] }> {
    const params: Record<string, string> = {};
    if (status) params['status'] = status;
    return this.http.get<{ data: AccountPayable[] }>(`${this.baseUrl}/payables`, { params });
  }

  createPayable(dto: {
    supplier_id: string;
    purchase_order_id?: number | null;
    document_number: string;
    description?: string;
    currency: string;
    total_amount: number;
    due_date: string;
  }): Observable<{ message: string; data: AccountPayable }> {
    return this.http.post<{ message: string; data: AccountPayable }>(`${this.baseUrl}/payables`, dto);
  }

  recordPayablePayment(
    id: number,
    dto: {
      bank_account_id: number;
      amount: number;
      payment_method: string;
      reference_number?: string;
      description?: string;
      transaction_date?: string;
    }
  ): Observable<{ message: string; data: CashFlowTransaction }> {
    return this.http.post<{ message: string; data: CashFlowTransaction }>(
      `${this.baseUrl}/payables/${id}/payments`,
      dto
    );
  }

  getCashFlow(startDate?: string, endDate?: string): Observable<{ data: CashFlowTransaction[] }> {
    const params: Record<string, string> = {};
    if (startDate) params['start_date'] = startDate;
    if (endDate) params['end_date'] = endDate;
    return this.http.get<{ data: CashFlowTransaction[] }>(`${this.baseUrl}/cash-flow`, { params });
  }

  recordDirectCashFlow(dto: {
    bank_account_id: number;
    type: 'income' | 'expense';
    amount: number;
    payment_method: string;
    reference_number?: string;
    category: string;
    description?: string;
    transaction_date?: string;
  }): Observable<{ message: string; data: CashFlowTransaction }> {
    return this.http.post<{ message: string; data: CashFlowTransaction }>(`${this.baseUrl}/cash-flow`, dto);
  }

  getSummary(): Observable<{ data: FinanceSummary }> {
    return this.http.get<{ data: FinanceSummary }>(`${this.baseUrl}/summary`);
  }
}

