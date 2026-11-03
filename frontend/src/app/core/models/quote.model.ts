export interface QuoteItem {
  id?: string;
  description: string;
  quantity: number;
  unit_price: number;
  discount_percent: number;
  discount_amount?: number;
  tax_rate: number;
  tax_amount?: number;
  line_total?: number;
}

export interface Quote {
  id: string;
  quote_number: string;
  title: string;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
  currency: string;
  exchange_rate: number;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total: number;
  notes?: string;
  terms_and_conditions?: string;
  issued_date: string;
  due_date?: string;
  sent_at?: string;
  accepted_at?: string;
  rejected_at?: string;
  customer?: {
    id: string;
    name: string;
    commercial_name?: string;
    tax_id?: string;
    email?: string;
    phone?: string;
    address?: string;
  };
  opportunity?: {
    id: string;
    name: string;
    code: string;
    status: string;
  };
  branch?: {
    id: string;
    name: string;
    code: string;
  };
  items?: QuoteItem[];
  items_count?: number;
  created_at: string;
}

