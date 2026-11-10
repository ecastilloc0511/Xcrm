export interface Employee {
  id: number;
  branch_id: string;
  branch_name: string;
  user_id?: number | null;
  employee_code: string;
  first_name: string;
  last_name: string;
  full_name: string;
  dpi: string;
  nit?: string | null;
  email?: string | null;
  phone?: string | null;
  position: string;
  department: string;
  hire_date: string;
  base_salary: number;
  bonus_incentive: number;
  status: 'active' | 'inactive' | 'suspended';
  created_at?: string;
}

export interface PayrollItem {
  id: number;
  employee_id: number;
  employee_code: string;
  employee_name: string;
  position: string;
  base_salary: number;
  bonus_incentive: number;
  commissions: number;
  overtime_pay: number;
  gross_total: number;
  igss_deduction: number;
  isr_deduction: number;
  other_deductions: number;
  total_deductions: number;
  net_pay: number;
  notes?: string | null;
}

export interface Payroll {
  id: number;
  payroll_code: string;
  period_type: 'biweekly' | 'monthly';
  period_start: string;
  period_end: string;
  total_gross: number;
  total_deductions: number;
  total_net: number;
  status: 'draft' | 'approved' | 'paid';
  paid_at?: string | null;
  bank_account_id?: number | null;
  bank_account_name?: string | null;
  creator_name?: string | null;
  items?: PayrollItem[];
  created_at?: string;
}

export interface Attendance {
  id: number;
  employee_id: number;
  employee_name: string;
  date: string;
  check_in?: string | null;
  check_out?: string | null;
  status: 'present' | 'late' | 'absent' | 'permission';
  notes?: string | null;
  created_at?: string;
}

export interface HRSummary {
  active_employees: number;
  total_base_salaries: number;
  projected_monthly_igss: number;
  last_payroll_code: string;
  last_payroll_net: number;
}

