import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Employee,
  Payroll,
  Attendance,
  HRSummary,
} from '../models/hr.model';

@Injectable({
  providedIn: 'root',
})
export class HRService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/hr';

  getEmployees(branchId?: string, status?: string): Observable<{ data: Employee[] }> {
    const params: Record<string, string> = {};
    if (branchId) params['branch_id'] = branchId;
    if (status) params['status'] = status;
    return this.http.get<{ data: Employee[] }>(`${this.baseUrl}/employees`, { params });
  }

  createEmployee(dto: {
    branch_id: string;
    first_name: string;
    last_name: string;
    dpi: string;
    nit?: string;
    email?: string;
    phone?: string;
    position: string;
    department: string;
    hire_date: string;
    base_salary: number;
    bonus_incentive?: number;
  }): Observable<{ message: string; data: Employee }> {
    return this.http.post<{ message: string; data: Employee }>(`${this.baseUrl}/employees`, dto);
  }

  getPayrolls(): Observable<{ data: Payroll[] }> {
    return this.http.get<{ data: Payroll[] }>(`${this.baseUrl}/payrolls`);
  }

  generatePayroll(dto: {
    period_type: 'biweekly' | 'monthly';
    period_start: string;
    period_end: string;
    items?: Record<number, any>;
  }): Observable<{ message: string; data: Payroll }> {
    return this.http.post<{ message: string; data: Payroll }>(`${this.baseUrl}/payrolls/generate`, dto);
  }

  approvePayroll(id: number): Observable<{ message: string; data: Payroll }> {
    return this.http.post<{ message: string; data: Payroll }>(`${this.baseUrl}/payrolls/${id}/approve`, {});
  }

  disbursePayroll(id: number, bankAccountId: number): Observable<{ message: string; data: Payroll }> {
    return this.http.post<{ message: string; data: Payroll }>(`${this.baseUrl}/payrolls/${id}/disburse`, {
      bank_account_id: bankAccountId,
    });
  }

  recordAttendance(dto: {
    employee_id: number;
    date: string;
    check_in?: string;
    check_out?: string;
    status: 'present' | 'late' | 'absent' | 'permission';
    notes?: string;
  }): Observable<{ message: string; data: Attendance }> {
    return this.http.post<{ message: string; data: Attendance }>(`${this.baseUrl}/attendance`, dto);
  }

  getSummary(): Observable<{ data: HRSummary }> {
    return this.http.get<{ data: HRSummary }>(`${this.baseUrl}/summary`);
  }
}

