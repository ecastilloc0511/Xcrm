export interface BankAccount {
  id: number;
  name: string;
  bank_name: string;
  account_number: string;
  account_type: 'monetary' | 'savings' | 'petty_cash';
  currency: string;
  initial_balance: number;
  current_balance: number;
  status: 'active' | 'inactive';
  created_at?: string;
  updated_at?: string;
}

export interface AccountReceivable {
  id: number;
  customer_id: string;
  customer_name: string;
  customer_nit: string;
  invoice_id?: number | null;
  document_number: string;
  description?: string | null;
  currency: string;
  total_amount: number;
  paid_amount: number;
  balance: number;
  due_date: string;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  created_at?: string;
}

export interface AccountPayable {
  id: number;
  supplier_id: string;
  supplier_name: string;
  supplier_nit: string;
  purchase_order_id?: number | null;
  document_number: string;
  description?: string | null;
  currency: string;
  total_amount: number;
  paid_amount: number;
  balance: number;
  due_date: string;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  created_at?: string;
}

export interface CashFlowTransaction {
  id: number;
  bank_account_id: number;
  bank_account_name: string;
  bank_name: string;
  type: 'income' | 'expense';
  amount: number;
  currency: string;
  payment_method: 'cash' | 'transfer' | 'check' | 'card';
  reference_number?: string | null;
  category: string;
  receivable_id?: number | null;
  payable_id?: number | null;
  description?: string | null;
  transaction_date: string;
  creator_name?: string;
  created_at?: string;
}

export interface FinanceSummary {
  total_balance_gtq: number;
  total_balance_usd: number;
  pending_receivables_gtq: number;
  pending_payables_gtq: number;
  monthly_income_gtq: number;
  monthly_expense_gtq: number;
  net_flow_gtq: number;
}

