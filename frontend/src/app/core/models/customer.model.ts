export interface Contact {
  id?: string;
  customer_id?: string;
  first_name: string;
  last_name?: string;
  full_name?: string;
  email?: string;
  phone?: string;
  position?: string;
  is_primary?: boolean;
}

export interface Customer {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  commercial_name?: string;
  tax_id?: string;
  email?: string;
  phone?: string;
  address?: string;
  department?: string;
  municipality?: string;
  type: 'individual' | 'company';
  status: 'active' | 'inactive' | 'blocked';
  credit_limit: number;
  tags?: string[];
  notes?: string;
  contacts?: Contact[];
  created_at?: string;
  updated_at?: string;
}

