export interface Lead {
  id: string;
  tenant_id: string;
  code: string;
  title: string;
  first_name: string;
  last_name?: string;
  full_name: string;
  company_name?: string;
  email?: string;
  phone?: string;
  source: 'web' | 'referral' | 'whatsapp' | 'phone' | 'event' | 'campaign' | 'other';
  status: 'new' | 'contacted' | 'qualified' | 'unqualified' | 'converted';
  rating: 'hot' | 'warm' | 'cold';
  estimated_value: number;
  notes?: string;
  converted_at?: string;
  converted_customer_id?: string;
  created_at?: string;
  updated_at?: string;
}

